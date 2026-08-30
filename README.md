# TANYA AI — Voice AI Conversational Chatbot 🎙️⚡

An expressive, low-latency, real-time voice and text conversational AI application built with **React**, **TypeScript**, **Tailwind CSS**, and **Google Gemini AI**. TANYA AI provides hands-free two-way conversational voice interactions, real-time audio visualization, dynamic voice personas, and streaming responses.

---

## 🌟 Key Features

- 🎙️ **Two-Way Voice Conversation**: Speak naturally into your microphone and hear natural, expressive spoken responses generated in real-time.
- 🔮 **Reactive 3D-Style Voice Orb & Wave Visualizer**: Dynamic Web Audio API integration rendering audio frequencies and waveforms based on microphone input and speech playback.
- 🎭 **Curated Voice Personas**:
  - **Aria (Kore)** — Warm, empathetic, and conversational everyday companion.
  - **Zephyr (Zephyr)** — Crisp, analytical tutor and knowledge guide.
  - **Puck (Puck)** — Energetic, witty, and creative brainstorming partner.
  - **Atlas (Fenrir)** — Calm, composed, and grounded advisor.
  - **Lyra (Aoede)** — Poetic, expressive, and melodious storyteller.
- ⚡ **Real-Time Streaming Responses**: Instant Server-Sent Events (SSE) streaming for rapid conversational feedback without long generation pauses.
- 🔊 **Studio-Grade Speech Synthesis (TTS)**: Native 24,000 Hz 16-bit PCM voice synthesis powered by Gemini TTS (`gemini-3.1-flash-tts-preview`) with browser Web Speech API fallback.
- 🌐 **Multilingual Support**: Supports 12+ international languages including English (US/UK), Spanish, French, German, Italian, Portuguese, Japanese, Korean, Mandarin Chinese, and Hindi.
- 🔁 **Continuous Voice Mode**: Hands-free conversation loop that automatically listens after the AI finishes speaking.
- 🛡️ **Multi-Tier Model Cascading & Resilience**: Automatic failover across `gemini-3.7-flash`, `gemini-3.6-flash`, `gemini-flash-latest`, and `gemini-3.1-flash-lite` to mitigate transient 503 traffic spikes.

---

## 🛠️ Architecture & Tech Stack

```
┌────────────────────────────────────────────────────────┐
│                   Browser / Client                     │
│  React 18 + TypeScript + Tailwind CSS + Framer Motion  │
│  Web Audio API (AnalyserNode) + Web Speech API (STT)   │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP / SSE (Port 3000)
┌───────────────────────────▼────────────────────────────┐
│                  Express Backend Server                │
│  - /api/chat         : Multi-turn conversational API   │
│  - /api/chat/stream  : Server-Sent Events (SSE) stream │
│  - /api/tts          : 24kHz WAV Audio Synthesis       │
│  - /api/transcribe   : Base64 Audio Speech-to-Text     │
│  - Vite Middleware   : Hot development serving         │
└───────────────────────────┬────────────────────────────┘
                            │ @google/genai SDK
┌───────────────────────────▼────────────────────────────┐
│                    Google Gemini API                   │
│  - gemini-3.7-flash / gemini-3.6-flash                 │
│  - gemini-3.1-flash-tts-preview                        │
│  - gemini-3.5-transcribe                               │
└────────────────────────────────────────────────────────┘
```

### Frontend
- **Framework**: React 18 with Vite
- **Language**: TypeScript (Strict Mode)
- **Styling**: Tailwind CSS with dark-theme color palette
- **Icons**: Lucide React
- **Animations**: `motion/react` (Framer Motion)
- **Audio Processing**: Web Audio API (`AudioContext`, `AnalyserNode`)

### Backend
- **Server**: Express.js with TypeScript (`tsx` in dev, `esbuild` for production bundle)
- **AI SDK**: Official `@google/genai` SDK
- **Audio Encoding**: Custom Buffer-based PCM-to-WAV binary header wrapping (24kHz, 16-bit mono)

---

## 📋 Prerequisites

Before running this project, ensure you have:

1. **Node.js**: Version 18.0.0 or higher (or Bun/npm/yarn)
2. **Google Gemini API Key**: Obtain a free or paid API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
3. **Audio-Ready Web Browser**: Google Chrome, Microsoft Edge, Safari, or Firefox with microphone permissions granted.

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/raviprakash-world/TANYA-AI---Voice-AI-Conversational-Chatbot
cd voice-ai-chatbot
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory (based on `.env.example`):

```env
# Required: Your Google Gemini API Key
GEMINI_API_KEY="your_gemini_api_key_here"

# Optional: Host URL (automatically configured in Cloud Run / AI Studio)
APP_URL="http://localhost:3000"

# Optional: Port (default is 3000)
PORT=3000
```

> ⚠️ **Important**: Never commit your `.env` file containing actual secrets to public repositories.

---

## 💻 Development & Production Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express server with Vite middleware on `http://localhost:3000` |
| `npm run build` | Compiles the Vite frontend to `dist/` and bundles `server.ts` to `dist/server.cjs` |
| `npm start` | Runs the compiled production server (`node dist/server.cjs`) |
| `npm run lint` | Runs TypeScript compiler checks (`tsc --noEmit`) |

