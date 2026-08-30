import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Volume2, Square, Sparkles, AlertCircle, Loader2 } from 'lucide-react';
import { VoiceState, VoicePersona } from '../types';

interface VoiceOrbProps {
  voiceState: VoiceState;
  persona: VoicePersona;
  interimTranscript?: string;
  onOrbClick: () => void;
  onInterrupt: () => void;
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  voiceState,
  persona,
  interimTranscript,
  onOrbClick,
  onInterrupt,
}) => {
  const getStateColors = () => {
    switch (voiceState) {
      case 'listening':
        return {
          glow: 'rgba(34, 211, 238, 0.45)',
          shadow: 'shadow-[0_0_80px_rgba(34,211,238,0.45)]',
          border: 'border-cyan-400/50',
          ring1: 'border-cyan-400/40',
          ring2: 'border-cyan-500/20',
          title: 'Listening...',
          telemetry: 'Neural Stream Active • Mic: 44.1kHz',
        };
      case 'transcribing':
        return {
          glow: 'rgba(56, 189, 248, 0.45)',
          shadow: 'shadow-[0_0_80px_rgba(56,189,248,0.45)]',
          border: 'border-sky-400/50',
          ring1: 'border-sky-400/40',
          ring2: 'border-sky-500/20',
          title: 'Transcribing...',
          telemetry: 'Encoding Audio Buffer • Latency: 14ms',
        };
      case 'processing':
        return {
          glow: 'rgba(168, 85, 247, 0.45)',
          shadow: 'shadow-[0_0_80px_rgba(168,85,247,0.45)]',
          border: 'border-purple-400/50',
          ring1: 'border-purple-400/40',
          ring2: 'border-indigo-500/20',
          title: 'Thinking...',
          telemetry: 'Synthesizing Gemini 3.7 Inference',
        };
      case 'speaking':
        return {
          glow: 'rgba(59, 130, 246, 0.5)',
          shadow: 'shadow-[0_0_90px_rgba(59,130,246,0.45)]',
          border: 'border-blue-400/50',
          ring1: 'border-blue-400/40',
          ring2: 'border-cyan-500/20',
          title: `${persona.name} is Speaking`,
          telemetry: `TTS Stream: ${persona.geminiVoice} Voice • Latency: 12ms`,
        };
      case 'error':
        return {
          glow: 'rgba(244, 63, 94, 0.45)',
          shadow: 'shadow-[0_0_80px_rgba(244,63,94,0.45)]',
          border: 'border-rose-400/50',
          ring1: 'border-rose-400/40',
          ring2: 'border-rose-500/20',
          title: 'Connection Issue',
          telemetry: 'Click orb to retry speech input',
        };
      case 'idle':
      default:
        return {
          glow: 'rgba(34, 211, 238, 0.2)',
          shadow: 'shadow-[0_0_70px_rgba(34,211,238,0.25)]',
          border: 'border-cyan-500/20',
          ring1: 'border-cyan-500/20',
          ring2: 'border-blue-500/10',
          title: 'Aura Voice Ready',
          telemetry: `Frequency: 44.1kHz • Voice: ${persona.geminiVoice} • ${persona.tone}`,
        };
    }
  };

  const stateConfig = getStateColors();

  return (
    <div className="relative flex flex-col items-center justify-center py-2 select-none">
      {/* Concentric Ambient Resonance Rings */}
      <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
        {/* Deep ambient blur glow */}
        <div
          className="absolute inset-0 rounded-full blur-3xl transition-all duration-700 pointer-events-none opacity-70"
          style={{ backgroundColor: stateConfig.glow }}
        />

        {/* Concentric Decorative Rings */}
        <div className={`absolute -inset-4 sm:-inset-6 border ${stateConfig.ring1} rounded-full pointer-events-none transition-colors duration-500`} />
        <div className={`absolute -inset-10 sm:-inset-14 border ${stateConfig.ring2} rounded-full pointer-events-none transition-colors duration-500`} />

        {/* Pulsing Animated Waveforms for Active States */}
        <AnimatePresence>
          {(voiceState === 'listening' || voiceState === 'speaking') && (
            <>
              <motion.div
                initial={{ scale: 0.95, opacity: 0.8 }}
                animate={{ scale: [1, 1.35, 1.6], opacity: [0.7, 0.25, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border border-cyan-400/40 pointer-events-none"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0.8 }}
                animate={{ scale: [1, 1.25, 1.45], opacity: [0.7, 0.2, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, delay: 0.8, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border border-blue-400/30 pointer-events-none"
              />
            </>
          )}

          {voiceState === 'processing' && (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-3 rounded-full border border-dashed border-purple-400/50 pointer-events-none"
            />
          )}
        </AnimatePresence>

        {/* Central Clickable Orb Sphere */}
        <motion.button
          id="voice-ai-orb-button"
          onClick={voiceState === 'speaking' ? onInterrupt : onOrbClick}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className={`relative w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-tr from-[#1A2035] via-[#2A3A6A] to-[#0F172A] ${stateConfig.shadow} border ${stateConfig.border} flex items-center justify-center cursor-pointer transition-all duration-500 group z-10 overflow-hidden`}
        >
          {/* Subtle Rotating Gradient Ring */}
          <div className="absolute inset-[-4px] rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 opacity-25 group-hover:opacity-40 transition-opacity duration-300" />

          {/* Inner Light Reflection */}
          <div className="absolute top-2 left-4 w-12 h-6 bg-white/10 rounded-full blur-[2px] transform -rotate-25 pointer-events-none" />

          {/* Central Equalizer Waveform & State Icons */}
          <div className="relative z-20 flex flex-col items-center justify-center">
            {voiceState === 'listening' ? (
              <div className="flex items-center space-x-1.5 h-16">
                <motion.div
                  animate={{ height: ['14px', '28px', '14px'] }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-1.5 bg-cyan-400 rounded-full opacity-60"
                />
                <motion.div
                  animate={{ height: ['20px', '48px', '20px'] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: 0.1, ease: 'easeInOut' }}
                  className="w-1.5 bg-cyan-300 rounded-full shadow-[0_0_8px_rgba(103,232,249,0.8)]"
                />
                <motion.div
                  animate={{ height: ['16px', '38px', '16px'] }}
                  transition={{ duration: 0.85, repeat: Infinity, delay: 0.2, ease: 'easeInOut' }}
                  className="w-1.5 bg-blue-400 rounded-full"
                />
                <motion.div
                  animate={{ height: ['24px', '54px', '24px'] }}
                  transition={{ duration: 1.0, repeat: Infinity, delay: 0.15, ease: 'easeInOut' }}
                  className="w-1.5 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.7)]"
                />
                <motion.div
                  animate={{ height: ['18px', '42px', '18px'] }}
                  transition={{ duration: 0.88, repeat: Infinity, delay: 0.25, ease: 'easeInOut' }}
                  className="w-1.5 bg-blue-400 rounded-full"
                />
                <motion.div
                  animate={{ height: ['12px', '26px', '12px'] }}
                  transition={{ duration: 0.75, repeat: Infinity, delay: 0.35, ease: 'easeInOut' }}
                  className="w-1.5 bg-cyan-400 rounded-full opacity-60"
                />
              </div>
            ) : voiceState === 'speaking' ? (
              <div className="flex flex-col items-center">
                <div className="flex items-center space-x-1.5 h-14 group-hover:hidden">
                  <motion.div
                    animate={{ height: ['12px', '32px', '12px'] }}
                    transition={{ duration: 0.7, repeat: Infinity }}
                    className="w-1.5 bg-cyan-400 rounded-full"
                  />
                  <motion.div
                    animate={{ height: ['18px', '44px', '18px'] }}
                    transition={{ duration: 0.85, repeat: Infinity, delay: 0.1 }}
                    className="w-1.5 bg-blue-300 rounded-full shadow-[0_0_8px_rgba(147,197,253,0.8)]"
                  />
                  <motion.div
                    animate={{ height: ['24px', '56px', '24px'] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: 0.2 }}
                    className="w-1.5 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.8)]"
                  />
                  <motion.div
                    animate={{ height: ['16px', '40px', '16px'] }}
                    transition={{ duration: 0.8, repeat: Infinity, delay: 0.15 }}
                    className="w-1.5 bg-purple-400 rounded-full"
                  />
                  <motion.div
                    animate={{ height: ['10px', '28px', '10px'] }}
                    transition={{ duration: 0.75, repeat: Infinity, delay: 0.3 }}
                    className="w-1.5 bg-cyan-400 rounded-full"
                  />
                </div>
                {/* On hover when speaking, show stop/interrupt button */}
                <div className="hidden group-hover:flex flex-col items-center justify-center text-rose-300">
                  <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center mb-1">
                    <Square className="w-5 h-5 fill-current" />
                  </div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-rose-300">Interrupt</span>
                </div>
              </div>
            ) : voiceState === 'processing' || voiceState === 'transcribing' ? (
              <div className="flex flex-col items-center justify-center space-y-1.5">
                <Loader2 className="w-8 h-8 text-cyan-300 animate-spin" />
                <span className="text-[10px] uppercase font-semibold tracking-widest text-cyan-300">Thinking</span>
              </div>
            ) : voiceState === 'error' ? (
              <div className="flex flex-col items-center justify-center space-y-1 text-rose-400">
                <AlertCircle className="w-8 h-8" />
                <span className="text-[10px] uppercase font-bold tracking-wider">Retry</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-2 text-slate-300 group-hover:text-cyan-300 transition-colors">
                <div className="flex items-center space-x-1.5">
                  <div className="w-1.5 h-6 bg-cyan-400 rounded-full opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className="w-1.5 h-10 bg-cyan-300 rounded-full shadow-[0_0_10px_rgba(103,232,249,0.5)]" />
                  <div className="w-1.5 h-14 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.5)]" />
                  <div className="w-1.5 h-8 bg-blue-400 rounded-full" />
                  <div className="w-1.5 h-5 bg-cyan-400 rounded-full opacity-60 group-hover:opacity-100 transition-opacity" />
                </div>
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-slate-300 group-hover:text-cyan-200 transition-colors">
                  Tap to Talk
                </span>
              </div>
            )}
          </div>
        </motion.button>
      </div>

      {/* Telemetry Status Section Below Orb */}
      <div className="mt-3 text-center flex flex-col items-center px-4 max-w-lg">
        <h2 className="text-xl sm:text-2xl font-light tracking-wide text-white">
          {stateConfig.title}
        </h2>
        <p className="text-slate-400 text-xs font-mono uppercase tracking-[0.2em] mt-1">
          {stateConfig.telemetry}
        </p>

        {/* Live Transcription Floating Pill when user speaks */}
        <AnimatePresence>
          {voiceState === 'listening' && interimTranscript && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.95 }}
              className="mt-2.5 px-4 py-2 rounded-2xl bg-white/5 border border-cyan-400/30 backdrop-blur-xl shadow-xl max-w-sm sm:max-w-md text-center"
            >
              <div className="text-[9px] uppercase tracking-widest text-cyan-400 font-bold mb-0.5">
                Live Transcription
              </div>
              <p className="text-sm text-slate-200 italic leading-relaxed">
                "{interimTranscript}..."
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

