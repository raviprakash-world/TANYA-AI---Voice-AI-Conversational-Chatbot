import React, { useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, MessageSquare, ArrowDown, Mic } from 'lucide-react';
import { ChatMessage, VoicePersona, STARTER_PROMPTS } from '../types';
import { ChatMessageBubble } from './ChatMessageBubble';

interface ChatTimelineProps {
  messages: ChatMessage[];
  persona: VoicePersona;
  currentlyPlayingId: string | null;
  isStreaming: boolean;
  streamingContent: string;
  onPlayAudio: (message: ChatMessage) => void;
  onStopAudio: () => void;
  onSelectStarterPrompt: (prompt: string) => void;
}

export const ChatTimeline: React.FC<ChatTimelineProps> = ({
  messages,
  persona,
  currentlyPlayingId,
  isStreaming,
  streamingContent,
  onPlayAudio,
  onStopAudio,
  onSelectStarterPrompt,
}) => {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent, isStreaming]);

  const isEmpty = messages.length === 0 && !isStreaming;

  return (
    <div className="flex-1 w-full overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
      {/* Empty State with Suggested Prompts */}
      {isEmpty && (
        <div className="flex flex-col items-center justify-center min-h-[260px] max-w-2xl mx-auto text-center py-6 px-2">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-300 mb-3 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-lg sm:text-xl font-medium tracking-tight text-white mb-1">
            Voice Intelligence Ready
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
            Press the glowing orb or microphone to speak naturally with {persona.name}. You can also select a conversation starter below:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
            {STARTER_PROMPTS.map((item, idx) => (
              <motion.button
                key={idx}
                id={`starter-prompt-${idx}`}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectStarterPrompt(item.prompt)}
                className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-cyan-400/40 text-slate-200 transition-all flex items-start space-x-3 group text-xs sm:text-sm text-left shadow-lg backdrop-blur-md"
              >
                <span className="text-xl shrink-0 p-1.5 rounded-xl bg-white/5 border border-white/10">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white group-hover:text-cyan-300 transition-colors">
                    {item.title}
                  </div>
                  <div className="text-slate-400 text-xs truncate mt-0.5 font-normal">
                    {item.prompt}
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Message List */}
      {messages.map((message) => (
        <ChatMessageBubble
          key={message.id}
          message={message}
          persona={persona}
          isPlayingThisAudio={currentlyPlayingId === message.id}
          onPlayAudio={onPlayAudio}
          onStopAudio={onStopAudio}
        />
      ))}

      {/* Live Streaming Message Bubble */}
      {isStreaming && (
        <div className="flex justify-start w-full mb-4">
          <div className="flex flex-col max-w-[90%] sm:max-w-[80%] md:max-w-[72%] items-start">
            <div className="flex items-center space-x-1.5 mb-1 px-1 text-xs text-cyan-400 font-medium">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_rgba(34,211,238,0.8)]" />
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-300">
                {persona.name} is streaming response...
              </span>
            </div>
            <div className="px-4 sm:px-5 py-3.5 rounded-2xl rounded-tl-sm bg-[#0B0F19]/90 border border-cyan-400/40 text-slate-100 shadow-2xl backdrop-blur-xl">
              <div className="text-sm leading-relaxed whitespace-pre-wrap">
                {streamingContent || (
                  <span className="inline-flex items-center space-x-2 text-slate-400">
                    <span>Synthesizing response</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse delay-150" />
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse delay-300" />
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div ref={scrollEndRef} className="h-2" />
    </div>
  );
};
