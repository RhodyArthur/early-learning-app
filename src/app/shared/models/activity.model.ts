/** The three top-level learning subjects the app teaches. */
export type SubjectId = 'letters' | 'numbers' | 'feelings';

/** The kinds of interactive activities an Activity Player can render. */
export type ActivityType =
  | 'tap-letter'
  | 'letter-recognition'
  | 'rhyme-pick'
  | 'tap-number'
  | 'count-objects'
  | 'which-is-more'
  | 'emotion-pick'
  | 'empathy-scenario';

/**
 * A single activity presented to the child. Common fields are typed explicitly;
 * activity-type-specific fields (e.g. targetSoundSpeak, targetLetter) are accessed
 * via the index signature. Audio is spoken via the Web Speech API — the model
 * carries speak strings only, never audio file paths.
 */
export interface Activity {
  id: string;
  type: ActivityType;
  promptSpeak: string;
  correctAnswer: string;
  choices: string[];
  feedback: {
    correctSpeak: string;
    incorrectSpeak: string;
  };
  [key: string]: unknown; // type-specific fields
}

/** The full contents of one skill's JSON file, keyed by difficulty level. */
export interface SkillContent {
  skillId: string;
  subjectId: SubjectId;
  skillLabel: string;
  difficulties: Record<string, Activity[]>;
}
