import { useMemo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { COLS, ROWS, colOf, idx, rowOf } from '../engines/gridEngine';
import type { GridFrame, GridInput, MouseMode } from '../types';
import { pad3 } from '../utils/format';

interface GridCanvasProps {
  input: GridInput;
  frame: GridFrame;
  mode: MouseMode;
  onChange: (next: GridInput) => void;
}

export default function GridCanvas({ input, frame, mode, onChange }: GridCanvasProps) {
  const paint = useRef<{ active: boolean; value: boolean }>({ active: false, value: true });
  const visited = useMemo(() => new Set(frame.visited), [frame]);
  const frontier = useMemo(() => new Set(frame.frontier), [frame]);
  const onPath = useMemo(() => new Set(frame.path ?? []), [frame]);
  const startI = idx(input.start[0], input.start[1]);
  const endI = idx(input.end[0], input.end[1]);

  const cellFromEvent = (e: ReactPointerEvent<HTMLDivElement>): number | null => {
    const rect = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    return idx(r, c);
  };

  const apply = (cell: number, isDown: boolean) => {
    const r = rowOf(cell);
    const c = colOf(cell);
    if (mode === 'wall') {
      if (cell === startI || cell === endI) return;
      if (isDown) paint.current.value = !input.walls[cell];
      if (input.walls[cell] === paint.current.value) return;
      const walls = [...input.walls];
      walls[cell] = paint.current.value;
      onChange({ ...input, walls });
    } else if (mode === 'start') {
      if (cell === endI || cell === startI) return;
      const walls = [...input.walls];
      walls[cell] = false;
      onChange({ ...input, walls, start: [r, c] });
    } else {
      if (cell === startI || cell === endI) return;
      const walls = [...input.walls];
      walls[cell] = false;
      onChange({ ...input, walls, end: [r, c] });
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const cell = cellFromEvent(e);
    if (cell === null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    paint.current.active = true;
    apply(cell, true);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!paint.current.active) return;
    const cell = cellFromEvent(e);
    if (cell !== null) apply(cell, false);
  };
  const stop = () => {
    paint.current.active = false;
  };

  const pathPoints = frame.path
    ?.map((i) => `${colOf(i) + 0.5},${rowOf(i) + 0.5}`)
    .join(' ');

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 bg-[#FAFAFA] px-6 py-4">
      <div
        className="relative grid w-full max-w-[680px] touch-none select-none gap-px border border-[#E4E4E7] bg-[#E4E4E7] p-px"
        style={{
          aspectRatio: `${COLS} / ${ROWS}`,
          gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))`,
          cursor: mode === 'wall' ? 'crosshair' : 'pointer',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stop}
        onPointerCancel={stop}
        role="application"
        aria-label="网格画布"
      >
        {input.walls.map((wall, i) => {
          const isActive = frame.active === i;
          const isFrontier = frontier.has(i);
          const isVisited = visited.has(i);
          let inner = 'bg-white scale-100';
          if (wall) inner = 'bg-[#18181B] scale-100';
          else if (isActive) inner = 'bg-[#FF4F00] scale-100';
          else if (isFrontier) inner = 'bg-[#FDBA74] scale-[0.92]';
          else if (onPath.has(i)) inner = 'bg-[#FFF5F0] scale-100';
          else if (isVisited) inner = 'bg-[#E4E4E7] scale-[0.82]';
          return (
            <div key={i} className="relative bg-white">
              <div
                className={`absolute inset-0 transition-all duration-150 ${inner}`}
              />
              {(i === startI || i === endI) && (
                <span
                  className={`mono absolute inset-0 flex items-center justify-center text-[11px] font-semibold ${
                    isActive ? 'text-white' : i === endI ? 'text-[#FF4F00]' : 'text-[#18181B]'
                  }`}
                >
                  {i === startI ? 'S' : 'E'}
                </span>
              )}
            </div>
          );
        })}

        {frame.path && pathPoints && (
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox={`0 0 ${COLS} ${ROWS}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              points={pathPoints}
              fill="none"
              stroke="#FF4F00"
              strokeWidth={0.14}
              strokeLinejoin="miter"
              strokeLinecap="square"
            />
          </svg>
        )}

        {frame.status === 'no-path' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="mono border border-[#18181B] bg-white px-3 py-1.5 text-[11px] font-medium tracking-[0.3em] text-[#18181B]">
              NO PATH FOUND
            </span>
          </div>
        )}
      </div>

      <div className="mono flex w-full max-w-[680px] items-center justify-between text-[11px] text-[#71717A]">
        <span>
          GRID {ROWS}×{COLS} · WALL ×{pad3(input.walls.filter(Boolean).length)}
        </span>
        <span>
          {frame.active !== null
            ? `ACTIVE (${rowOf(frame.active)}, ${colOf(frame.active)}) · DIST ${pad3(frame.dist)}`
            : frame.status === 'no-path'
              ? 'NO PATH FOUND'
              : '—'}
        </span>
        <span>
          {frame.status === 'found' && frame.path
            ? `PATH ${pad3(frame.path.length - 1)} STEPS`
            : `DISCOVERED ${pad3(frame.discovered)}`}
        </span>
      </div>
    </div>
  );
}
