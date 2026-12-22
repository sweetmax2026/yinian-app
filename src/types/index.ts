export type MeditationMethod = 'nose' | 'breath_count' | 'thoughts';
export type MeditationMinutes = 3 | 5 | 10 | 15;
export type Theme = 'paper' | 'celadon' | 'ink';
export type SoundMode = 'muyu' | 'glow';
export type Tab = 'now' | 'scripture' | 'pureday' | 'trace';

export interface ScriptureSection {
  id: string;
  chapterTitle: string;
  sectionIndex: number;
  title: string;
  estimatedMinutes: number;
  paragraphs: string[];
  glossary: Record<string, { pinyin: string; meaning: string }>;
  translation: string;
  keyTakeaways: string[];
  microPractice?: { prompt: string; recommendedMethod?: MeditationMethod };
}

export interface PracticeLog {
  id?: number;
  type: 'reading' | 'meditation' | 'crack' | 'boredom_observe' | 'reflection' | 'pureday_close' | 'pureday_vow';
  timestamp: number;
  dateKey: string;
  payload: Record<string, unknown>;
}

export interface ReadingNote {
  id?: number;
  scriptureId: string;
  sectionId: string;
  paragraphIndex: number;
  quote: string;
  note?: string;
  highlighted?: boolean;
  createdAt: number;
}

export interface ScriptureProgress {
  scriptureId: string;
  active: boolean;
  completed: string[];
  lastReadAt?: number;
}
