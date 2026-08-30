import express, { Request, Response } from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Modality } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Lazy GoogleGenAI client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing.");
    }
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return genAIClient;
}

// Helper to extract clean error message from nested GenAI ApiError structures
function parseGenAIError(err: any): string {
  if (!err) return "Unknown error occurred.";
  if (typeof err === "string") return err;

  const rawMsg = err.message || "";
  try {
    // Check if message is a JSON string with nested error
    if (rawMsg.startsWith("{") || rawMsg.includes('"error"')) {
      const parsed = JSON.parse(rawMsg);
      if (parsed?.error?.message) {
        // Double check if message inside is also JSON
        try {
          const inner = JSON.parse(parsed.error.message);
          if (inner?.error?.message) return inner.error.message;
        } catch {}
        return parsed.error.message;
      }
    }
  } catch {}

  return rawMsg || "An unexpected error occurred with the AI service.";
}

// Helper: Check if error is transient or model-specific (503 high demand, 429 rate limit, 500/504, or deprecated model)
function isTransientError(err: any): boolean {
  const status = err?.status || err?.code || err?.response?.status;
  const msg = (err?.message || "").toLowerCase();
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 504 ||
    status === 404 ||
    msg.includes("503") ||
    msg.includes("high demand") ||
    msg.includes("unavailable") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("overloaded") ||
    msg.includes("no longer available") ||
    msg.includes("deprecated") ||
    msg.includes("not found")
  );
}

// Helper: Sleep utility for retry delays
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Supported models for conversational text generation
const CHAT_MODELS = [
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-flash-latest",
  "gemini-3.1-flash-lite",
];

// Helper: Wrap raw 16-bit PCM (24000Hz, mono) into a standard WAV Buffer
function pcmToWavBuffer(pcmBuffer: Buffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF chunk descriptor
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);

  // "fmt " sub-chunk
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size for PCM
  buffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
  buffer.writeUInt16LE(numChannels, 22); // NumChannels
  buffer.writeUInt32LE(sampleRate, 24); // SampleRate
  buffer.writeUInt32LE(byteRate, 28); // ByteRate
  buffer.writeUInt16LE(blockAlign, 32); // BlockAlign
  buffer.writeUInt16LE(bitsPerSample, 34); // BitsPerSample

  // "data" sub-chunk
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Copy raw PCM data
  pcmBuffer.copy(buffer, 44);

  return buffer;
}

// API Health Check
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    time: new Date().toISOString(),
  });
});

