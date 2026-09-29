
export interface MusicAnalysis {
  bpm: number;
  key: string;
  mood: string;
  originalGenre: string;
  dominantInstruments: string[];
  autotuneLevel: 'None' | 'Light' | 'Heavy' | 'Robotic';
  structure: string[];
}

export interface SunoOutput {
  title: string;
  suno_style_prompt: string;
  lyrics: string;
  original_lyrics: string;
}

export interface GenerationResult {
  analysis: MusicAnalysis;
  fusion: SunoOutput;
  sourceTitle?: string;
  thumbnail?: string;
}

export enum AppStatus {
  IDLE = 'IDLE',
  EXTRACTING = 'EXTRACTING',
  ANALYZING = 'ANALYZING',
  FUSING = 'FUSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}
