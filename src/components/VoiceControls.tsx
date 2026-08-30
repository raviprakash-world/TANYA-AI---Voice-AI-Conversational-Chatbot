import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Send, Square, Volume2, Sparkles, RefreshCw, Radio } from 'lucide-react';
import { VoiceState } from '../types';
import { AudioWaveVisualizer } from './AudioWaveVisualizer';

interface VoiceControlsProps {
  voiceState: VoiceState;
  interimTranscript: string;
  continuousMode: boolean;
  onToggleContinuousMode: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onSendMessage: (text: string, isVoice: boolean) => void;
  onInterrupt: () => void;
  stream: MediaStream | null;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  voiceState,
  interimTranscript,
  continuousMode,
  onToggleContinuousMode,
  onStartListening,
  onStopListening,
  onSendMessage,
  onInterrupt,
  stream,
}) => {
  const [inputText, setInputText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim(), false);
    setInputText('');
  };

  const isListening = voiceState === 'listening';
  const isSpeaking = voiceState === 'speaking';
  const isProcessing = voiceState === 'processing' || voiceState === 'transcribing';

  return (
    <div className="w-full max-w-4xl mx-auto px-2 sm:px-4 pb-3 pt-2">
      {/* Real-time Voice Visualizer Bar when listening or speaking */}
      <AnimatePresence>
        {(isListening || isSpeaking) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-2.5 px-4 py-2 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between shadow-2xl overflow-hidden backdrop-blur-xl"
          >
            <div className="flex items-center space-x-2 text-xs font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  isListening
                    ? 'bg-cyan-400 animate-ping shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                    : 'bg-blue-400 animate-pulse'
                }`}
              />
              <span className={isListening ? 'text-cyan-300 font-mono text-xs' : 'text-blue-300 font-mono text-xs'}>
                {isListening ? 'LIVE AUDIO STREAM' : 'SYNTHESIZING SPEECH'}
              </span>
            </div>

            <AudioWaveVisualizer
              voiceState={voiceState}
              stream={stream}
              barCount={28}
              height={24}
              className="flex-1 max-w-xs mx-4"
            />

            <button
              onClick={isSpeaking ? onInterrupt : onStopListening}
              className="px-3 py-1 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center space-x-1.5 transition-colors backdrop-blur-md"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>{isSpeaking ? 'Interrupt' : 'Done'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Input Dock */}
      <div className="relative rounded-2xl bg-white/5 border border-white/10 p-1.5 sm:p-2 shadow-2xl backdrop-blur-xl flex items-center space-x-2">
        {/* Continuous Hands-Free Dialogue Mode Pill Button */}
        <button
          id="toggle-hands-free-btn"
          type="button"
          onClick={onToggleContinuousMode}
          className={`shrink-0 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-all backdrop-blur-md ${
            continuousMode
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm shadow-cyan-500/20'
              : 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200 border border-white/10'
          }`}
          title="Hands-free continuous conversation mode: auto-listens when AI finishes speaking"
        >
          <Radio className={`w-3.5 h-3.5 ${continuousMode ? 'animate-pulse text-cyan-400' : ''}`} />
          <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider">
            {continuousMode ? 'Hands-Free' : 'Hands-Free'}
          </span>
        </button>

        {/* Text Input fallback */}
        <form onSubmit={handleSubmit} className="flex-1 relative flex items-center min-w-0">
          <input
            ref={inputRef}
            id="chat-text-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isListening
                ? 'Listening to speech... (or type here)'
                : 'Type a message or press space/mic to talk...'
            }
            disabled={isProcessing}
            className="w-full bg-[#05060B]/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30 transition-all font-normal"
          />

          {inputText.trim() && (
            <button
              id="send-text-btn"
              type="submit"
              disabled={isProcessing}
              className="absolute right-1.5 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-cyan-500/20"
              title="Send message"
            >
              <Send className="w-3.5 h-3.5 inline mr-1" />
              <span>SEND</span>
            </button>
          )}
        </form>

        {/* Primary Glowing Microphone Toggle Button */}
        <motion.button
          id="main-voice-mic-btn"
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            if (isSpeaking) {
              onInterrupt();
            } else if (isListening) {
              onStopListening();
            } else {
              onStartListening();
            }
          }}
          disabled={isProcessing}
          className={`relative shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-bold transition-all shadow-lg ${
            isListening
              ? 'bg-gradient-to-r from-cyan-400 to-teal-400 text-slate-950 ring-4 ring-cyan-400/30 shadow-cyan-400/40'
              : isSpeaking
              ? 'bg-gradient-to-r from-rose-500 to-red-600 text-white ring-4 ring-rose-500/30'
              : 'bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 hover:brightness-110 text-slate-950 shadow-cyan-500/30'
          }`}
          title={
            isListening
              ? 'Click to finish speaking'
              : isSpeaking
              ? 'Click to interrupt'
              : 'Click to speak with voice'
          }
        >
          {isListening ? (
            <Square className="w-4 h-4 fill-current animate-pulse" />
          ) : isSpeaking ? (
            <Square className="w-4 h-4 fill-current" />
          ) : (
            <Mic className="w-5 h-5 text-slate-950" />
          )}
        </motion.button>
      </div>
    </div>
  );
};
