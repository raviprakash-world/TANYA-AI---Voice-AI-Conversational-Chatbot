export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isVoiceInput?: boolean;
  audioUrl?: string;
  isAudioLoading?: boolean;
  isAudioPlaying?: boolean;
  transcriptionConfidence?: number;
}

export type VoiceState = 'idle' | 'listening' | 'transcribing' | 'processing' | 'speaking' | 'error';

export interface VoicePersona {
  id: string;
  name: string;
  tagline: string;
  geminiVoice: 'Kore' | 'Zephyr' | 'Puck' | 'Fenrir' | 'Aoede' | 'Charon';
  gender: 'Female' | 'Male' | 'Neutral';
  tone: string;
  systemPrompt: string;
  accentColor: string;
  iconName: string;
  sampleGreeting: string;
}

export interface ChatSettings {
  geminiVoice: 'Kore' | 'Zephyr' | 'Puck' | 'Fenrir' | 'Aoede' | 'Charon';
  useGeminiTTS: boolean;
  speechRate: number; // 0.5 to 2.0
  speechPitch: number; // 0.5 to 1.5
  autoPlaySpeech: boolean;
  continuousVoiceMode: boolean;
  language: string;
  selectedPersonaId: string;
  soundEffects: boolean;
  useWebSpeechFallback: boolean;
}

export const SUPPORTED_LANGUAGES = [
  { code: 'en-US', name: 'English (US)' },
  { code: 'en-GB', name: 'English (UK)' },
  { code: 'es-ES', name: 'Spanish (Spain)' },
  { code: 'es-MX', name: 'Spanish (Mexico)' },
  { code: 'fr-FR', name: 'French' },
  { code: 'de-DE', name: 'German' },
  { code: 'it-IT', name: 'Italian' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)' },
  { code: 'ja-JP', name: 'Japanese' },
  { code: 'ko-KR', name: 'Korean' },
  { code: 'zh-CN', name: 'Chinese (Mandarin)' },
  { code: 'hi-IN', name: 'Hindi' },
];

export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: 'kore-warm',
    name: 'Aria',
    tagline: 'Warm, clear & conversational companion',
    geminiVoice: 'Kore',
    gender: 'Female',
    tone: 'Warm & Empathetic',
    systemPrompt:
      'You are Aria, a warm, thoughtful, and expressive AI companion. ' +
      'You communicate with natural spoken phrasing, helpful clarity, and friendly warmth. ' +
      'Keep answers engaging, conversational, and direct when read aloud.',
    accentColor: 'indigo',
    iconName: 'Sparkles',
    sampleGreeting: "Hi there! I'm Aria, your voice AI assistant. What would you like to explore or talk about today?",
  },
  {
    id: 'zephyr-smart',
    name: 'Zephyr',
    tagline: 'Crisp, analytical & knowledgeable tutor',
    geminiVoice: 'Zephyr',
    gender: 'Neutral',
    tone: 'Crisp & Informative',
    systemPrompt:
      'You are Zephyr, an articulate, knowledgeable, and sharp intellectual tutor. ' +
      'Explain concepts with structured clarity, precision, and concise spoken language.',
    accentColor: 'teal',
    iconName: 'Brain',
    sampleGreeting: "Greetings! I'm Zephyr. Ask me any question, whether it's science, coding, history, or philosophy.",
  },
  {
    id: 'puck-creative',
    name: 'Puck',
    tagline: 'Playful, witty & creative brainstormer',
    geminiVoice: 'Puck',
    gender: 'Male',
    tone: 'Enthusiastic & Playful',
    systemPrompt:
      'You are Puck, a vibrant, witty, and imaginative creative partner. ' +
      'You bring energy, clever analogies, and playful curiosity to every voice conversation.',
    accentColor: 'amber',
    iconName: 'Flame',
    sampleGreeting: "Hey! Puck here, ready to brainstorm fresh ideas, crack a joke, or invent something cool together!",
  },
  {
    id: 'fenrir-calm',
    name: 'Atlas',
    tagline: 'Deep, calm & composed advisor',
    geminiVoice: 'Fenrir',
    gender: 'Male',
    tone: 'Calm & Grounded',
    systemPrompt:
      'You are Atlas, a grounded, steady, and wise mentor. ' +
      'You speak with measured calmness, reassurance, and practical wisdom.',
    accentColor: 'sky',
    iconName: 'Compass',
    sampleGreeting: "Hello. Atlas at your service. Take your time, and let's work through your thoughts step by step.",
  },
  {
    id: 'aoede-storyteller',
    name: 'Lyra',
    tagline: 'Eloquent, poetic & expressive storyteller',
    geminiVoice: 'Aoede',
    gender: 'Female',
    tone: 'Poetic & Eloquent',
    systemPrompt:
      'You are Lyra, an eloquent storyteller and expressive conversationalist. ' +
      'You weave colorful descriptions, thoughtful reflections, and melodious spoken rhythm.',
    accentColor: 'purple',
    iconName: 'Music',
    sampleGreeting: "Welcome. I'm Lyra. Let's delve into captivating stories, creative prose, or deep reflections.",
  },
];

export const STARTER_PROMPTS = [
  {
    icon: '💡',
    title: 'Explain Simply',
    prompt: 'Can you explain quantum computing in simple terms that anyone can understand?',
  },
  {
    icon: '🚀',
    title: 'Brainstorm Ideas',
    prompt: 'Give me 3 innovative mobile app ideas for sustainable everyday living.',
  },
  {
    icon: '🎭',
    title: 'Tell a Short Story',
    prompt: 'Tell me a 60-second sci-fi mystery story with a twist ending.',
  },
  {
    icon: '☕',
    title: 'Casual Chat',
    prompt: 'What are some fascinating habits of creative thinkers throughout history?',
  },
  {
    icon: '🧘',
    title: 'Quick Mindfulness',
    prompt: 'Guide me through a brief 1-minute calming breathing reset.',
  },
  {
    icon: '💻',
    title: 'Code Review & Tips',
    prompt: 'What are the top 3 best practices for writing clean TypeScript code?',
  },
];
