import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChatMessage,
  VoicePersona,
  VoiceState,
  ChatSettings,
  VOICE_PERSONAS,
} from './types';
import {
  soundEffects,
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  speakWithBrowser,
  stopBrowserSpeech,
  AudioRecorder,
} from './utils/audioUtils';
import { Header } from './components/Header';
import { VoiceOrb } from './components/VoiceOrb';
import { ChatTimeline } from './components/ChatTimeline';
import { VoiceControls } from './components/VoiceControls';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  // Voice Persona State
  const [currentPersona, setCurrentPersona] = useState<VoicePersona>(VOICE_PERSONAS[0]);

  // Settings State
  const [settings, setSettings] = useState<ChatSettings>({
    geminiVoice: 'Kore',
    useGeminiTTS: true,
    speechRate: 1.0,
    speechPitch: 1.0,
    autoPlaySpeech: true,
    continuousVoiceMode: false,
    language: 'en-US',
    selectedPersonaId: VOICE_PERSONAS[0].id,
    soundEffects: true,
    useWebSpeechFallback: true,
  });

  // Conversation Messages State
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Voice Interaction State
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');

  // Audio Playback State
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');

  // Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Refs for audio and recognition
  const recognitionRef = useRef<any>(null);
  const audioRecorderRef = useRef<AudioRecorder | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isContinuousActiveRef = useRef(false);

  // Synchronize ref for continuous mode
  useEffect(() => {
    isContinuousActiveRef.current = settings.continuousVoiceMode;
  }, [settings.continuousVoiceMode]);

  // Stop any active audio playback
  const stopCurrentAudio = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
    stopBrowserSpeech();
    setCurrentlyPlayingId(null);
    if (voiceState === 'speaking') {
      setVoiceState('idle');
    }
  }, [voiceState]);

  // Text-To-Speech Playback Engine
  const playSpeech = useCallback(
    async (text: string, messageId?: string) => {
      stopCurrentAudio();
      setVoiceState('speaking');
      if (messageId) setCurrentlyPlayingId(messageId);

      // Attempt Gemini TTS first if enabled
      if (settings.useGeminiTTS) {
        try {
          if (messageId) {
            setMessages((prev) =>
              prev.map((m) => (m.id === messageId ? { ...m, isAudioLoading: true } : m))
            );
          }

          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text,
              voiceName: currentPersona.geminiVoice || settings.geminiVoice,
              emotionPrompt: currentPersona.tone,
            }),
          });

          if (!res.ok) {
            throw new Error(`TTS API failed with status ${res.status}`);
          }

          const data = await res.json();
          if (data.audioUrl) {
            if (messageId) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === messageId
                    ? { ...m, audioUrl: data.audioUrl, isAudioLoading: false }
                    : m
                )
              );
            }

            if (!audioElementRef.current) {
              audioElementRef.current = new Audio();
            }

            const audio = audioElementRef.current;
            audio.src = data.audioUrl;
            audio.playbackRate = settings.speechRate || 1.0;

            audio.onended = () => {
              setCurrentlyPlayingId(null);
              setVoiceState('idle');
              // If hands-free continuous mode is active, trigger listening
              if (isContinuousActiveRef.current) {
                setTimeout(() => {
                  startListening();
                }, 400);
              }
            };

            audio.onerror = () => {
              console.warn('Audio playback error, falling back to Web Speech API');
              fallbackToWebSpeech(text, messageId);
            };

            await audio.play();
            return;
          }
        } catch (err) {
          console.warn('Gemini TTS error, falling back to Web Speech:', err);
          if (messageId) {
            setMessages((prev) =>
              prev.map((m) => (m.id === messageId ? { ...m, isAudioLoading: false } : m))
            );
          }
        }
      }

      // Fallback: Browser Web Speech API Synthesis
      fallbackToWebSpeech(text, messageId);
    },
    [currentPersona, settings, stopCurrentAudio]
  );

  const fallbackToWebSpeech = (text: string, messageId?: string) => {
    speakWithBrowser(text, {
      language: settings.language,
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      voiceGender: currentPersona.gender,
      onStart: () => {
        setVoiceState('speaking');
        if (messageId) setCurrentlyPlayingId(messageId);
      },
      onEnd: () => {
        setCurrentlyPlayingId(null);
        setVoiceState('idle');
        if (isContinuousActiveRef.current) {
          setTimeout(() => {
            startListening();
          }, 400);
        }
      },
      onError: () => {
        setCurrentlyPlayingId(null);
        setVoiceState('idle');
      },
    });
  };

  // Send message and get AI response
  const sendMessage = async (userText: string, isVoice = false) => {
    if (!userText.trim()) return;

    // Stop ongoing speech
    stopCurrentAudio();

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: userText.trim(),
      timestamp: Date.now(),
      isVoiceInput: isVoice,
    };

    setMessages((prev) => [...prev, userMessage]);
    setVoiceState('processing');
    setIsStreaming(true);
    setStreamingContent('');

    if (settings.soundEffects) {
      soundEffects.playResponseReceived();
    }

    try {
      const history = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Stream response using SSE
      let fullAssistantText = '';
      let streamFailed = false;

      try {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history,
            systemPrompt: currentPersona.systemPrompt,
          }),
        });

        if (!response.ok || !response.body) {
          let errorMsg = `Stream failed with status ${response.status}`;
          try {
            const errData = await response.json();
            if (errData?.error) errorMsg = errData.error;
          } catch {}
          throw new Error(errorMsg);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.replace('data: ', ''));
                if (data.error) {
                  throw new Error(data.error);
                }
                if (data.text) {
                  fullAssistantText += data.text;
                  setStreamingContent(fullAssistantText);
                }
                if (data.done) {
                  break;
                }
              } catch (parseErr: any) {
                if (parseErr.message && !parseErr.message.includes('JSON')) {
                  throw parseErr;
                }
              }
            }
          }
        }
      } catch (streamErr) {
        console.warn('Streaming failed, attempting standard chat endpoint fallback...', streamErr);
        streamFailed = true;

        // Fallback to standard /api/chat if streaming was interrupted or failed
        const chatRes = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history,
            systemPrompt: currentPersona.systemPrompt,
          }),
        });

        if (!chatRes.ok) {
          const errData = await chatRes.json().catch(() => ({}));
          throw new Error(errData.error || `Server responded with ${chatRes.status}`);
        }

        const chatData = await chatRes.json();
        fullAssistantText = chatData.text || '';
      }

      setIsStreaming(false);
      setStreamingContent('');

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: 'assistant',
        content: fullAssistantText || "I'm here to help! Could you please repeat that?",
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setVoiceState('idle');

      // Auto-play voice response if enabled
      if (settings.autoPlaySpeech && fullAssistantText) {
        await playSpeech(fullAssistantText, assistantMessage.id);
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      setIsStreaming(false);
      setStreamingContent('');
      setVoiceState('error');

      // Reset voice state to idle after brief notice so user can continue chatting
      setTimeout(() => {
        setVoiceState((current) => (current === 'error' ? 'idle' : current));
      }, 3500);

      const errorMessage: ChatMessage = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        content: `I encountered a momentary service issue: ${err.message || 'Please try again in a moment.'}`,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    }
  };

  // Start Voice Recognition
  const startListening = async () => {
    stopCurrentAudio();

    if (settings.soundEffects) {
      soundEffects.playStartListening();
    }

    setInterimTranscript('');
    setFinalTranscript('');

    // Check browser SpeechRecognition support
    if (isSpeechRecognitionSupported()) {
      try {
        if (recognitionRef.current) {
          recognitionRef.current.abort();
        }

        const recognition = createSpeechRecognition(settings.language);
        recognitionRef.current = recognition;

        // Obtain media stream for audio waveform visualizer
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          mediaStreamRef.current = stream;
        } catch {
          // Visualizer will fallback to synthetic wave
        }

        let accumulatedTranscript = '';

        recognition.onstart = () => {
          setVoiceState('listening');
        };

        recognition.onresult = (event: any) => {
          let interim = '';
          let final = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              final += event.results[i][0].transcript;
            } else {
              interim += event.results[i][0].transcript;
            }
          }

          if (final) {
            accumulatedTranscript += ' ' + final;
            setFinalTranscript(accumulatedTranscript.trim());
          }

          setInterimTranscript(interim || accumulatedTranscript);

          // Reset silence debounce timer on new speech
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
          }

          // Auto-submit after 1.6s of silence after final speech
          if (final && !interim) {
            silenceTimerRef.current = setTimeout(() => {
              stopListening();
            }, 1600);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('SpeechRecognition error:', event.error);
          if (event.error === 'no-speech') {
            // benign
          } else if (event.error === 'not-allowed') {
            setVoiceState('error');
          }
        };

        recognition.onend = () => {
          // If we have recognized text, send it
          if (accumulatedTranscript.trim()) {
            const query = accumulatedTranscript.trim();
            accumulatedTranscript = '';
            sendMessage(query, true);
          } else if (voiceState === 'listening') {
            setVoiceState('idle');
          }
        };

        recognition.start();
        return;
      } catch (err) {
        console.warn('SpeechRecognition initiation failed:', err);
      }
    }

    // Fallback: AudioRecorder with Gemini Transcribe
    try {
      if (!audioRecorderRef.current) {
        audioRecorderRef.current = new AudioRecorder();
      }
      await audioRecorderRef.current.start();
      setVoiceState('listening');
    } catch (err) {
      console.error('Audio recorder error:', err);
      setVoiceState('error');
    }
  };

  // Stop Voice Recognition
  const stopListening = async () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    if (settings.soundEffects) {
      soundEffects.playStopListening();
    }

    // Stop SpeechRecognition if active
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }

    // Stop MediaRecorder fallback if active
    if (audioRecorderRef.current) {
      try {
        setVoiceState('transcribing');
        const { base64, mimeType } = await audioRecorderRef.current.stop();
        // Call Gemini Transcribe endpoint
        const res = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioData: base64, mimeType }),
        });
        const data = await res.json();
        if (data.transcript && data.transcript.trim()) {
          sendMessage(data.transcript.trim(), true);
        } else {
          setVoiceState('idle');
        }
      } catch (err) {
        console.error('Transcription error:', err);
        setVoiceState('idle');
      }
    }

    // Clean up mic stream
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  // User interrupts AI speech
  const handleInterrupt = () => {
    stopCurrentAudio();
    if (settings.soundEffects) {
      soundEffects.playStopListening();
    }
    startListening();
  };

  // Persona change handler
  const handleSelectPersona = (persona: VoicePersona) => {
    setCurrentPersona(persona);
    setSettings((prev) => ({
      ...prev,
      selectedPersonaId: persona.id,
      geminiVoice: persona.geminiVoice,
    }));
    // Greet user with new persona voice if chat is empty
    if (messages.length === 0) {
      const greetingMsg: ChatMessage = {
        id: `greeting-${Date.now()}`,
        role: 'assistant',
        content: persona.sampleGreeting,
        timestamp: Date.now(),
      };
      setMessages([greetingMsg]);
      if (settings.autoPlaySpeech) {
        playSpeech(persona.sampleGreeting, greetingMsg.id);
      }
    }
  };

  // Initial welcome greeting
  useEffect(() => {
    const initialGreeting: ChatMessage = {
      id: 'initial-greeting',
      role: 'assistant',
      content: currentPersona.sampleGreeting,
      timestamp: Date.now(),
    };
    setMessages([initialGreeting]);
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#05060B] text-slate-200 overflow-hidden select-none relative">
      {/* Immersive Ambient Nebula Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] bg-blue-900/20 rounded-full blur-[140px]" />
        <div className="absolute bottom-[-15%] right-[-5%] w-[55%] h-[55%] bg-purple-900/15 rounded-full blur-[160px]" />
        <div className="absolute top-[30%] right-[15%] w-[35%] h-[35%] bg-cyan-900/10 rounded-full blur-[120px]" />
      </div>

      {/* Top Header */}
      <Header
        currentPersona={currentPersona}
        onSelectPersona={handleSelectPersona}
        autoPlaySpeech={settings.autoPlaySpeech}
        onToggleAutoPlay={() =>
          setSettings((prev) => ({ ...prev, autoPlaySpeech: !prev.autoPlaySpeech }))
        }
        onOpenSettings={() => setIsSettingsOpen(true)}
        onClearChat={() => {
          stopCurrentAudio();
          setMessages([]);
        }}
        messagesCount={messages.length}
      />

      {/* Main Conversation Canvas */}
      <main className="flex-1 flex flex-col min-h-0 relative max-w-5xl w-full mx-auto z-10 px-2 sm:px-4">
        {/* Dynamic Voice AI Presence Centerpiece */}
        <div className="shrink-0 pt-2 pb-1 flex flex-col items-center">
          <VoiceOrb
            voiceState={voiceState}
            persona={currentPersona}
            interimTranscript={interimTranscript}
            onOrbClick={() => {
              if (voiceState === 'listening') {
                stopListening();
              } else {
                startListening();
              }
            }}
            onInterrupt={handleInterrupt}
          />
        </div>

        {/* Scrollable Chat Message Timeline */}
        <div className="flex-1 min-h-0 flex flex-col bg-white/[0.02] rounded-2xl mx-2 sm:mx-4 border border-white/[0.08] backdrop-blur-xl overflow-hidden shadow-2xl">
          <ChatTimeline
            messages={messages}
            persona={currentPersona}
            currentlyPlayingId={currentlyPlayingId}
            isStreaming={isStreaming}
            streamingContent={streamingContent}
            onPlayAudio={(msg) => playSpeech(msg.content, msg.id)}
            onStopAudio={stopCurrentAudio}
            onSelectStarterPrompt={(prompt) => sendMessage(prompt, false)}
          />
        </div>

        {/* Voice & Text Action Dock */}
        <div className="shrink-0">
          <VoiceControls
            voiceState={voiceState}
            interimTranscript={interimTranscript}
            continuousMode={settings.continuousVoiceMode}
            onToggleContinuousMode={() => {
              const newMode = !settings.continuousVoiceMode;
              setSettings((prev) => ({ ...prev, continuousVoiceMode: newMode }));
              if (newMode && voiceState === 'idle') {
                startListening();
              }
            }}
            onStartListening={startListening}
            onStopListening={stopListening}
            onSendMessage={(text) => sendMessage(text, false)}
            onInterrupt={handleInterrupt}
            stream={mediaStreamRef.current}
          />
        </div>
      </main>

      {/* Telemetry Footer Status */}
      <footer className="z-10 px-4 pb-2 pt-0 flex justify-center items-center shrink-0">
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-[10px] uppercase tracking-[0.22em] text-slate-500 font-mono font-semibold">
          <span>Voice: <span className="text-cyan-400/80">{currentPersona.geminiVoice}</span></span>
          <span className="hidden sm:inline">•</span>
          <span>Persona: <span className="text-slate-300">{currentPersona.name}</span></span>
          <span className="hidden sm:inline">•</span>
          <span>Engine: <span className="text-slate-300">Gemini 3.7</span></span>
          <span className="hidden sm:inline">•</span>
          <span>Audio: <span className="text-emerald-400/80">44.1kHz</span></span>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(newVals) => setSettings((prev) => ({ ...prev, ...newVals }))}
        currentPersona={currentPersona}
        onSelectPersona={handleSelectPersona}
      />
    </div>
  );
}
