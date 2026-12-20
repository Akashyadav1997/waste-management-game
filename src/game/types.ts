export type WasteCategory = 'wet' | 'dry' | 'sanitary' | 'hazardous';

export type PreparationRequirement = 'rinseClean' | 'wrapSafely';

export type ModelKind =
  | 'banana'
  | 'peels'
  | 'eggshells'
  | 'paper'
  | 'cardboard'
  | 'bottle'
  | 'tube'
  | 'sachet'
  | 'bag'
  | 'wrapper'
  | 'containedSanitary'
  | 'battery'
  | 'actionCard'
  | 'water'
  | 'buds'
  | 'bandage'
  | 'bread'
  | 'breadRoll'
  | 'brokenGlass'
  | 'broom'
  | 'bulb'
  | 'can'
  | 'canTab'
  | 'cereal'
  | 'cfl'
  | 'chemical'
  | 'coffee'
  | 'coffeeFilter'
  | 'container'
  | 'dairy'
  | 'diaper'
  | 'dryFlowers'
  | 'dryLeaves'
  | 'eraser'
  | 'fabric'
  | 'fibreCup'
  | 'fibreGlass'
  | 'fish'
  | 'flowers'
  | 'foam'
  | 'foil'
  | 'fruit'
  | 'glassBottle'
  | 'leafPlate'
  | 'leaves'
  | 'leftovers'
  | 'meat'
  | 'medicine'
  | 'milkPouch'
  | 'newspaper'
  | 'notebook'
  | 'nuts'
  | 'paint'
  | 'pasta'
  | 'pen'
  | 'phone'
  | 'plasticCup'
  | 'plasticGlass'
  | 'plasticPlate'
  | 'plasticStraw'
  | 'razor'
  | 'sandal'
  | 'shavings'
  | 'shirt'
  | 'sodaCan'
  | 'spoiledFruit'
  | 'spray'
  | 'staples'
  | 'strawBundle'
  | 'teaBag'
  | 'thermometer'
  | 'tissue'
  | 'tubeLight'
  | 'usedTissue'
  | 'vegetables'
  | 'woodStick';

export type WasteItem = {
  id: string;
  displayName: string;
  /** Nominative name and oblique form used before को (including plural endings). */
  spokenHindi: { name: string; object: string };
  category: WasteCategory;
  model: ModelKind;
  explanation: string;
  hint: string;
  handling: string;
  preparation?: PreparationRequirement;
  chapters: string[];
};

export type BinDefinition = {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  textColor: string;
  symbol: string;
  acceptedCategories: WasteCategory[];
  colorName: string;
  spokenColorHi: string;
  examples: string[];
  note: string;
};

export type Destination = BinDefinition & { kind: 'bin' };

export type ChapterScene = 'kitchen' | 'bathroom' | 'street' | 'school' | 'flood' | 'community';

export type Chapter = {
  id: string;
  order: number;
  title: string;
  scene: ChapterScene;
  intro: string[];
  objective: string;
  teacherLine?: string;
  itemIds: string[];
  itemsPerRound?: number;
  destinationIds: string[];
  completion: string;
  unlockAfter?: string;
};

export type Feedback = {
  itemId: string;
  destinationId: string;
  correct: boolean;
  title: string;
  message: string;
};

export type RunIdentity = {
  programmeIntroSeen?: boolean;
  id: string;
  registrationId?: string;
  pendingRegistrationId?: string;
  achievementSaved?: boolean;
  invitationDismissed?: boolean;
};

export type SavedProgress = {
  profile?: import('../data/shop/catalogue').LearningProfile;
  run?: RunIdentity;
  version: 1;
  completedChapters: string[];
  unlockedChapters: string[];
  lastChapterId?: string;
  settings: GameSettings;
};

export type GameSettings = {
  hindiVoice?: { voiceURI: string; language: string };
  language: 'en' | 'hi';
  browserSpeechFallback: boolean;
  effects: boolean;
  narration: boolean;
  ambience: boolean;
  reducedMotion: boolean;
  lowQuality: boolean;
  effectsVolume: number;
  narrationVolume: number;
  ambienceVolume: number;
};

export type GameStatus = 'intro' | 'playing' | 'feedback' | 'chapterComplete' | 'transition';
