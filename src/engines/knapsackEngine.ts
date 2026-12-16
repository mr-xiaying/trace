import type { KnapsackFrame, KnapsackInput } from '../types';

export const MIN_W = 3;
export const MAX_W = 10;
export const MAX_ITEMS = 8;

let nextId = 100;
export const newItemId = (): number => nextId++;

export function defaultKnapsack(): KnapsackInput {
  return {
    capacity: 7,
    items: [
      { id: 1, w: 2, v: 3 },
      { id: 2, w: 3, v: 4 },
      { id: 3, w: 4, v: 5 },
      { id: 4, w: 5, v: 8 },
    ],
  };
}

const cloneDp = (dp: number[][]): readonly (readonly number[])[] =>
  Object.freeze(dp.map((row) => Object.freeze([...row])));

/** Derivation string for one cell, derived from a dp snapshot. */
export function cellFormula(
  input: KnapsackInput,
  dp: readonly (readonly number[])[],
  i: number,
  j: number,
): string {
  if (i <= 0) return `dp[0][${j}] = 0`;
  const item = input.items[i - 1];
  const skip = dp[i - 1][j];
  if (j < item.w) {
    return `dp[${i}][${j}] = dp[${i - 1}][${j}] = ${skip}  (w=${item.w} > j)`;
  }
  const take = dp[i - 1][j - item.w] + item.v;
  const result = Math.max(skip, take);
  return `dp[${i}][${j}] = max(dp[${i - 1}][${j}]=${skip}, dp[${i - 1}][${j - item.w}]+${item.v}=${take}) -> ${result}`;
}

/**
 * Frame-snapshot engine for 0-1 knapsack: one frame per dp cell, computed
 * synchronously up front. The timeline only moves an index into `frames`.
 */
export function buildKnapsackFrames(input: KnapsackInput): KnapsackFrame[] {
  const { capacity: W, items } = input;
  const n = items.length;
  const dp: number[][] = Array.from({ length: n + 1 }, (_, i) =>
    new Array<number>(W + 1).fill(i === 0 ? 0 : -1),
  );

  const frames: KnapsackFrame[] = [
    Object.freeze({
      dp: cloneDp(dp),
      i: 0,
      j: 0,
      decision: 'init' as const,
      formula: 'dp[0][j] = 0  (no items)',
      line: 3,
      selected: null,
    }),
  ];

  for (let i = 1; i <= n; i++) {
    const { w, v } = items[i - 1];
    for (let j = 0; j <= W; j++) {
      const skip = dp[i - 1][j];
      const take = j >= w ? dp[i - 1][j - w] + v : null;
      dp[i][j] = take === null ? skip : Math.max(skip, take);
      const decision = take !== null && take > skip ? 'take' : 'skip';
      frames.push(
        Object.freeze({
          dp: cloneDp(dp),
          i,
          j,
          decision: decision as 'take' | 'skip',
          formula: cellFormula(input, dp, i, j),
          line: decision === 'take' ? 8 : 6,
          selected: null,
        }),
      );
    }
  }

  // Backtrack the chosen items for the completion frame.
  const selected: number[] = [];
  let rest = W;
  for (let i = n; i >= 1; i--) {
    if (dp[i][rest] !== dp[i - 1][rest]) {
      selected.push(i);
      rest -= items[i - 1].w;
    }
  }
  selected.reverse();
  frames.push(
    Object.freeze({
      dp: cloneDp(dp),
      i: n,
      j: W,
      decision: 'done' as const,
      formula: `dp[${n}][${W}] = ${dp[n][W]}  selected: ${
        selected.length ? selected.map((s) => `#${s}`).join(' ') : '(none)'
      }`,
      line: 12,
      selected: Object.freeze(selected),
    }),
  );
  return frames;
}
