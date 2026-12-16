import type { Coord, GridFrame, GridInput } from '../types';

export const ROWS = 15;
export const COLS = 20;

export const idx = (r: number, c: number): number => r * COLS + c;
export const rowOf = (i: number): number => Math.floor(i / COLS);
export const colOf = (i: number): number => i % COLS;

// Direction order is fixed so frame generation is fully deterministic.
const DIRS: readonly Coord[] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

export function defaultGrid(): GridInput {
  const walls = new Array<boolean>(ROWS * COLS).fill(false);
  const wall = (r: number, c: number) => {
    walls[idx(r, c)] = true;
  };
  for (let r = 1; r <= 10; r++) if (r !== 5) wall(r, 5);
  for (let r = 4; r <= 13; r++) if (r !== 9) wall(r, 10);
  for (let r = 1; r <= 10; r++) if (r !== 3) wall(r, 15);
  wall(12, 3); wall(12, 4); wall(12, 5); wall(2, 17); wall(3, 17);
  return { algorithm: 'BFS', walls, start: [7, 1], end: [7, 18] };
}

/** Reachability check used to guarantee a solvable random maze. */
export function isReachable(input: GridInput): boolean {
  const seen = new Array<boolean>(ROWS * COLS).fill(false);
  const queue: number[] = [idx(input.start[0], input.start[1])];
  seen[queue[0]] = true;
  const target = idx(input.end[0], input.end[1]);
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur === target) return true;
    const r = rowOf(cur);
    const c = colOf(cur);
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      const ni = idx(nr, nc);
      if (input.walls[ni] || seen[ni]) continue;
      seen[ni] = true;
      queue.push(ni);
    }
  }
  return false;
}

export function randomMaze(input: GridInput): GridInput {
  for (let attempt = 0; attempt < 200; attempt++) {
    const walls = new Array<boolean>(ROWS * COLS).fill(false);
    for (let i = 0; i < walls.length; i++) walls[i] = Math.random() < 0.26;
    walls[idx(input.start[0], input.start[1])] = false;
    walls[idx(input.end[0], input.end[1])] = false;
    const candidate: GridInput = { ...input, walls };
    if (isReachable(candidate)) return candidate;
  }
  // Practically unreachable; fall back to an open grid rather than loop.
  return { ...input, walls: new Array<boolean>(ROWS * COLS).fill(false) };
}

/**
 * Frame-snapshot engine: runs the whole search synchronously and returns an
 * immutable frame list. Playback / scrubbing only moves an index into it,
 * so stepping backwards is exact by construction.
 */
export function buildGridFrames(input: GridInput): GridFrame[] {
  const { algorithm, walls, start, end } = input;
  const startI = idx(start[0], start[1]);
  const endI = idx(end[0], end[1]);
  const dist = new Array<number>(ROWS * COLS).fill(-1);
  const parent = new Array<number>(ROWS * COLS).fill(-1);
  const visited: number[] = [];
  const visitedSet = new Set<number>();
  // BFS consumes from the front (head pointer), DFS pops from the back.
  const container: number[] = [startI];
  let head = 0;
  dist[startI] = 0;

  const frames: GridFrame[] = [];
  const snapshot = (
    active: number | null,
    line: number,
    status: GridFrame['status'],
    path: readonly number[] | null = null,
  ): GridFrame =>
    Object.freeze({
      visited: Object.freeze([...visited]),
      frontier: Object.freeze(container.slice(head)),
      active,
      container: Object.freeze(
        container.slice(head).map((i): Coord => [rowOf(i), colOf(i)]),
      ),
      dist: active === null ? 0 : Math.max(0, dist[active]),
      discovered: dist.filter((d) => d !== -1).length,
      line,
      path,
      status,
    });

  frames.push(snapshot(startI, 5, 'init'));

  let found = false;
  while (head < container.length) {
    const cur = algorithm === 'BFS' ? container[head++] : container.pop()!;
    if (visitedSet.has(cur)) continue;
    visitedSet.add(cur);
    visited.push(cur);
    frames.push(snapshot(cur, 7, 'running'));

    if (cur === endI) {
      found = true;
      frames.push(snapshot(cur, 8, 'running'));
      break;
    }

    const r = rowOf(cur);
    const c = colOf(cur);
    // DFS pushes in reverse so the first direction is explored first.
    const dirs = algorithm === 'DFS' ? [...DIRS].reverse() : DIRS;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      const ni = idx(nr, nc);
      if (walls[ni] || dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      parent[ni] = cur;
      container.push(ni);
      frames.push(snapshot(cur, 15, 'running'));
    }
  }

  if (found) {
    const path: number[] = [];
    for (let cur = endI; cur !== -1; cur = parent[cur]) path.push(cur);
    path.reverse();
    frames.push(snapshot(endI, 18, 'found', Object.freeze(path)));
  } else {
    frames.push(snapshot(null, 17, 'no-path'));
  }
  return frames;
}

export function pathSteps(frames: readonly GridFrame[]): number | null {
  const last = frames[frames.length - 1];
  return last?.path ? last.path.length - 1 : null;
}
