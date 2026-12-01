export type Difficulty = 'easy' | 'medium' | 'hard';

export interface IngredientSubstitute {
  name: string;
  tip: string;
}

export interface RecipeIngredient {
  id: string;
  name: string;
  amountSpoken: string;
  amountMetric?: string;
  isEssential: boolean;
  substitutes: IngredientSubstitute[];
}

export interface RecipeStep {
  stepNumber: number;
  title: string;
  spokenGuide: string;
  visualCue?: string;
  timerSeconds?: number;
  timerLabel?: string;
  parallelTip?: string;
}

export interface RecipeSosTip {
  issueKey: string;
  issueLabel: string;
  recoveryGuide: string;
}

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  emoji: string;
  difficulty: Difficulty;
  totalMinutes: number;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  sosTips: RecipeSosTip[];
}

export interface ActiveTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
}

export type VoiceSessionState =
  | 'disconnected'
  | 'connecting'
  | 'idle'       // 절전 대기 (API 과금 0원)
  | 'listening'  // 사용자 음성 수신 중
  | 'speaking';  // 엄마 음성 안내 중
