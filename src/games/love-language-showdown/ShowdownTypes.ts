export type LoveLanguage = 'words' | 'time' | 'gifts' | 'service' | 'touch';

export type ShowdownPhase = 'PASS_A' | 'PICK_A' | 'PASS_B' | 'PICK_B' | 'COMPARE' | 'SUMMARY';

export interface ShowdownOption {
  id: string;
  language: LoveLanguage;
  text: string;
}

export interface ShowdownScenario {
  id: string;
  prompt: string;
  options: ShowdownOption[];
}

export interface ShowdownPick {
  scenarioId: string;
  partnerAOptionId: string;
  partnerBOptionId: string;
  matched: boolean;
}

export interface ShowdownConfig {
  partnerA: string;
  partnerB: string;
  totalRounds: number;
  rng?: () => number;
  scenarios?: ShowdownScenario[];
}

export interface ShowdownStoredConfig {
  partnerA: string;
  partnerB: string;
  totalRounds: number;
}

export interface ShowdownGameState {
  partnerA: string;
  partnerB: string;
  currentRound: number;
  totalRounds: number;
  phase: ShowdownPhase;
  scenario: ShowdownScenario | null;
  partnerAOptionId: string | null;
  partnerBOptionId: string | null;
  history: ShowdownPick[];
  deck: string[];
  catalog: ShowdownScenario[];
  config: ShowdownStoredConfig;
  rng: () => number;
}

export interface LanguageTally {
  language: LoveLanguage;
  count: number;
}

export interface ShowdownSummary {
  matches: number;
  rounds: number;
  partnerA: LanguageTally[];
  partnerB: LanguageTally[];
  topA: LoveLanguage[];
  topB: LoveLanguage[];
}

export interface ShowdownPublicOption {
  id: string;
  language: LoveLanguage;
  label: string;
  text: string;
}

export interface ShowdownPublicView {
  phase: ShowdownPhase;
  partnerA: string;
  partnerB: string;
  currentRound: number;
  totalRounds: number;
  prompt: string | null;
  options: ShowdownPublicOption[];
  activePartner: string | null;
  partnerAChoice: ShowdownPublicOption | null;
  partnerBChoice: ShowdownPublicOption | null;
  matched: boolean | null;
  summary: ShowdownSummary | null;
}
