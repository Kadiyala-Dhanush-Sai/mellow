export type ThemeMode = 'light' | 'dark';

export type AnimationIntensity = 'full' | 'gentle' | 'reduced';

export type MoodId =
  | 'happy'
  | 'calm'
  | 'sad'
  | 'angry'
  | 'anxious'
  | 'lonely'
  | 'stressed'
  | 'confused'
  | 'emotionally_exhausted'
  | 'unsure';

export type MoodTone = 'sage' | 'lavender' | 'peach';

export interface MoodOption {
  id: MoodId;
  label: string;
  shortNote: string;
  tone: MoodTone;
  orbPalette: [string, string, string];
}

export type SanctuarySectionId =
  | 'home'
  | 'companion'
  | 'music'
  | 'calm'
  | 'games'
  | 'journal';

export interface SanctuaryFeature {
  id: SanctuarySectionId;
  title: string;
  shortLabel: string;
  description: string;
  phaseLabel: string;
  available: boolean;
  tone: MoodTone;
  plannedHighlights: string[];
}
