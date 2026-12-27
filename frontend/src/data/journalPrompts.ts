export type PromptCategory =
  | 'general'
  | 'gratitude'
  | 'study_stress'
  | 'emotional_expression'
  | 'personal_growth'
  | 'relationships'
  | 'rest'
  | 'creative';

export type PromptLang = 'en' | 'te' | 'te-roman';

export interface JournalPromptItem {
  id: string;
  category: PromptCategory;
  categoryLabel: string;
  text: Record<PromptLang, string>;
}

/**
 * Curated, non-diagnostic prompt library across EN, Telugu script, and Roman Telugu.
 * Intentionally avoids pressuring users to disclose trauma or painful details.
 */
export const JOURNAL_PROMPTS: JournalPromptItem[] = [
  {
    id: 'general-pause',
    category: 'general',
    categoryLabel: 'General reflection',
    text: {
      en: 'What took up the most space in your thoughts today — light or heavy?',
      te: 'ఈరోజు మీ ఆలోచనల్లో ఎక్కువ సమయం తీసుకున్న విషయం ఏమిటి?',
      'te-roman': 'Ivala mee alochana lo ekkuva space teesukunna vishayam emiti?',
    },
  },
  {
    id: 'gratitude-small',
    category: 'gratitude',
    categoryLabel: 'Gratitude',
    text: {
      en: 'Name one tiny ordinary moment today that felt calm, warm, or manageable.',
      te: 'ఈరోజు మీకు కొంచెం ప్రశాంతంగా లేదా తేలికగా అనిపించిన ఒక్క చిన్న క్షణం ఏది?',
      'te-roman': 'Ivala meeku konchem calm ga leda light ga anipinchina oka chinna moment enti?',
    },
  },
  {
    id: 'study-one-step',
    category: 'study_stress',
    categoryLabel: 'Study stress',
    text: {
      en: 'Which one task feels biggest right now, and what is the tiniest first slice of it?',
      te: 'ఇప్పుడు పెద్దదిగా కనిపిస్తున్న పని ఏది? అందులో అతి చిన్న మొదటి అడుగు ఏమిటి?',
      'te-roman': 'Ippudu peddadi ga kanipisthunna work enti? Andulo chinnaga start chese first step emiti?',
    },
  },
  {
    id: 'emotion-weather',
    category: 'emotional_expression',
    categoryLabel: 'Emotional expression',
    text: {
      en: 'If today’s mood were weather, what would the sky look like right now?',
      te: 'ఈరోజు మీ మనసు వాతావరణం లాగా ఉంటే, ఆకాశం ఇప్పుడు ఎలా కనిపిస్తుంది?',
      'te-roman': 'Ivala mee mood weather laga unte, aakasham ela kanipisthundi?',
    },
  },
  {
    id: 'growth-kindness',
    category: 'personal_growth',
    categoryLabel: 'Personal growth',
    text: {
      en: 'What is one thing you handled gently recently, even if it felt imperfect?',
      te: 'పరిపూర్ణంగా లేకపోయినా ఇటీవల మీరు సహనంతో ఎదుర్కొన్న ఒక్క విషయం ఏమిటి?',
      'te-roman': 'Perfect ga lekapoyina, ee madhya meeru patient ga handle chesina oka vishayam enti?',
    },
  },
  {
    id: 'relationships-connection',
    category: 'relationships',
    categoryLabel: 'Relationships',
    text: {
      en: 'Who makes you feel a little more like yourself, and what do you appreciate about them?',
      te: 'ఎవరితో ఉన్నప్పుడు మీరు కొంచెం తేలికగా అనిపిస్తారు?',
      'te-roman': 'Evaritho unnappudu meeru konchem comfortable ga feel avutharu?',
    },
  },
  {
    id: 'rest-recharge',
    category: 'rest',
    categoryLabel: 'Rest & relaxation',
    text: {
      en: 'What kind of quiet rest sounds most welcoming for the rest of your day?',
      te: 'మిగిలిన రోజులో మీకు ఏ రకమైన విశ్రాంతి బాగుంటుందనిపిస్తోంది?',
      'te-roman': 'Migilina day lo meeku elanti quiet rest baguntundi anipisthundi?',
    },
  },
  {
    id: 'creative-three-words',
    category: 'creative',
    categoryLabel: 'Creative reflection',
    text: {
      en: 'Describe your evening using three colours, one sound, and one comforting texture.',
      te: 'మీ సాయంత్రాన్ని మూడు రంగులు, ఒక్క శబ్దం మరియు ఒక్క స్పర్శతో వర్ణించండి.',
      'te-roman': 'Mee evening ni 3 colors, oka sound, mariyu oka soft texture tho describe cheyandi.',
    },
  },
];
