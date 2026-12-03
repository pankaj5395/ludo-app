import type { PlayerColor } from "@/theme/colors";
import type { GameState, PlayerState, TokenState, SeatStatus } from "@/types";
import {
  LOOP_LENGTH,
  SAFE_CELLS,
  STEPS_TO_FINISH,
  TURN_ORDER,
  loopIndexForSteps,
} from "./board";

export function createTokensForColor(color: PlayerColor): TokenState[] {
  return [0, 1, 2, 3].map((i) => ({ id: `${color}-${i}`, color, steps: -1 }));
}

export function createInitialGame(seats: { color: PlayerColor; name: string; uid: string | null; status: SeatStatus }[]): GameState {
  const players: PlayerState[] = seats.map((s) => ({
    color: s.color,
    name: s.name,
    uid: s.uid,
    status: s.status,
    isReady: true,
  }));
  const tokens = players.flatMap((p) => createTokensForColor(p.color));
  return {
    players,
    tokens,
    turnIndex: 0,
    diceValue: null,
    phase: "rolling",
    consecutiveSixes: 0,
    movableTokenIds: [],
    winners: [],
  };
}

export function rollDice(): number {
  return 1 + Math.floor(Math.random() * 6);
}

function tokensForPlayer(state: GameState, color: PlayerColor): TokenState[] {
  return state.tokens.filter((t) => t.color === color);
}

/** Which of the current player's tokens can legally move with the given dice value. */
export function getMovableTokens(state: GameState, dice: number): string[] {
  const player = state.players[state.turnIndex];
  const myTokens = tokensForPlayer(state, player.color);
  const movable: string[] = [];

  for (const token of myTokens) {
    if (token.steps === -1) {
      if (dice === 6) movable.push(token.id);
      continue;
    }
    if (token.steps === STEPS_TO_FINISH) continue; // already home
    const target = token.steps + dice;
    if (target > STEPS_TO_FINISH) continue; // overshoot not allowed
    movable.push(token.id);
  }
  return movable;
}

export interface MoveResult {
  state: GameState;
  captured: PlayerColor[];
  tokenReachedHome: boolean;
  extraTurn: boolean;
}

export function applyMove(state: GameState, tokenId: string, dice: number): MoveResult {
  const tokens = state.tokens.map((t) => ({ ...t }));
  const token = tokens.find((t) => t.id === tokenId)!;
  const captured: PlayerColor[] = [];

  if (token.steps === -1 && dice === 6) {
    token.steps = 0;
  } else {
    token.steps = token.steps + dice;
  }

  const tokenReachedHome = token.steps === STEPS_TO_FINISH;

  // Capture check: only while on the shared loop, not finished, not on a safe cell.
  if (!tokenReachedHome) {
    const loopIdx = loopIndexForSteps(token.color, token.steps);
    if (loopIdx !== null && !SAFE_CELLS.has(loopIdx)) {
      for (const other of tokens) {
        if (other.color === token.color) continue;
        if (other.steps === -1 || other.steps === STEPS_TO_FINISH) continue;
        const otherLoopIdx = loopIndexForSteps(other.color, other.steps);
        if (otherLoopIdx === loopIdx) {
          other.steps = -1;
          if (!captured.includes(other.color)) captured.push(other.color);
        }
      }
    }
  }

  const players = state.players;
  const winners = [...state.winners];
  const colorFinished = tokensForColorFinished(tokens, token.color);
  if (colorFinished && !winners.includes(token.color)) {
    winners.push(token.color);
  }

  const extraTurn = dice === 6 || captured.length > 0 || tokenReachedHome;

  let turnIndex = state.turnIndex;
  let consecutiveSixes = state.consecutiveSixes;
  let phase: GameState["phase"] = "rolling";

  if (dice === 6) {
    consecutiveSixes += 1;
  } else {
    consecutiveSixes = 0;
  }

  const allDone = winners.length >= players.length - 1 && players.length > 1;

  if (allDone) {
    phase = "finished";
  } else if (extraTurn && consecutiveSixes < 3) {
    // same player goes again
    phase = "rolling";
  } else {
    turnIndex = nextActiveTurnIndex(players, winners, turnIndex);
    consecutiveSixes = 0;
    phase = "rolling";
  }

  const nameFor = (c: PlayerColor) => players.find((p) => p.color === c)?.name ?? c;

  return {
    state: {
      ...state,
      tokens,
      turnIndex,
      diceValue: null,
      phase,
      consecutiveSixes,
      movableTokenIds: [],
      winners,
      // Empty string rather than undefined: Firestore rejects undefined fields.
      lastAction: tokenReachedHome
        ? `${nameFor(token.color)} brought a token home!`
        : captured.length
        ? `${nameFor(token.color)} captured ${captured.map(nameFor).join(", ")}!`
        : dice === 6 && consecutiveSixes < 3 && phase === "rolling" && turnIndex === state.turnIndex
        ? `${nameFor(token.color)} rolled a 6, roll again`
        : "",
      updatedAt: Date.now(),
    },
    captured,
    tokenReachedHome,
    extraTurn: extraTurn && consecutiveSixes < 3,
  };
}

function tokensForColorFinished(tokens: TokenState[], color: PlayerColor): boolean {
  return tokens.filter((t) => t.color === color).every((t) => t.steps === STEPS_TO_FINISH);
}

function nextActiveTurnIndex(players: PlayerState[], winners: PlayerColor[], current: number): number {
  const n = players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (current + i) % n;
    if (!winners.includes(players[idx].color)) return idx;
  }
  return current;
}

/** Called when a player rolls but has no movable tokens: just advances the turn. */
export function skipTurn(state: GameState): GameState {
  const turnIndex = nextActiveTurnIndex(state.players, state.winners, state.turnIndex);
  return {
    ...state,
    turnIndex,
    diceValue: null,
    phase: "rolling",
    consecutiveSixes: 0,
    movableTokenIds: [],
    updatedAt: Date.now(),
  };
}

export function sortedTurnOrderColors(count: number): PlayerColor[] {
  // Two-player games use opposite corners (classic Ludo setup) instead of neighbours.
  if (count === 2) return ["red", "yellow"];
  return TURN_ORDER.slice(0, count);
}
