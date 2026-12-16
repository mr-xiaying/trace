import { useEffect, useMemo, useState } from 'react';
import {
  BrickWall,
  Dices,
  Download,
  Eraser,
  Flag,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import GridCanvas from './components/GridCanvas';
import Inspector, { VarRow } from './components/Inspector';
import KnapsackCanvas from './components/KnapsackCanvas';
import PresetMenu from './components/PresetMenu';
import Timeline from './components/Timeline';
import { gridCode, KNAPSACK_CODE } from './engines/codeTemplates';
import {
  buildGridFrames,
  colOf,
  defaultGrid,
  randomMaze,
  rowOf,
} from './engines/gridEngine';
import {
  MAX_W,
  MIN_W,
  buildKnapsackFrames,
  defaultKnapsack,
  newItemId,
} from './engines/knapsackEngine';
import type {
  GridInput,
  KnapsackInput,
  MouseMode,
  Playback,
  TabId,
  Workspace,
} from './types';
import {
  downloadMarkdown,
  exportFilename,
  gridMarkdown,
  knapsackMarkdown,
} from './utils/exportMarkdown';
import { clamp, pad3 } from './utils/format';
import {
  loadPresets,
  loadWorkspace,
  savePresets,
  saveWorkspace,
  type PresetSlots,
} from './utils/storage';

const MAX_UI_ITEMS = 6;
const freshPlayback = (speed = 1): Playback => ({ index: 0, playing: false, speed });

const toolBtn = (active: boolean) =>
  `flex h-7 shrink-0 items-center gap-1.5 rounded-[2px] border px-2.5 text-[12px] ${
    active
      ? 'border-[#18181B] bg-[#18181B] text-white'
      : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
  }`;

export default function App() {
  const [workspace, setWorkspace] = useState<Workspace>(loadWorkspace);
  const [presets, setPresets] = useState<PresetSlots>(loadPresets);
  const [mode, setMode] = useState<MouseMode>('wall');
  const [gridPlayback, setGridPlayback] = useState<Playback>(freshPlayback);
  const [dpPlayback, setDpPlayback] = useState<Playback>(freshPlayback);

  const { tab, grid, knapsack } = workspace;

  // Frame-snapshot engines: recomputed synchronously whenever inputs change.
  const gridFrames = useMemo(() => buildGridFrames(grid), [grid]);
  const dpFrames = useMemo(() => buildKnapsackFrames(knapsack), [knapsack]);

  const playback = tab === 'grid' ? gridPlayback : dpPlayback;
  const setPlayback = tab === 'grid' ? setGridPlayback : setDpPlayback;
  const total = tab === 'grid' ? gridFrames.length : dpFrames.length;
  const frameIndex = clamp(playback.index, 0, total - 1);
  const gridFrame = gridFrames[clamp(gridPlayback.index, 0, gridFrames.length - 1)];
  const dpFrame = dpFrames[clamp(dpPlayback.index, 0, dpFrames.length - 1)];

  // Local-first persistence: every change is written through immediately.
  useEffect(() => {
    saveWorkspace(workspace);
  }, [workspace]);

  // Playback only advances the frame index; it never recomputes anything.
  useEffect(() => {
    if (!playback.playing) return;
    const timer = window.setInterval(() => {
      setPlayback((p) => {
        if (p.index >= total - 1) return { ...p, playing: false };
        return { ...p, index: p.index + 1 };
      });
    }, 160 / playback.speed);
    return () => window.clearInterval(timer);
    // setPlayback identity follows `tab`, which is already a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback.playing, playback.speed, tab, total]);

  const updateGrid = (next: GridInput) => {
    setWorkspace((w) => ({ ...w, grid: next }));
    setGridPlayback((p) => freshPlayback(p.speed));
  };
  const updateKnapsack = (next: KnapsackInput) => {
    setWorkspace((w) => ({ ...w, knapsack: next }));
    setDpPlayback((p) => freshPlayback(p.speed));
  };
  const switchTab = (next: TabId) => setWorkspace((w) => ({ ...w, tab: next }));

  const togglePlay = () =>
    setPlayback((p) =>
      p.playing
        ? { ...p, playing: false }
        : { ...p, playing: true, index: p.index >= total - 1 ? 0 : p.index },
    );
  const step = (delta: number) =>
    setPlayback((p) => ({
      ...p,
      playing: false,
      index: clamp(p.index + delta, 0, total - 1),
    }));
  const seek = (index: number) =>
    setPlayback((p) => ({ ...p, playing: false, index: clamp(index, 0, total - 1) }));
  const resetPlayback = () => setPlayback((p) => freshPlayback(p.speed));

  // Global shortcuts: Space / arrows / R / Home / End.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case ' ':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          step(-1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          step(1);
          break;
        case 'r':
        case 'R':
          resetPlayback();
          break;
        case 'Home':
          e.preventDefault();
          seek(0);
          break;
        case 'End':
          e.preventDefault();
          seek(total - 1);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const resetCanvas = () => {
    if (tab === 'grid') updateGrid(defaultGrid());
    else updateKnapsack(defaultKnapsack());
  };

  const exportCard = () => {
    if (tab === 'grid') {
      downloadMarkdown(
        exportFilename(grid.algorithm),
        gridMarkdown(grid, gridFrames),
      );
    } else {
      downloadMarkdown(
        exportFilename('Knapsack'),
        knapsackMarkdown(knapsack, dpFrames),
      );
    }
  };

  const savePreset = (slot: number) => {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${pad3(now.getMonth() + 1).slice(1)}-${pad3(
      now.getDate(),
    ).slice(1)} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;
    const next = [...presets];
    next[slot] = { savedAt: stamp, workspace: structuredClone(workspace) };
    setPresets(next);
    savePresets(next);
  };
  const loadPreset = (slot: number) => {
    const preset = presets[slot];
    if (!preset) return;
    setWorkspace(structuredClone(preset.workspace));
    setGridPlayback((p) => freshPlayback(p.speed));
    setDpPlayback((p) => freshPlayback(p.speed));
    setMode('wall');
  };
  const clearPreset = (slot: number) => {
    const next = [...presets];
    next[slot] = null;
    setPresets(next);
    savePresets(next);
  };

  const presetMenu = (
    <PresetMenu
      presets={presets}
      onSave={savePreset}
      onLoad={loadPreset}
      onClear={clearPreset}
    />
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#FAFAFA] text-[#18181B]">
      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-stretch border-b border-[#E4E4E7] bg-white px-4">
        <div className="flex items-center gap-2.5">
          <span className="mono text-[15px] font-semibold tracking-[0.35em]">TRACE</span>
          <span className="mono rounded-[2px] border border-[#E4E4E7] px-1.5 py-0.5 text-[10px] text-[#71717A]">
            v1.0
          </span>
        </div>

        <nav className="flex items-stretch" aria-label="算法分类">
          {(
            [
              ['grid', '01. 网格搜索 (BFS/DFS)'],
              ['knapsack', '02. 动态规划 (0-1 背包)'],
            ] as [TabId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchTab(id)}
              className={`border-b-2 px-4 text-[13px] ${
                tab === id
                  ? 'border-[#FF4F00] font-medium text-[#18181B]'
                  : 'border-transparent text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-2">
          <button type="button" className={toolBtn(false)} onClick={resetCanvas}>
            <RotateCcw size={13} strokeWidth={1.5} />
            重置画布
          </button>
          <button
            type="button"
            className="flex h-7 shrink-0 items-center gap-1.5 rounded-[2px] bg-[#FF4F00] px-2.5 text-[12px] font-medium text-white hover:bg-[#E04600]"
            onClick={exportCard}
          >
            <Download size={13} strokeWidth={1.5} />
            导出 Markdown
          </button>
        </div>
      </header>

      {/* ── Main work area ──────────────────────────────────────── */}
      <main className="flex min-h-0 flex-1">
        <section className="flex min-w-0 flex-col" style={{ width: '62%' }}>
          {tab === 'grid' ? (
            <>
              <div className="flex h-10 shrink-0 items-center gap-2 border-b border-[#E4E4E7] bg-white px-3">
                <div className="flex shrink-0 overflow-hidden rounded-[2px] border border-[#E4E4E7]">
                  {(['BFS', 'DFS'] as const).map((algo) => (
                    <button
                      key={algo}
                      type="button"
                      onClick={() => updateGrid({ ...grid, algorithm: algo })}
                      className={`mono h-7 px-3 text-[12px] ${
                        grid.algorithm === algo
                          ? 'bg-[#18181B] font-medium text-white'
                          : 'bg-white text-[#71717A] hover:text-[#18181B]'
                      }`}
                    >
                      {algo}
                    </button>
                  ))}
                </div>
                <span className="h-5 w-px shrink-0 bg-[#E4E4E7]" />
                <button
                  type="button"
                  className={toolBtn(mode === 'wall')}
                  onClick={() => setMode('wall')}
                >
                  <BrickWall size={13} strokeWidth={1.5} />
                  绘制障碍墙
                </button>
                <button
                  type="button"
                  className={toolBtn(mode === 'start')}
                  onClick={() => setMode('start')}
                >
                  <MapPin size={13} strokeWidth={1.5} />
                  设置起点
                </button>
                <button
                  type="button"
                  className={toolBtn(mode === 'end')}
                  onClick={() => setMode('end')}
                >
                  <Flag size={13} strokeWidth={1.5} />
                  设置终点
                </button>
                <span className="h-5 w-px shrink-0 bg-[#E4E4E7]" />
                <button
                  type="button"
                  className={toolBtn(false)}
                  onClick={() => updateGrid(randomMaze(grid))}
                >
                  <Dices size={13} strokeWidth={1.5} />
                  随机生成迷宫
                </button>
                <button
                  type="button"
                  className={toolBtn(false)}
                  onClick={() =>
                    updateGrid({
                      ...grid,
                      walls: new Array<boolean>(grid.walls.length).fill(false),
                    })
                  }
                >
                  <Eraser size={13} strokeWidth={1.5} />
                  清空障碍
                </button>
                <div className="flex-1" />
                {presetMenu}
              </div>

              <GridCanvas input={grid} frame={gridFrame} mode={mode} onChange={updateGrid} />
            </>
          ) : (
            <>
              <div className="flex h-10 shrink-0 items-center gap-2 border-b border-[#E4E4E7] bg-white px-3">
                <div className="flex shrink-0 items-center gap-1">
                  <span className="mono text-[11px] text-[#71717A]">W</span>
                  <button
                    type="button"
                    aria-label="减小容量"
                    className="flex h-7 w-6 items-center justify-center rounded-[2px] border border-[#E4E4E7] hover:border-[#18181B] disabled:opacity-30"
                    disabled={knapsack.capacity <= MIN_W}
                    onClick={() =>
                      updateKnapsack({ ...knapsack, capacity: knapsack.capacity - 1 })
                    }
                  >
                    <Minus size={12} strokeWidth={1.5} />
                  </button>
                  <span className="mono w-6 text-center text-[13px] font-medium">
                    {knapsack.capacity}
                  </span>
                  <button
                    type="button"
                    aria-label="增大容量"
                    className="flex h-7 w-6 items-center justify-center rounded-[2px] border border-[#E4E4E7] hover:border-[#18181B] disabled:opacity-30"
                    disabled={knapsack.capacity >= MAX_W}
                    onClick={() =>
                      updateKnapsack({ ...knapsack, capacity: knapsack.capacity + 1 })
                    }
                  >
                    <Plus size={12} strokeWidth={1.5} />
                  </button>
                </div>
                <span className="h-5 w-px shrink-0 bg-[#E4E4E7]" />

                {knapsack.items.map((item, i) => (
                  <div
                    key={item.id}
                    className="mono flex h-7 shrink-0 items-center gap-1 rounded-[2px] border border-[#E4E4E7] px-1.5 text-[11px] text-[#71717A]"
                  >
                    <span className="font-medium text-[#18181B]">#{i + 1}</span>
                    w
                    <input
                      type="number"
                      aria-label={`物品 ${i + 1} 重量`}
                      className="w-7 rounded-[2px] border border-[#E4E4E7] py-0.5 text-center text-[12px] text-[#18181B]"
                      value={item.w}
                      min={1}
                      max={20}
                      onChange={(e) => {
                        const w = clamp(Math.round(Number(e.target.value) || 1), 1, 20);
                        updateKnapsack({
                          ...knapsack,
                          items: knapsack.items.map((it) =>
                            it.id === item.id ? { ...it, w } : it,
                          ),
                        });
                      }}
                    />
                    v
                    <input
                      type="number"
                      aria-label={`物品 ${i + 1} 价值`}
                      className="w-7 rounded-[2px] border border-[#E4E4E7] py-0.5 text-center text-[12px] text-[#18181B]"
                      value={item.v}
                      min={0}
                      max={99}
                      onChange={(e) => {
                        const v = clamp(Math.round(Number(e.target.value) || 0), 0, 99);
                        updateKnapsack({
                          ...knapsack,
                          items: knapsack.items.map((it) =>
                            it.id === item.id ? { ...it, v } : it,
                          ),
                        });
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`删除物品 ${i + 1}`}
                      className="flex h-5 w-5 items-center justify-center rounded-[2px] text-[#71717A] hover:text-[#FF4F00] disabled:opacity-30"
                      disabled={knapsack.items.length <= 1}
                      onClick={() =>
                        updateKnapsack({
                          ...knapsack,
                          items: knapsack.items.filter((it) => it.id !== item.id),
                        })
                      }
                    >
                      <X size={12} strokeWidth={1.5} />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className={toolBtn(false)}
                  disabled={knapsack.items.length >= MAX_UI_ITEMS}
                  onClick={() =>
                    updateKnapsack({
                      ...knapsack,
                      items: [...knapsack.items, { id: newItemId(), w: 2, v: 3 }],
                    })
                  }
                >
                  <Plus size={13} strokeWidth={1.5} />
                  物品
                </button>
                <div className="flex-1" />
                {presetMenu}
              </div>

              <KnapsackCanvas input={knapsack} frame={dpFrame} />
            </>
          )}

          <Timeline
            index={frameIndex}
            total={total}
            playing={playback.playing}
            speed={playback.speed}
            onTogglePlay={togglePlay}
            onStep={step}
            onReset={resetPlayback}
            onSeek={seek}
            onSpeed={(speed) => setPlayback((p) => ({ ...p, speed }))}
          />
        </section>

        {tab === 'grid' ? (
          <Inspector code={gridCode(grid.algorithm)} activeLine={gridFrame.line}>
            <VarRow label="algorithm" value={grid.algorithm} />
            <VarRow
              label={grid.algorithm === 'BFS' ? 'std::queue size' : 'std::stack size'}
              value={String(gridFrame.container.length)}
            />
            <VarRow
              label="active"
              value={
                gridFrame.active !== null
                  ? `(${rowOf(gridFrame.active)}, ${colOf(gridFrame.active)})`
                  : '—'
              }
              accent={gridFrame.active !== null}
            />
            <VarRow label="dist" value={String(gridFrame.dist)} />
            <VarRow label="discovered" value={String(gridFrame.discovered)} />
            <VarRow label="visited" value={String(gridFrame.visited.length)} />
            <VarRow
              label="status"
              value={
                gridFrame.status === 'found'
                  ? `FOUND · ${gridFrame.path ? gridFrame.path.length - 1 : 0} steps`
                  : gridFrame.status === 'no-path'
                    ? 'NO PATH FOUND'
                    : gridFrame.status.toUpperCase()
              }
              accent={gridFrame.status !== 'running' && gridFrame.status !== 'init'}
            />
            <div className="mono mt-3 text-[11px] tracking-[0.14em] text-[#71717A]">
              {grid.algorithm === 'BFS' ? 'QUEUE — FRONT → BACK' : 'STACK — BOTTOM → TOP'}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 pb-2">
              {gridFrame.container.length === 0 && (
                <span className="mono text-[11px] text-[#A1A1AA]">EMPTY</span>
              )}
              {gridFrame.container.map(([r, c], i) => {
                const edge =
                  grid.algorithm === 'BFS' ? i === 0 : i === gridFrame.container.length - 1;
                return (
                  <span
                    key={`${r}-${c}-${i}`}
                    className={`mono rounded-[2px] border px-1.5 py-0.5 text-[11px] ${
                      edge
                        ? 'border-[#FF4F00] bg-[#FFF5F0] font-medium text-[#FF4F00]'
                        : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46]'
                    }`}
                  >
                    ({r}, {c})
                  </span>
                );
              })}
            </div>
          </Inspector>
        ) : (
          <Inspector code={KNAPSACK_CODE} activeLine={dpFrame.line}>
            <VarRow label="capacity W" value={String(knapsack.capacity)} />
            <VarRow label="items n" value={String(knapsack.items.length)} />
            <VarRow
              label="current (i, j)"
              value={dpFrame.decision === 'init' ? '—' : `(${dpFrame.i}, ${dpFrame.j})`}
              accent={dpFrame.decision !== 'init'}
            />
            <VarRow
              label="(i, w[i], v[i])"
              value={
                dpFrame.i >= 1
                  ? `(${dpFrame.i}, ${knapsack.items[dpFrame.i - 1].w}, ${
                      knapsack.items[dpFrame.i - 1].v
                    })`
                  : '—'
              }
            />
            <VarRow
              label="decision"
              value={
                dpFrame.decision === 'take'
                  ? '选择 TAKE'
                  : dpFrame.decision === 'skip'
                    ? '跳过 SKIP'
                    : dpFrame.decision === 'done'
                      ? '完成 DONE'
                      : '初始化 INIT'
              }
              accent={dpFrame.decision === 'take'}
            />
            <VarRow
              label={`dp[${dpFrame.i}][${dpFrame.j}]`}
              value={
                dpFrame.dp[dpFrame.i][dpFrame.j] >= 0
                  ? String(dpFrame.dp[dpFrame.i][dpFrame.j])
                  : '—'
              }
            />
            <VarRow
              label="optimum dp[n][W]"
              value={
                dpFrame.decision === 'done'
                  ? String(dpFrame.dp[knapsack.items.length][knapsack.capacity])
                  : '…'
              }
              accent={dpFrame.decision === 'done'}
            />
            <VarRow
              label="selected"
              value={
                dpFrame.selected
                  ? dpFrame.selected.length
                    ? dpFrame.selected.map((s) => `#${s}`).join(' ')
                    : '(none)'
                  : '…'
              }
              accent={!!dpFrame.selected?.length}
            />
            <div className="mono mt-3 break-all text-[11px] leading-5 text-[#71717A]">
              {dpFrame.formula}
            </div>
          </Inspector>
        )}
      </main>
    </div>
  );
}
