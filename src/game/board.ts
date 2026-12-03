import type { PlayerColor } from "@/theme/colors";

// Shared outer loop has 52 cells (0..51). Each color enters the loop at its
// own start index, travels 51 squares around the loop (steps 0..50), then turns
// into its own 5-square home column (steps 51..55). The 6th step past the loop
// lands in the center home triangle: finished at step 56, which needs an exact roll.
export const LOOP_LENGTH = 52;
export const HOME_COLUMN_LENGTH = 5;
export const STEPS_TO_FINISH = LOOP_LENGTH - 1 + HOME_COLUMN_LENGTH; // 56

export const START_INDEX: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const TURN_ORDER: PlayerColor[] = ["red", "green", "yellow", "blue"];

// Star / safe cells on the shared loop: each color's entry cell plus one
// extra cell 8 steps ahead of it (classic Ludo board layout).
export const SAFE_CELLS: Set<number> = new Set(
  TURN_ORDER.flatMap((color) => [START_INDEX[color], (START_INDEX[color] + 8) % LOOP_LENGTH])
);

/** Absolute cell index (0..51) on the shared loop for a token's step count, or null if in home column/base/finished. */
export function loopIndexForSteps(color: PlayerColor, steps: number): number | null {
  if (steps < 0 || steps > LOOP_LENGTH - 2) return null;
  return (START_INDEX[color] + steps) % LOOP_LENGTH;
}

export function isInHomeColumn(steps: number): boolean {
  return steps >= LOOP_LENGTH - 1 && steps < STEPS_TO_FINISH;
}

export function isFinished(steps: number): boolean {
  return steps >= STEPS_TO_FINISH;
}

export function homeColumnIndex(steps: number): number {
  return steps - (LOOP_LENGTH - 1); // 0..4
}

/** 15x15 grid layout helpers for rendering the classic cross-shaped board. */
export const GRID_SIZE = 15;

export interface GridCell {
  row: number;
  col: number;
}

// Maps each of the 52 shared-loop indices to a (row, col) on the 15x15 grid.
// Index 0 is Red's entry square (row 6, col 1), proceeding clockwise.
// Each arm contributes 6 + 6 squares plus the middle square at its tip.
export function buildLoopGridCells(): GridCell[] {
  const cells: GridCell[] = [];
  for (let col = 1; col <= 5; col++) cells.push({ row: 6, col }); // left arm, top row
  for (let row = 5; row >= 0; row--) cells.push({ row, col: 6 }); // top arm, left column
  cells.push({ row: 0, col: 7 });
  for (let row = 0; row <= 5; row++) cells.push({ row, col: 8 }); // top arm, right column
  for (let col = 9; col <= 14; col++) cells.push({ row: 6, col }); // right arm, top row
  cells.push({ row: 7, col: 14 });
  for (let col = 14; col >= 9; col--) cells.push({ row: 8, col }); // right arm, bottom row
  for (let row = 9; row <= 14; row++) cells.push({ row, col: 8 }); // bottom arm, right column
  cells.push({ row: 14, col: 7 });
  for (let row = 14; row >= 9; row--) cells.push({ row, col: 6 }); // bottom arm, left column
  for (let col = 5; col >= 0; col--) cells.push({ row: 8, col }); // left arm, bottom row
  cells.push({ row: 7, col: 0 });
  cells.push({ row: 6, col: 0 });
  return cells; // length 52
}

export function buildHomeColumnCells(color: PlayerColor): GridCell[] {
  switch (color) {
    case "red":
      return [1, 2, 3, 4, 5].map((col) => ({ row: 7, col }));
    case "green":
      return [1, 2, 3, 4, 5].map((row) => ({ row, col: 7 }));
    case "yellow":
      return [13, 12, 11, 10, 9].map((col) => ({ row: 7, col }));
    case "blue":
      return [13, 12, 11, 10, 9].map((row) => ({ row, col: 7 }));
  }
}

export function baseGridOrigin(color: PlayerColor): GridCell {
  switch (color) {
    case "red":
      return { row: 1, col: 1 };
    case "green":
      return { row: 1, col: 9 };
    case "yellow":
      return { row: 9, col: 9 };
    case "blue":
      return { row: 9, col: 1 };
  }
}
