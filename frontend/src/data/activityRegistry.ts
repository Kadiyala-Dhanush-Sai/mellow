import type { ActivityAvailability, SanctuarySectionId } from '../types/mellow';

export interface TrustedActivityEntry {
  activityId: string;
  destination: Exclude<SanctuarySectionId, 'home'>;
  availability: ActivityAvailability;
  availabilityLabel: string;
  guidanceSteps?: string[];
}

/**
 * Fixed frontend trusted activity registry mirroring backend/app/data/activity_registry.py.
 * Unknown activity IDs returned by an API or LLM are strictly rejected.
 */
export const TRUSTED_ACTIVITY_REGISTRY: Record<string, TrustedActivityEntry> = {
  breath_4_6_slow: {
    activityId: 'breath_4_6_slow',
    destination: 'calm',
    availability: 'guidance_only',
    availabilityLabel: 'Simple guidance',
    guidanceSteps: [
      'Sit comfortably or rest your hands in your lap.',
      'Breathe in softly for 4 counts — no forcing.',
      'Let the breath out slowly for 6 counts, with no breath-holding.',
      'Repeat once or twice if comfortable, or stop anytime.',
    ],
  },
  breath_comfortable_pace: {
    activityId: 'breath_comfortable_pace',
    destination: 'calm',
    availability: 'guidance_only',
    availabilityLabel: 'Simple guidance',
    guidanceSteps: [
      'Notice three natural breaths just as they are.',
      'Let your shoulders drop slightly on each exhale.',
    ],
  },
  ground_54321: {
    activityId: 'ground_54321',
    destination: 'calm',
    availability: 'guidance_only',
    availabilityLabel: 'Simple guidance',
    guidanceSteps: [
      '5 things you can gently see around you.',
      '4 textures you can feel (fabric, chair, hands).',
      '3 quiet or distant sounds you can notice.',
      '2 subtle scents, or skip this step.',
      '1 calm detail or neutral sensation right now.',
    ],
  },
  ground_anchor_objects: {
    activityId: 'ground_anchor_objects',
    destination: 'calm',
    availability: 'guidance_only',
    availabilityLabel: 'Simple guidance',
    guidanceSteps: [
      'Spot three soft colors or familiar textures in the room.',
      'Pause on the one that feels calmest to look at.',
    ],
  },
  music_calm_ambience: {
    activityId: 'music_calm_ambience',
    destination: 'music',
    availability: 'coming_phase_5',
    availabilityLabel: 'Coming in Phase 5',
  },
  game_bubble_pop: {
    activityId: 'game_bubble_pop',
    destination: 'games',
    availability: 'coming_phase_5',
    availabilityLabel: 'Coming in Phase 5',
  },
  game_color_match: {
    activityId: 'game_color_match',
    destination: 'games',
    availability: 'coming_phase_5',
    availabilityLabel: 'Coming in Phase 5',
  },
  journal_free_write: {
    activityId: 'journal_free_write',
    destination: 'journal',
    availability: 'coming_phase_6',
    availabilityLabel: 'Coming in Phase 6',
  },
  creative_sketch_prompt: {
    activityId: 'creative_sketch_prompt',
    destination: 'games',
    availability: 'guidance_only',
    availabilityLabel: 'Simple guidance',
    guidanceSteps: [
      'Draw three loose shapes or write three words describing your mood weather.',
      'No neatness or artistic goal required.',
    ],
  },
  study_focus_reset: {
    activityId: 'study_focus_reset',
    destination: 'companion',
    availability: 'guidance_only',
    availabilityLabel: 'Simple guidance',
    guidanceSteps: [
      'Pick one tiny piece of the task (about 10 minutes).',
      'Set everything else aside just for this slice.',
      'Take a short breather once the timer finishes.',
    ],
  },
  movement_shoulder_roll: {
    activityId: 'movement_shoulder_roll',
    destination: 'calm',
    availability: 'guidance_only',
    availabilityLabel: 'Simple guidance',
    guidanceSteps: [
      'Only if comfortable and pain-free: slowly lift and soften your shoulders once or twice.',
      'Skip completely if you have pain or physical limitations.',
    ],
  },
  support_trusted_person: {
    activityId: 'support_trusted_person',
    destination: 'companion',
    availability: 'guidance_only',
    availabilityLabel: 'Human support option',
    guidanceSteps: [
      'Mellow never contacts anyone automatically.',
      'If it feels okay, send a short check-in message to someone you trust.',
    ],
  },
};

export function resolveTrustedActivity(activityId: string): TrustedActivityEntry | null {
  return TRUSTED_ACTIVITY_REGISTRY[activityId] ?? null;
}
