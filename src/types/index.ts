import type { PlayerColor } from "@/theme/colors";

export type { PlayerColor };

export type SeatStatus = "empty" | "human" | "computer";

export interface TokenState {
  id: string; // e.g. "red-0"
  color: PlayerColor;
  steps: number; // -1 = in base, 0..55 on track/home column, 56 = finished
}

export interface PlayerState {
  color: PlayerColor;
  name: string;
  uid: string | null; // null for computer / empty seat
  status: SeatStatus;
  isReady: boolean;
}

export type GamePhase = "waiting" | "rolling" | "moving" | "finished";

export interface GameState {
  players: PlayerState[]; // length 2-4, seat order = turn order
  tokens: TokenState[];
  turnIndex: number; // index into players
  diceValue: number | null;
  phase: GamePhase;
  consecutiveSixes: number;
  movableTokenIds: string[];
  winners: PlayerColor[];
  lastAction?: string;
  /** Most recent roll, kept after the turn moves on so the UI can show and animate it. */
  lastRoll?: { value: number; color: PlayerColor; at: number };
  /** Most recent emote reaction per player (rate-limited — see game/emotes.ts). */
  emotes?: Partial<Record<PlayerColor, { emoji: string; at: number }>>;
  updatedAt?: number;
}

export interface RoomDoc {
  code: string;
  hostUid: string;
  mode: "multiplayer" | "computer";
  maxPlayers: number;
  createdAt: number;
  game: GameState;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  createdAt: number;
  wins: number;
  gamesPlayed: number;
  isGuest?: boolean;
  /** Expo push token for this device, used to send match/invite notifications. */
  pushToken?: string;
  pushTokenPlatform?: string;
}
