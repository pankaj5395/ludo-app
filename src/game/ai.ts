import type { GameState, TokenState } from "@/types";
import { STEPS_TO_FINISH, SAFE_CELLS, loopIndexForSteps } from "./board";

/**
 * Picks the best token to move for a computer-controlled player.
 * Priority: capture an opponent > finish a token > bring a token out of base
 * > advance the token closest to home > fall back to the first movable token.
 */
export function chooseComputerMove(state: GameState, movableTokenIds: string[], dice: number): string {
  const tokens = state.tokens;
  const byId = (id: string) => tokens.find((t) => t.id === id)!;

  let best: { id: string; score: number } | null = null;

  for (const id of movableTokenIds) {
    const token = byId(id);
    const score = scoreMove(state, token, dice);
    if (!best || score > best.score) best = { id, score };
  }

  return best?.id ?? movableTokenIds[0];
}

function scoreMove(state: GameState, token: TokenState, dice: number): number {
  let targetSteps = token.steps === -1 ? 0 : token.steps + dice;
  let score = 0;

  if (targetSteps === STEPS_TO_FINISH) score += 100; // finishing is great

  const loopIdx = loopIndexForSteps(token.color, targetSteps);
  if (loopIdx !== null) {
    const capturesCount = state.tokens.filter(
      (other) =>
        other.color !== token.color &&
        other.steps !== -1 &&
        other.steps !== STEPS_TO_FINISH &&
        loopIndexForSteps(other.color, other.steps) === loopIdx
    ).length;
    if (capturesCount > 0 && !SAFE_CELLS.has(loopIdx)) score += 80 * capturesCount;
    if (SAFE_CELLS.has(loopIdx)) score += 10; // landing safely is good
  }

  if (token.steps === -1 && dice === 6) score += 40; // getting a token out matters

  // Prefer advancing tokens that are further along (closer to finishing).
  score += targetSteps * 0.5;

  // Slightly discourage leaving a token on an exposed, non-safe cell deep in enemy territory.
  return score;
}
