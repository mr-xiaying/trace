import { COLS, ROWS, defaultGrid, idx } from '../engines/gridEngine';
import { MAX_ITEMS, MAX_W, MIN_W, defaultKnapsack } from '../engines/knapsackEngine';
import type { Coord, Preset, Workspace } from '../types';
import { clamp } from './format';

const WORKSPACE_KEY = 'trace.workspace.v1';
const PRESETS_KEY = 'trace.presets.v1';
export const PRESET_SLOTS = 3;

export function defaultWorkspace(): Workspace {
  return { tab: 'grid', grid: defaultGrid(), knapsack: defaultKnapsack() };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null;

function validCoord(v: unknown): Coord | null {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const [r, c] = v as unknown[];
  if (!Number.isInteger(r) || !Number.isInteger(c)) return null;
  const row = r as number;
  const col = c as number;
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
  return [row, col];
}

/**
 * Validate an untrusted snapshot (localStorage may be stale or hand-edited).
 * Returns null on any structural problem so callers fall back to defaults.
 */
export function sanitizeWorkspace(raw: unknown): Workspace | null {
  if (!isRecord(raw) || !isRecord(raw.grid) || !isRecord(raw.knapsack)) return null;
  const fallback = defaultWorkspace();

  const g = raw.grid;
  if (!Array.isArray(g.walls) || g.walls.length !== ROWS * COLS) return null;
  if (!g.walls.every((w) => typeof w === 'boolean')) return null;
  const start = validCoord(g.start);
  const end = validCoord(g.end);
  if (!start || !end) return null;
  if (start[0] === end[0] && start[1] === end[1]) return null;
  const walls = [...(g.walls as boolean[])];
  walls[idx(start[0], start[1])] = false;
  walls[idx(end[0], end[1])] = false;

  const k = raw.knapsack;
  if (!Array.isArray(k.items) || k.items.length < 1 || k.items.length > MAX_ITEMS) {
    return null;
  }
  const items = [];
  for (let n = 0; n < k.items.length; n++) {
    const item = k.items[n] as unknown;
    if (!isRecord(item)) return null;
    const w = Number(item.w);
    const v = Number(item.v);
    if (!Number.isFinite(w) || !Number.isFinite(v)) return null;
    items.push({
      id: Number.isInteger(item.id) ? (item.id as number) : n + 1,
      w: clamp(Math.round(w), 1, 20),
      v: clamp(Math.round(v), 0, 99),
    });
  }
  const capacity = Number.isFinite(Number(k.capacity))
    ? clamp(Math.round(Number(k.capacity)), MIN_W, MAX_W)
    : fallback.knapsack.capacity;

  return {
    tab: raw.tab === 'knapsack' ? 'knapsack' : 'grid',
    grid: {
      algorithm: g.algorithm === 'DFS' ? 'DFS' : 'BFS',
      walls,
      start,
      end,
    },
    knapsack: { capacity, items },
  };
}

function readJson(key: string): unknown {
  try {
    const text = window.localStorage.getItem(key);
    return text ? (JSON.parse(text) as unknown) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full / private mode: the app keeps working in memory.
  }
}

export function loadWorkspace(): Workspace {
  return sanitizeWorkspace(readJson(WORKSPACE_KEY)) ?? defaultWorkspace();
}

export function saveWorkspace(workspace: Workspace): void {
  writeJson(WORKSPACE_KEY, workspace);
}

export type PresetSlots = (Preset | null)[];

export function loadPresets(): PresetSlots {
  const raw = readJson(PRESETS_KEY);
  const slots: PresetSlots = new Array<Preset | null>(PRESET_SLOTS).fill(null);
  if (!Array.isArray(raw)) return slots;
  for (let i = 0; i < Math.min(PRESET_SLOTS, raw.length); i++) {
    const entry = raw[i] as unknown;
    if (!isRecord(entry)) continue;
    const workspace = sanitizeWorkspace(entry.workspace);
    if (workspace) {
      slots[i] = {
        savedAt: typeof entry.savedAt === 'string' ? entry.savedAt : '',
        workspace,
      };
    }
  }
  return slots;
}

export function savePresets(slots: PresetSlots): void {
  writeJson(PRESETS_KEY, slots);
}