// API: Conversational Chat with Gemini 3.7 Flash & Fallback Models
app.post("/api/chat", async (req: Request, res: Response) => {
  try {
    const { messages, systemPrompt, voiceName, generateVoice = false } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const ai = getGenAI();

    // Prepare contents history for multi-turn chat
    const formattedContents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" || m.role === "model" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const defaultSystemInstruction =
      "You are a friendly, highly intelligent, and expressive conversational voice AI assistant. " +
      "You speak naturally, warmly, and concisely. Keep answers conversational, helpful, and easy to follow when spoken aloud. " +
      "Use clear formatting when appropriate, but avoid overly long unpronounceable text or excessively dense ASCII art unless requested. " +
      "You are capable of deep reasoning, answering questions, giving thoughtful advice, brainstorming, and everyday engaging conversation.";

    let replyText = "";
    let lastError: any = null;

    for (const modelName of CHAT_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: formattedContents,
          config: {
            systemInstruction: systemPrompt || defaultSystemInstruction,
            temperature: 0.7,
          },
        });
        replyText = response.text || "";
        if (replyText) break;
      } catch (err: any) {
        lastError = err;
        if (process.env.NODE_ENV === "development") {
          console.info(`[Info] Model ${modelName} unavailable, cascading...`);
        }
        if (isTransientError(err)) {
          await delay(150);
          continue;
        } else {
          break;
        }
      }
    }

    if (!replyText) {
      const cleanError = parseGenAIError(lastError);
      return res.status(500).json({ error: cleanError || "Failed to generate AI response." });
    }

    let audioBase64: string | null = null;

    // Optional immediate TTS generation if requested
    if (generateVoice && replyText) {
      try {
        const cleanSpeechText = replyText
          .replace(/```[\s\S]*?```/g, "Code block omitted for speech.")
          .replace(/`([^`]+)`/g, "$1")
          .replace(/[*_#~]/g, "")
          .slice(0, 800); // sensible length limit for instant voice snippet

        const selectedVoice = voiceName || "Kore"; // 'Kore', 'Puck', 'Fenrir', 'Zephyr', 'Aoede', 'Charon'

        const ttsResponse = await ai.models.generateContent({
          model: "gemini-3.1-flash-tts-preview",
          contents: [{ parts: [{ text: cleanSpeechText }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: selectedVoice },
              },
            },
          },
        });

        const rawAudio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (rawAudio) {
          const pcmBuf = Buffer.from(rawAudio, "base64");
          const wavBuf = pcmToWavBuffer(pcmBuf, 24000, 1, 16);
          audioBase64 = `data:audio/wav;base64,${wavBuf.toString("base64")}`;
        }
      } catch (ttsErr) {
        console.warn("Server TTS generation fallback to client-side:", parseGenAIError(ttsErr));
      }
    }

    return res.json({
      text: replyText,
      audio: audioBase64,
    });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    return res.status(500).json({
      error: parseGenAIError(error),
    });
  }
});

// API: Real-time Streaming Chat (SSE) with Model Fallback
app.post("/api/chat/stream", async (req: Request, res: Response) => {
  try {
    const { messages, systemPrompt } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const ai = getGenAI();

    const formattedContents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" || m.role === "model" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const defaultSystemInstruction =
      "You are a friendly, witty, and highly helpful conversational voice AI assistant. " +
      "Your replies are clear, natural-sounding, engaging, and well-structured. " +
      "Avoid bloated intros; speak directly, kindly, and knowledgeably.";

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let streamSuccess = false;
    let lastError: any = null;
    let chunksSent = 0;

    for (const modelName of CHAT_MODELS) {
      try {
        const responseStream = await ai.models.generateContentStream({
          model: modelName,
          contents: formattedContents,
          config: {
            systemInstruction: systemPrompt || defaultSystemInstruction,
            temperature: 0.7,
          },
        });

        for await (const chunk of responseStream) {
          const chunkText = chunk.text;
          if (chunkText) {
            chunksSent++;
            res.write(`data: ${JSON.stringify({ text: chunkText })}\n\n`);
          }
        }

        streamSuccess = true;
        break; // Successfully streamed!
      } catch (err: any) {
        lastError = err;
        if (process.env.NODE_ENV === "development") {
          console.info(`[Info] Stream model ${modelName} unavailable, cascading...`);
        }
        if (chunksSent > 0) {
          // If we already sent partial chunks to the client, break to prevent duplicated disjoint text
          break;
        }
        if (isTransientError(err)) {
          await delay(150);
          continue;
        } else {
          break;
        }
      }
    }

    if (streamSuccess || chunksSent > 0) {
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } else {
      const cleanError = parseGenAIError(lastError);
      res.write(`data: ${JSON.stringify({ error: cleanError })}\n\n`);
      res.end();
    }
  } catch (error: any) {
    console.error("Error in /api/chat/stream:", error);
    const cleanError = parseGenAIError(error);
    if (!res.headersSent) {
      res.status(500).json({ error: cleanError });
    } else {
      res.write(`data: ${JSON.stringify({ error: cleanError })}\n\n`);
      res.end();
    }
  }
});

// API: High-Quality Gemini Text-to-Speech (TTS)
app.post("/api/tts", async (req: Request, res: Response) => {
  try {
    const { text, voiceName = "Kore", emotionPrompt } = req.body;

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Text is required for TTS." });
    }

    const ai = getGenAI();

    // Clean text for speech synthesis
    let cleanText = text
      .replace(/```[\s\S]*?```/g, "")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/[*_#~[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (cleanText.length > 2000) {
      cleanText = cleanText.slice(0, 2000) + "...";
    }

    const promptText = emotionPrompt
      ? `${emotionPrompt}: ${cleanText}`
      : cleanText;

    const ttsResponse = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: promptText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName || "Kore" },
          },
        },
      },
    });

    const rawAudio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!rawAudio) {
      return res.status(500).json({ error: "No audio data received from Gemini TTS." });
    }

    const pcmBuf = Buffer.from(rawAudio, "base64");
    const wavBuf = pcmToWavBuffer(pcmBuf, 24000, 1, 16);
    const audioDataUrl = `data:audio/wav;base64,${wavBuf.toString("base64")}`;

    return res.json({
      audioUrl: audioDataUrl,
      voice: voiceName,
      sampleRate: 24000,
    });
  } catch (error: any) {
    const cleanError = parseGenAIError(error);
    console.warn("Notice: /api/tts encountered service limit/error:", cleanError);
    return res.status(503).json({
      error: cleanError,
      fallbackToWebSpeech: true,
    });
  }
});

// API: Audio Transcription fallback via Gemini 3.5 Transcribe
app.post("/api/transcribe", async (req: Request, res: Response) => {
  try {
    const { audioData, mimeType = "audio/webm" } = req.body;

    if (!audioData) {
      return res.status(400).json({ error: "Base64 audioData is required." });
    }

    // Strip header prefix if present
    const base64Data = audioData.replace(/^data:audio\/\w+;base64,/, "");

    const ai = getGenAI();

    const audioPart = {
      inlineData: {
        mimeType: mimeType || "audio/webm",
        data: base64Data,
      },
    };

    let transcript = "";
    let lastError: any = null;

    for (const modelName of ["gemini-3.5-transcribe", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"]) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: {
            parts: [
              audioPart,
              {
                text: "Accurately transcribe all speech in this audio into text. Return ONLY the transcribed text without extra preamble.",
              },
            ],
          },
        });
        transcript = response.text?.trim() || "";
        if (transcript) break;
      } catch (err: any) {
        lastError = err;
        if (process.env.NODE_ENV === "development") {
          console.info(`[Info] Transcribe model ${modelName} unavailable, cascading...`);
        }
        if (isTransientError(err)) continue;
        else break;
      }
    }

    return res.json({
      transcript: transcript || "",
    });
  } catch (error: any) {
    console.error("Error in /api/transcribe:", error);
    return res.status(500).json({
      error: parseGenAIError(error),
    });
  }
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Voice AI Chatbot Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
