import { SYMBOLS } from "./data";
import type { Grid, Line, SymbolId } from "./types";

export const LINES: Line[] = [
  { index: 0, cells: [[0, 0], [0, 1], [0, 2]] },
  { index: 1, cells: [[1, 0], [1, 1], [1, 2]] },
  { index: 2, cells: [[2, 0], [2, 1], [2, 2]] },
  { index: 3, cells: [[0, 0], [1, 0], [2, 0]] },
  { index: 4, cells: [[0, 1], [1, 1], [2, 1]] },
  { index: 5, cells: [[0, 2], [1, 2], [2, 2]] },
  { index: 6, cells: [[0, 0], [1, 1], [2, 2]] },
  { index: 7, cells: [[0, 2], [1, 1], [2, 0]] },
];

export interface ReelMods {
  banned: SymbolId[];
  jokerBoost: boolean;
}

export function symbolWeights(mods: ReelMods): { sym: SymbolId; w: number }[] {
  return SYMBOLS.filter((s) => !mods.banned.includes(s)).map((sym) => ({
    sym,
    w: sym === "joker" ? (mods.jokerBoost ? 8 : 4) : 14,
  }));
}

export function pickSymbol(weights: { sym: SymbolId; w: number }[], rng: () => number = Math.random): SymbolId {
  const total = weights.reduce((a, b) => a + b.w, 0);
  let r = rng() * total;
  for (const w of weights) {
    r -= w.w;
    if (r <= 0) return w.sym;
  }
  return weights[weights.length - 1].sym;
}

export interface LineHit {
  line: Line;
  symbol: SymbolId; // resolved symbol (jester for triple joker)
}

export function lineSymbol(grid: Grid, line: Line): SymbolId | null {
  const syms = line.cells.map(([r, c]) => grid[r][c]);
  const nonJoker = syms.filter((s) => s !== "joker");
  if (nonJoker.length === 0) return "joker";
  const first = nonJoker[0];
  return nonJoker.every((s) => s === first) ? first : null;
}

export function findLines(grid: Grid): LineHit[] {
  const hits: LineHit[] = [];
  for (const line of LINES) {
    const s = lineSymbol(grid, line);
    if (s) hits.push({ line, symbol: s });
  }
  return hits;
}

export function jackpotSymbol(grid: Grid): SymbolId | null {
  const all = grid.flat();
  const nonJoker = all.filter((s) => s !== "joker");
  if (nonJoker.length === 0) return "joker";
  const first = nonJoker[0];
  return nonJoker.every((s) => s === first) ? first : null;
}

export interface RollResult {
  grid: Grid;
  hidden: SymbolId[]; // symbol hidden above each column (comes in on nudge)
}

/**
 * Rolls a 3x3 grid. Pure randomness is harsh, so the machine biases slightly toward
 * drama: forced hits (pity), and "near misses" that a nudge can complete.
 */
export function rollGrid(mods: ReelMods, opts: { forceHit?: boolean; luck?: number } = {}, rng: () => number = Math.random): RollResult {
  const weights = symbolWeights(mods);
  const grid: Grid = [0, 1, 2].map(() => [0, 1, 2].map(() => pickSymbol(weights, rng)));
  const hidden: SymbolId[] = [0, 1, 2].map(() => pickSymbol(weights, rng));
  const luck = opts.luck ?? 0;

  const hasLine = findLines(grid).length > 0;
  if (!hasLine) {
    const roll = rng();
    const line = LINES[Math.floor(rng() * LINES.length)];
    const sym = pickSymbol(weights.filter((w) => w.sym !== "joker"), rng);
    if (opts.forceHit || roll < 0.22 + luck) {
      for (const [r, c] of line.cells) grid[r][c] = sym;
    } else if (roll < 0.62 + luck) {
      // nudgeable near-miss: two cells match, the needed symbol sits one step above the third cell
      const cells = [...line.cells];
      const missIdx = Math.floor(rng() * 3);
      cells.forEach(([r, c], i) => {
        if (i !== missIdx) grid[r][c] = sym;
      });
      const [mr, mc] = cells[missIdx];
      if (grid[mr][mc] === sym) grid[mr][mc] = pickSymbol(weights.filter((w) => w.sym !== sym && w.sym !== "joker"), rng);
      if (mr === 0) hidden[mc] = sym;
      else grid[mr - 1][mc] = sym;
      // make sure we did not accidentally complete the line
      if (lineSymbol(grid, line)) grid[mr][mc] = pickSymbol(weights.filter((w) => w.sym !== sym && w.sym !== "joker"), rng);
    }
  }
  return { grid, hidden };
}

/** Apply a nudge to a column: reel drops one step, the hidden symbol enters at the top. */
export function nudgeGrid(grid: Grid, hidden: SymbolId[], col: number, mods: ReelMods, rng: () => number = Math.random): RollResult {
  const g: Grid = grid.map((r) => [...r]);
  g[2][col] = g[1][col];
  g[1][col] = g[0][col];
  g[0][col] = hidden[col];
  const h = [...hidden];
  h[col] = pickSymbol(symbolWeights(mods), rng);
  return { grid: g, hidden: h };
}

export function randomGrid(mods: ReelMods): Grid {
  const w = symbolWeights(mods);
  return [0, 1, 2].map(() => [0, 1, 2].map(() => pickSymbol(w)));
}
