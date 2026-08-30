import React, { useEffect, useRef } from 'react';
import { VoiceState } from '../types';

interface AudioWaveVisualizerProps {
  voiceState: VoiceState;
  audioElement?: HTMLAudioElement | null;
  stream?: MediaStream | null;
  className?: string;
  barCount?: number;
  height?: number;
}

export const AudioWaveVisualizer: React.FC<AudioWaveVisualizerProps> = ({
  voiceState,
  audioElement,
  stream,
  className = '',
  barCount = 32,
  height = 40,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | MediaElementAudioSourceNode | null>(null);

  useEffect(() => {
    // Setup Web Audio Analyser if stream or audio element is provided
    let isCleanedUp = false;

    const setupAudio = async () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
          audioContextRef.current = new AudioCtx();
        }

        const ctx = audioContextRef.current;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.8;
        analyserRef.current = analyser;

        if (stream && voiceState === 'listening') {
          if (sourceRef.current) sourceRef.current.disconnect();
          const micSource = ctx.createMediaStreamSource(stream);
          micSource.connect(analyser);
          sourceRef.current = micSource;
        } else if (audioElement && voiceState === 'speaking') {
          // Only connect if not already connected
          try {
            if (sourceRef.current) sourceRef.current.disconnect();
            const elemSource = ctx.createMediaElementSource(audioElement);
            elemSource.connect(analyser);
            analyser.connect(ctx.destination);
            sourceRef.current = elemSource;
          } catch {
            // Might already be connected to element
          }
        }
      } catch (err) {
        // Fallback to synthetic animation
      }
    };

    if (voiceState === 'listening' && stream) {
      setupAudio();
    } else if (voiceState === 'speaking' && audioElement) {
      setupAudio();
    }

    return () => {
      isCleanedUp = true;
    };
  }, [voiceState, stream, audioElement]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;

    const render = () => {
      if (!canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const h = canvas.height;
      const centerY = h / 2;

      let freqData: Uint8Array | null = null;
      if (analyserRef.current && (voiceState === 'listening' || voiceState === 'speaking')) {
        const bufferLength = analyserRef.current.frequencyBinCount;
        freqData = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(freqData);
      }

      phase += 0.08;
      const barWidth = Math.max(2, (width / barCount) - 3);

      for (let i = 0; i < barCount; i++) {
        const x = i * (barWidth + 3) + barWidth / 2;
        let barHeight = 4;

        if (voiceState === 'speaking') {
          if (freqData && freqData.length > 0) {
            const freqIndex = Math.floor((i / barCount) * freqData.length);
            const val = freqData[freqIndex] / 255;
            barHeight = Math.max(4, val * (h - 6));
          } else {
            // Synthetic speech wave
            const wave = Math.sin(phase + i * 0.35) * Math.cos(phase * 0.7 + i * 0.2);
            barHeight = Math.max(4, Math.abs(wave) * (h * 0.75) + 6);
          }
        } else if (voiceState === 'listening') {
          if (freqData && freqData.length > 0) {
            const freqIndex = Math.floor((i / barCount) * freqData.length);
            const val = freqData[freqIndex] / 255;
            barHeight = Math.max(4, val * (h - 6));
          } else {
            // Pulse wave
            const wave = Math.sin(phase * 1.5 + i * 0.2);
            barHeight = Math.max(4, (wave * 0.5 + 0.5) * (h * 0.5) + 4);
          }
        } else if (voiceState === 'processing') {
          // Shimmer travel wave
          const wave = Math.sin(phase * 2 - i * 0.25);
          barHeight = Math.max(4, (wave * 0.5 + 0.5) * (h * 0.6) + 4);
        } else {
          // Idle ambient gentle breathing
          const wave = Math.sin(phase * 0.5 + i * 0.1);
          barHeight = 4 + (wave * 0.5 + 0.5) * 4;
        }

        // Color styling based on state
        let gradient = ctx.createLinearGradient(x, centerY - barHeight / 2, x, centerY + barHeight / 2);
        if (voiceState === 'speaking') {
          gradient.addColorStop(0, '#22d3ee'); // Cyan
          gradient.addColorStop(0.5, '#60a5fa'); // Blue
          gradient.addColorStop(1, '#a855f7'); // Purple
        } else if (voiceState === 'listening') {
          gradient.addColorStop(0, '#38bdf8'); // Sky
          gradient.addColorStop(0.5, '#22d3ee'); // Cyan
          gradient.addColorStop(1, '#ffffff'); // Pure glow white
        } else if (voiceState === 'processing') {
          gradient.addColorStop(0, '#a855f7'); // Purple
          gradient.addColorStop(0.5, '#ec4899'); // Pink
          gradient.addColorStop(1, '#38bdf8'); // Sky
        } else {
          gradient.addColorStop(0, '#334155'); // Slate
          gradient.addColorStop(1, '#1e293b');
        }

        ctx.fillStyle = gradient;
        ctx.beginPath();
        // Draw rounded bar
        const r = barWidth / 2;
        const topY = centerY - barHeight / 2;
        const bottomY = centerY + barHeight / 2;
        
        ctx.roundRect(x - barWidth / 2, topY, barWidth, barHeight, r);
        ctx.fill();
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [voiceState, barCount]);

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <canvas
        ref={canvasRef}
        width={barCount * 8}
        height={height}
        className="w-full max-w-sm h-full"
      />
    </div>
  );
};
