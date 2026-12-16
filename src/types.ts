export type TabId = 'grid' | 'knapsack';
export type GridAlgorithm = 'BFS' | 'DFS';
export type MouseMode = 'wall' | 'start' | 'end';
export type Coord = readonly [number, number];

export interface GridInput {
  algorithm: GridAlgorithm;
  /** Flat row-major wall flags, length ROWS * COLS. */
  walls: boolean[];
  start: Coord;
  end: Coord;
}

export interface GridFrame {
  /** Processed (dequeued / popped) cell indices. */
  visited: readonly number[];
  /** Discovered cells still waiting in the queue / stack. */
  frontier: readonly number[];
  active: number | null;
  /** Queue (BFS) or stack (DFS) contents, front / bottom first. */
  container: readonly Coord[];
  dist: number;
  discovered: number;
  /** Zero-based index into the C++ template lines. */
  line: number;
  path: readonly number[] | null;
  status: 'init' | 'running' | 'found' | 'no-path';
}

export interface KnapsackItem {
  id: number;
  w: number;
  v: number;
}

export interface KnapsackInput {
  capacity: number;
  items: KnapsackItem[];
}

export type Decision = 'init' | 'take' | 'skip' | 'done';

export interface KnapsackFrame {
  /** dp snapshot; -1 means "not computed yet in this frame". */
  dp: readonly (readonly number[])[];
  i: number;
  j: number;
  decision: Decision;
  formula: string;
  line: number;
  /** 1-based item numbers chosen by backtracking (final frame only). */
  selected: readonly number[] | null;
}

export interface Workspace {
  tab: TabId;
  grid: GridInput;
  knapsack: KnapsackInput;
}

export interface Preset {
  savedAt: string;
  workspace: Workspace;
}

export interface Playback {
  index: number;
  playing: boolean;
  speed: number;
}
