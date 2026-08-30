import React, { useState } from 'react';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Volume2, VolumeX, Copy, Check, Sparkles, Mic, Loader2, Play, Square } from 'lucide-react';
import { ChatMessage, VoicePersona } from '../types';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  persona: VoicePersona;
  isPlayingThisAudio: boolean;
  onPlayAudio: (message: ChatMessage) => void;
  onStopAudio: () => void;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  message,
  persona,
  isPlayingThisAudio,
  onPlayAudio,
  onStopAudio,
}) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const formattedTime = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group mb-4`}
    >
      <div
        className={`flex flex-col max-w-[90%] sm:max-w-[80%] md:max-w-[72%] ${
          isUser ? 'items-end' : 'items-start'
        }`}
      >
        {/* Header with Avatar / Name */}
        <div className="flex items-center space-x-2 mb-1 px-1 text-xs text-slate-400">
          {!isUser ? (
            <div className="flex items-center space-x-1.5">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_rgba(34,211,238,0.8)]" />
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-300">
                AI Response Module • {persona.name}
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5">
              {message.isVoiceInput && (
                <span className="inline-flex items-center space-x-1 text-[10px] px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 uppercase tracking-widest font-mono">
                  <Mic className="w-2.5 h-2.5" />
                  <span>Voice</span>
                </span>
              )}
              <span className="font-semibold text-slate-400">User Input</span>
            </div>
          )}
          <span className="text-[10px] text-slate-500 font-mono">{formattedTime}</span>
        </div>

        {/* Message Container Card */}
        <div
          className={`relative px-4 sm:px-5 py-3.5 rounded-2xl transition-all shadow-xl backdrop-blur-xl ${
            isUser
              ? 'bg-gradient-to-br from-cyan-600/85 via-blue-600/85 to-indigo-700/85 text-white rounded-tr-sm border border-cyan-400/30 shadow-cyan-950/40'
              : 'bg-[#0B0F19]/80 text-slate-100 rounded-tl-sm border border-white/10 shadow-2xl'
          }`}
        >
          {/* Markdown Content */}
          <div className="prose prose-invert prose-sm max-w-none break-words leading-relaxed text-sm">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }) => <p className="mb-2 last:mb-0 text-slate-200">{children}</p>,
                ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
                li: ({ children }) => <li className="text-slate-300">{children}</li>,
                strong: ({ children }) => <strong className="font-bold text-white">{children}</strong>,
                em: ({ children }) => <em className="italic text-slate-300">{children}</em>,
                code: ({ node, inline, className, children, ...props }: any) => {
                  return inline ? (
                    <code
                      className="px-1.5 py-0.5 rounded bg-white/10 text-cyan-300 text-xs font-mono border border-white/10"
                      {...props}
                    >
                      {children}
                    </code>
                  ) : (
                    <div className="relative my-2 rounded-xl bg-[#05060B]/90 p-3.5 border border-white/10 text-xs font-mono overflow-x-auto shadow-inner">
                      <code className="text-cyan-200" {...props}>
                        {children}
                      </code>
                    </div>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>

          {/* Assistant Action Bar (Audio Playback / Copy) */}
          {!isUser && (
            <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center space-x-2">
                {/* Voice Play / Stop button */}
                <button
                  id={`play-audio-btn-${message.id}`}
                  onClick={() => {
                    if (isPlayingThisAudio) {
                      onStopAudio();
                    } else {
                      onPlayAudio(message);
                    }
                  }}
                  disabled={message.isAudioLoading}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all backdrop-blur-md ${
                    isPlayingThisAudio
                      ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/30'
                      : 'bg-white/5 hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/30 text-cyan-300 hover:text-cyan-200'
                  }`}
                  title={isPlayingThisAudio ? 'Stop speaking' : 'Listen with natural voice'}
                >
                  {message.isAudioLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                      <span>Synthesizing voice...</span>
                    </>
                  ) : isPlayingThisAudio ? (
                    <>
                      <Square className="w-3 h-3 fill-current text-slate-950" />
                      <span>Stop Voice</span>
                      {/* Mini animated equalizer bars */}
                      <span className="flex items-center space-x-0.5 ml-1">
                        <span className="w-0.5 h-2.5 bg-slate-950 animate-pulse" />
                        <span className="w-0.5 h-3.5 bg-slate-950 animate-bounce" />
                        <span className="w-0.5 h-2 bg-slate-950 animate-pulse" />
                      </span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Read Aloud</span>
                    </>
                  )}
                </button>
              </div>

              {/* Copy Message Button */}
              <button
                onClick={handleCopy}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-slate-200 transition-colors"
                title="Copy text"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
