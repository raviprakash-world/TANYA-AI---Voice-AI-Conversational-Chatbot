import React from 'react';
import { Settings, Trash2, Volume2, VolumeX, Radio, Sparkles } from 'lucide-react';
import { VoicePersona, VOICE_PERSONAS } from '../types';

interface HeaderProps {
  currentPersona: VoicePersona;
  onSelectPersona: (persona: VoicePersona) => void;
  autoPlaySpeech: boolean;
  onToggleAutoPlay: () => void;
  onOpenSettings: () => void;
  onClearChat: () => void;
  messagesCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentPersona,
  onSelectPersona,
  autoPlaySpeech,
  onToggleAutoPlay,
  onOpenSettings,
  onClearChat,
  messagesCount,
}) => {
  return (
    <header className="w-full bg-[#05060B]/75 backdrop-blur-xl border-b border-white/[0.07] px-4 sm:px-8 py-3.5 shrink-0 z-20">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        {/* Brand Logo & Name */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <div className="w-3.5 h-3.5 border-2 border-white/90 rounded-full" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base sm:text-lg font-medium tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
                TANYA AI
              </h1>
              <span className="text-xs text-slate-400 font-normal hidden md:inline">
                • Voice Intelligence
              </span>
            </div>
          </div>
        </div>

        {/* Status Indicator & Controls */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Neural Engine Active Badge */}
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
            <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-300">
              Neural Engine Active
            </span>
          </div>

          {/* Persona Picker Dropdown */}
          <div className="relative">
            <select
              id="persona-selector"
              value={currentPersona.id}
              onChange={(e) => {
                const found = VOICE_PERSONAS.find((p) => p.id === e.target.value);
                if (found) onSelectPersona(found);
              }}
              className="bg-[#0B0F19]/80 border border-white/10 hover:border-cyan-500/40 text-slate-200 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 cursor-pointer font-medium backdrop-blur-md transition-colors"
            >
              {VOICE_PERSONAS.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#0B0F19] text-slate-200">
                  {p.name} ({p.tone})
                </option>
              ))}
            </select>
          </div>

          {/* Auto-Play Speech Toggle */}
          <button
            id="toggle-audio-output-btn"
            onClick={onToggleAutoPlay}
            className={`p-2 rounded-xl border text-xs font-medium transition-all backdrop-blur-md ${
              autoPlaySpeech
                ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/25 shadow-sm shadow-cyan-500/20'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/10'
            }`}
            title={autoPlaySpeech ? 'Voice auto-playback is ON' : 'Voice auto-playback is MUTED'}
          >
            {autoPlaySpeech ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Clear Conversation */}
          {messagesCount > 0 && (
            <button
              id="clear-chat-btn"
              onClick={onClearChat}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 transition-all backdrop-blur-md"
              title="Clear conversation history"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          {/* Settings Button */}
          <button
            id="open-settings-btn"
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-slate-300 hover:text-white transition-all backdrop-blur-md"
            title="Voice & Audio Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

