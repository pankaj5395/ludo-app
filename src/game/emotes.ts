import type { GameState, PlayerColor } from "@/types";

export const EMOTES = ["😂", "😮", "😡", "👍", "🔥", "🌸"] as const;
export type Emote = (typeof EMOTES)[number];

export const EMOTE_COOLDOWN_MS = 60_000;

/** Milliseconds until `color` is allowed to send another emote (0 = can send now). */
export function emoteCooldownRemaining(state: GameState, color: PlayerColor, now = Date.now()): number {
  const last = state.emotes?.[color]?.at;
  if (!last) return 0;
  return Math.max(0, EMOTE_COOLDOWN_MS - (now - last));
}

/** Returns the updated state, or null if `color` is still on cooldown. */
export function applyEmote(state: GameState, color: PlayerColor, emoji: string): GameState | null {
  if (emoteCooldownRemaining(state, color) > 0) return null;
  return {
    ...state,
    emotes: { ...state.emotes, [color]: { emoji, at: Date.now() } },
    updatedAt: Date.now(),
  };
}
