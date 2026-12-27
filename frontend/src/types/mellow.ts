export type ThemeMode = 'light' | 'dark';

export type AnimationIntensity = 'full' | 'gentle' | 'reduced';

export type AppView = 'home' | 'companion' | 'music' | 'calm' | 'games' | 'journal' | 'privacy';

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

// Phase 3 API & Companion types (no numeric emotion scores)
export type SessionMode = 'demo' | 'live';
export type LanguagePreference = 'auto' | 'en' | 'te' | 'te-roman' | 'mixed';
export type SupportIntent = 'listen' | 'advice' | 'distraction' | 'unsure';
export type EmotionCertainty = 'uncertain' | 'possible' | 'user_confirmed';
export type EmotionalIntensity = 'unknown' | 'light' | 'moderate' | 'strong';
export type ConversationStrategy =
  | 'listen'
  | 'clarify'
  | 'gentle_advice'
  | 'distraction'
  | 'human_support'
  | 'safety_support';
export type SafetyRoute =
  | 'standard'
  | 'supportive_caution'
  | 'safety_escalation'
  | 'injection_refusal'
  | 'output_replaced';

export interface EmotionHypothesis {
  label: string;
  certainty: EmotionCertainty;
}

export interface SupportResource {
  name: string;
  contact: string;
  availability: string;
  region: string;
  description: string;
  source_type: 'government_official' | 'verified_directory';
}

export interface SafetyStatus {
  risk_level: 'none' | 'low' | 'moderate' | 'high' | 'critical';
  action: 'allow' | 'supportive_caution' | 'escalate_support' | 'safe_fallback';
  source: 'deterministic' | 'contextual' | 'output_validator' | 'combined' | 'fail_closed';
  prompt_injection_detected: boolean;
  output_replaced: boolean;
  support_resources: SupportResource[];
}

export interface CreateSessionResponse {
  session_id: string;
  session_token: string;
  mode: SessionMode;
  is_demo: boolean;
  language: LanguagePreference;
  region: string;
  initial_emotions: EmotionHypothesis[];
  expires_at: string;
  notice: string;
}

export type ActivityAvailability =
  | 'available'
  | 'guidance_only'
  | 'coming_phase_5'
  | 'coming_phase_6';

export type ActivityFeedbackValue =
  | 'helped_little'
  | 'helped_lot'
  | 'didnt_help'
  | 'prefer_not_to_answer';

export interface ActivityRecommendation {
  activity_id: string;
  title: string;
  description: string;
  duration_minutes: number | null;
  reason: string;
  parameters: Record<string, string | number | boolean>;
  availability: ActivityAvailability;
  destination: 'companion' | 'music' | 'calm' | 'games' | 'journal';
  required_consent: boolean;
  is_demo: boolean;
}

export interface ChatResponse {
  session_id: string;
  message: string;
  reply: string;
  mode: SessionMode;
  is_demo: boolean;
  model_used: string | null;
  language: LanguagePreference;
  possible_emotions: EmotionHypothesis[];
  emotional_intensity: EmotionalIntensity;
  possible_trigger: string | null;
  needs_confirmation: boolean;
  conversation_strategy: ConversationStrategy;
  suggested_actions: ActivityRecommendation[];
  tool_route?: 'none' | 'activity_recommendation' | 'trusted_human_support';
  tools_used?: string[];
  safety_route: SafetyRoute;
  safety: SafetyStatus;
  history_length: number;
  disclaimer: string;
  created_at: string;
}

export interface EmotionConfirmationResponse {
  session_id: string;
  active_emotions: EmotionHypothesis[];
  possible_trigger: string | null;
  support_intent: SupportIntent | null;
  message: string;
}

export interface HealthResponse {
  status: 'ok';
  phase: string;
  service: string;
  ai_enabled: boolean;
  default_mode: SessionMode;
  configured_model: string;
  message: string;
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  isDemo?: boolean;
  modelUsed?: string | null;
  possibleEmotions?: EmotionHypothesis[];
  emotionalIntensity?: EmotionalIntensity;
  possibleTrigger?: string | null;
  needsConfirmation?: boolean;
  conversationStrategy?: ConversationStrategy;
  suggestedActions?: ActivityRecommendation[];
  safetyRoute?: SafetyRoute;
  supportResources?: SupportResource[];
  disclaimer?: string;
}
