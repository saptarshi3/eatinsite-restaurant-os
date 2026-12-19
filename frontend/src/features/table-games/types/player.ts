export interface GamePlayer {
  id: string;
  name: string;
  initials: string;
  isHost: boolean;
  /** A locally simulated participant — never presented as a connected customer. */
  isDemo: boolean;
  ready: boolean;
  score: number;
  joinedAt: number;
}

export interface PlayerDraft {
  name: string;
  isDemo?: boolean;
}
