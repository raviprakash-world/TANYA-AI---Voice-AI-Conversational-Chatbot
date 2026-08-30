import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Volume2, Mic, Sliders, Globe, Music, Sparkles, Check } from 'lucide-react';
import { ChatSettings, SUPPORTED_LANGUAGES, VOICE_PERSONAS, VoicePersona } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ChatSettings;
  onUpdateSettings: (newSettings: Partial<ChatSettings>) => void;
  currentPersona: VoicePersona;
  onSelectPersona: (persona: VoicePersona) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  currentPersona,
  onSelectPersona,
}) => {
  if (!isOpen) return null;

  const geminiVoices: Array<{ name: ChatSettings['geminiVoice']; desc: string }> = [
    { name: 'Kore', desc: 'Warm, clear female tone (Balanced & Friendly)' },
    { name: 'Zephyr', desc: 'Crisp, articulate neutral tone (Sharp & Informative)' },
    { name: 'Puck', desc: 'Energetic, expressive male tone (Playful & Upbeat)' },
    { name: 'Fenrir', desc: 'Deep, calm resonant tone (Grounded & Reassuring)' },
    { name: 'Aoede', desc: 'Poetic, melodic tone (Storytelling & Eloquent)' },
    { name: 'Charon', desc: 'Authoritative, calm tone (Deep & Composed)' },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#05060B]/85 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-lg rounded-3xl bg-[#0B0F19]/95 border border-white/10 shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col backdrop-blur-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 shadow-sm shadow-cyan-500/20">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white tracking-tight">Voice & Neural Settings</h2>
                <p className="text-xs text-slate-400">Configure speech synthesis, AI personas & audio models</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200 border border-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto py-4 space-y-6 text-sm">
            {/* 1. Voice Persona Selection */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                Active AI Persona
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {VOICE_PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => onSelectPersona(p)}
                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between backdrop-blur-md ${
                      currentPersona.id === p.id
                        ? 'bg-cyan-500/15 border-cyan-400/50 text-white shadow-md shadow-cyan-500/15'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/20 text-slate-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="font-semibold text-sm">{p.name}</span>
                      {currentPersona.id === p.id && <Check className="w-4 h-4 text-cyan-400" />}
                    </div>
                    <span className="text-[11px] text-slate-400">{p.tone}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Gemini Prebuilt TTS Voice */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                Gemini TTS Natural Voice
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {geminiVoices.map((v) => (
                  <button
                    key={v.name}
                    onClick={() => onUpdateSettings({ geminiVoice: v.name })}
                    className={`p-2.5 rounded-2xl border text-left transition-all backdrop-blur-md ${
                      settings.geminiVoice === v.name
                        ? 'bg-cyan-500/15 border-cyan-400/50 text-white shadow-sm shadow-cyan-500/15'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/20 text-slate-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-medium text-xs text-cyan-300">{v.name}</span>
                      {settings.geminiVoice === v.name && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-tight">{v.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Speech Recognition Language */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2 flex items-center space-x-1.5">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>Voice Recognition Language</span>
              </label>
              <select
                value={settings.language}
                onChange={(e) => onUpdateSettings({ language: e.target.value })}
                className="w-full bg-[#05060B] border border-white/10 rounded-2xl px-3.5 py-2.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[#05060B] text-slate-200">
                    {lang.name} ({lang.code})
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Speech Speed & Pitch Sliders */}
            <div className="space-y-3 bg-white/[0.03] p-4 rounded-2xl border border-white/10 backdrop-blur-md">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-300 font-medium">Speech Rate (Speed)</span>
                  <span className="text-cyan-400 font-mono">{settings.speechRate}x</span>
                </div>
                <input
                  type="range"
                  min="0.7"
                  max="1.5"
                  step="0.05"
                  value={settings.speechRate}
                  onChange={(e) => onUpdateSettings({ speechRate: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-300 font-medium">Speech Pitch</span>
                  <span className="text-cyan-400 font-mono">{settings.speechPitch}x</span>
                </div>
                <input
                  type="range"
                  min="0.75"
                  max="1.25"
                  step="0.05"
                  value={settings.speechPitch}
                  onChange={(e) => onUpdateSettings({ speechPitch: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            {/* 5. Toggles */}
            <div className="space-y-2.5 pt-1">
              {/* Hands-Free Continuous Mode */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                <div>
                  <div className="font-semibold text-slate-200 text-xs">Hands-Free Continuous Mode</div>
                  <div className="text-[11px] text-slate-400">
                    Automatically listens for your voice when the assistant finishes speaking
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.continuousVoiceMode}
                  onChange={(e) => onUpdateSettings({ continuousVoiceMode: e.target.checked })}
                  className="w-4 h-4 accent-cyan-400 rounded cursor-pointer"
                />
              </div>

              {/* Auto-Play Speech Response */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                <div>
                  <div className="font-semibold text-slate-200 text-xs">Auto-Play Voice Response</div>
                  <div className="text-[11px] text-slate-400">
                    Naturally read all AI answers aloud immediately upon receiving
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoPlaySpeech}
                  onChange={(e) => onUpdateSettings({ autoPlaySpeech: e.target.checked })}
                  className="w-4 h-4 accent-cyan-400 rounded cursor-pointer"
                />
              </div>

              {/* Sound Effects Chimes */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                <div>
                  <div className="font-semibold text-slate-200 text-xs">Auditory Sound Cues</div>
                  <div className="text-[11px] text-slate-400">
                    Play gentle activation and response chimes
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.soundEffects}
                  onChange={(e) => onUpdateSettings({ soundEffects: e.target.checked })}
                  className="w-4 h-4 accent-cyan-400 rounded cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-white/10 flex justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-cyan-500/20"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