---

## 🔌 API Reference

### 1. Health Check
- **Endpoint**: `GET /api/health`
- **Description**: Returns server status and verifies whether the Gemini API key is configured.
- **Response**:
  ```json
  {
    "status": "ok",
    "hasApiKey": true,
    "time": "2026-08-30T12:00:00.000Z"
  }
  ```

### 2. Multi-turn Conversational Chat
- **Endpoint**: `POST /api/chat`
- **Payload**:
  ```json
  {
    "messages": [
      { "role": "user", "content": "Explain relativity simply." }
    ],
    "systemPrompt": "Optional custom system instruction...",
    "voiceName": "Kore",
    "generateVoice": false
  }
  ```
- **Response**:
  ```json
  {
    "text": "Relativity means that how you see time and space depends on...",
    "audio": null
  }
  ```

### 3. Real-time Streaming Chat (SSE)
- **Endpoint**: `POST /api/chat/stream`
- **Headers**: `Accept: text/event-stream`
- **Payload**:
  ```json
  {
    "messages": [{ "role": "user", "content": "Tell me a short joke." }],
    "systemPrompt": "..."
  }
  ```
- **Stream Format**:
  ```
  data: {"text":"Why "}
  data: {"text":"did the "}
  data: {"text":"robot..."}
  data: {"done":true}
  ```

### 4. Text-to-Speech (TTS)
- **Endpoint**: `POST /api/tts`
- **Payload**:
  ```json
  {
    "text": "Hello! How can I assist you today?",
    "voiceName": "Kore",
    "emotionPrompt": "Warm and friendly"
  }
  ```
- **Response**:
  ```json
  {
    "audioUrl": "data:audio/wav;base64,UklGRi...",
    "voice": "Kore",
    "sampleRate": 24000
  }
  ```

### 5. Audio Speech Transcription
- **Endpoint**: `POST /api/transcribe`
- **Payload**:
  ```json
  {
    "audioData": "data:audio/webm;base64,GkXfo59ChoEBQveBA...",
    "mimeType": "audio/webm"
  }
  ```
- **Response**:
  ```json
  {
    "transcript": "Hello, can you help me with a coding question?"
  }
  ```

---

## 📁 Directory Structure

```
├── .env.example              # Environment variables template
├── metadata.json             # AI Studio applet configuration and permissions
├── package.json              # Project dependencies and build scripts
├── server.ts                 # Full-stack Express server and Gemini AI integrations
├── tsconfig.json             # TypeScript configuration
├── vite.config.ts            # Vite bundler & Tailwind configuration
├── index.html                # HTML entry point
├── src/
│   ├── main.tsx              # React mounting root
│   ├── App.tsx               # Main application controller & state machine
│   ├── types.ts              # Global TypeScript interfaces, personas & presets
│   ├── index.css             # Tailwind styling and custom animations
│   ├── components/
│   │   ├── Header.tsx        # App header, connection badge & settings trigger
│   │   ├── VoiceOrb.tsx      # Interactive 3D reactive particle voice orb
│   │   ├── AudioWaveVisualizer.tsx # Canvas-based real-time frequency visualizer
│   │   ├── VoiceControls.tsx # Microphone button, input bar & control actions
│   │   ├── ChatTimeline.tsx  # Scrollable message list with playback triggers
│   │   ├── ChatMessageBubble.tsx # Individual message bubbles with audio controls
│   │   └── SettingsModal.tsx # Voice persona, speed, pitch & language settings
│   └── utils/
│       └── audioUtils.ts     # Audio context, sound effects & Web Speech helpers
```

---

## 🔒 Security & Best Practices

1. **Server-Side API Key Isolation**: All communication with the Gemini API happens exclusively on the Express backend (`server.ts`). Secret keys are never sent to or visible in client-side code.
2. **Audio Data Sanitization**: Text sent to TTS services is sanitized to strip Markdown syntax, code blocks, and special formatting characters that degrade spoken naturalness.
3. **Browser Permission Management**: Microphone permissions are checked gracefully with descriptive on-screen alerts if access is denied.

---

## ❓ Frequently Asked Questions (FAQ)

#### Q: Why is my microphone not recording?
- Make sure you have clicked **"Allow"** when the browser requests microphone permissions.
- In Google Chrome, verify that the site is served via `https://` or `http://localhost`.

#### Q: How does the AI generate audio so quickly?
- TANYA AI utilizes Google Gemini's native multimodal audio output capabilities (`gemini-3.1-flash-tts-preview`), converting the raw PCM stream directly into a WAV buffer on the server in milliseconds.

#### Q: Can I run this in offline mode?
- If the Gemini API is unreachable or experiencing network latency, the app automatically fails over to the browser's built-in `window.speechSynthesis` and `webkitSpeechRecognition` engines.

---

## 📄 License

This project is licensed under the MIT License. Feel free to customize and expand upon it for your own AI voice applications!
