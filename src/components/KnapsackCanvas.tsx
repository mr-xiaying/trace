import { useState } from 'react';
import { cellFormula } from '../engines/knapsackEngine';
import type { KnapsackFrame, KnapsackInput } from '../types';

const LABEL_W = 108;
const CELL_W = 54;
const HEADER_H = 30;
const ROW_H = 42;

interface KnapsackCanvasProps {
  input: KnapsackInput;
  frame: KnapsackFrame;
}

interface Arrow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  winner: boolean;
}

const center = (i: number, j: number) => ({
  x: LABEL_W + j * CELL_W + CELL_W / 2,
  y: HEADER_H + i * ROW_H + ROW_H / 2,
});

function makeArrow(fromI: number, fromJ: number, toI: number, toJ: number, winner: boolean): Arrow {
  const a = center(fromI, fromJ);
  const b = center(toI, toJ);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: a.x + ux * 15,
    y1: a.y + uy * 13,
    x2: b.x - ux * 19,
    y2: b.y - uy * 16,
    winner,
  };
}

export default function KnapsackCanvas({ input, frame }: KnapsackCanvasProps) {
  const [hover, setHover] = useState<{ i: number; j: number } | null>(null);
  const { capacity: W, items } = input;
  const n = items.length;
  const width = LABEL_W + (W + 1) * CELL_W;
  const height = HEADER_H + (n + 1) * ROW_H;

  const effective =
    hover && frame.dp[hover.i][hover.j] >= 0
      ? hover
      : frame.i > 0
        ? { i: frame.i, j: frame.j }
        : null;

  const arrows: Arrow[] = [];
  if (effective) {
    const { i, j } = effective;
    const item = items[i - 1];
    const skipVal = frame.dp[i - 1][j];
    const takeVal = j >= item.w ? frame.dp[i - 1][j - item.w] + item.v : null;
    const takeWins = takeVal !== null && takeVal > skipVal;
    arrows.push(makeArrow(i - 1, j, i, j, !takeWins));
    if (takeVal !== null) {
      arrows.push(makeArrow(i - 1, j - item.w, i, j, takeWins));
    }
  }

  const formula = effective
    ? cellFormula(input, frame.dp, effective.i, effective.j)
    : frame.formula;

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-auto bg-[#FAFAFA] px-6 py-4">
      <div
        className="relative shrink-0 border border-[#E4E4E7] bg-white"
        style={{ width, height }}
        onMouseLeave={() => setHover(null)}
      >
        {/* Header row */}
        <div className="flex" style={{ height: HEADER_H }}>
          <div
            className="mono flex items-center justify-center border-b border-r border-[#E4E4E7] text-[11px] text-[#71717A]"
            style={{ width: LABEL_W }}
          >
            dp[i][j]
          </div>
          {Array.from({ length: W + 1 }, (_, j) => (
            <div
              key={j}
              className="mono flex items-center justify-center border-b border-r border-[#E4E4E7] text-[11px] text-[#71717A] last:border-r-0"
              style={{ width: CELL_W }}
            >
              j={j}
            </div>
          ))}
        </div>

        {/* dp rows */}
        {frame.dp.map((row, i) => {
          const item = i > 0 ? items[i - 1] : null;
          const overweight = item !== null && item.w > W;
          const chosen = frame.selected?.includes(i) ?? false;
          return (
            <div key={i} className="flex" style={{ height: ROW_H }}>
              <div
                className={`mono flex items-center justify-between border-b border-r border-[#E4E4E7] px-2.5 text-[11px] ${
                  chosen ? 'font-semibold text-[#FF4F00]' : 'text-[#71717A]'
                }`}
                style={{ width: LABEL_W }}
              >
                {item ? (
                  <>
                    <span>
                      #{i} w={item.w} v={item.v}
                    </span>
                    {overweight && <span className="font-semibold text-[#FF4F00]">w&gt;W</span>}
                  </>
                ) : (
                  <span>i=0 (none)</span>
                )}
              </div>
              {row.map((value, j) => {
                const computed = value >= 0;
                const isCurrent = frame.i === i && frame.j === j && frame.decision !== 'init';
                const isHover = hover?.i === i && hover?.j === j;
                return (
                  <div
                    key={j}
                    onMouseEnter={() => {
                      if (computed && i > 0) setHover({ i, j });
                    }}
                    className={`mono flex items-center justify-center border-b border-r border-[#E4E4E7] text-[13px] last:border-r-0 ${
                      computed ? 'text-[#18181B]' : 'text-[#D4D4D8]'
                    } ${isCurrent ? 'bg-[#FFF5F0] font-semibold' : ''} ${
                      isHover && !isCurrent ? 'bg-[#FAFAFA]' : ''
                    }`}
                    style={{
                      width: CELL_W,
                      outline: isCurrent ? '2px solid #FF4F00' : undefined,
                      outlineOffset: -2,
                    }}
                  >
                    {computed ? value : '·'}
                  </div>
                );
              })}
            </div>
          );
        })}

        {/* Dependency arrows */}
        <svg
          className="pointer-events-none absolute inset-0"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
        >
          <defs>
            <marker
              id="trace-arrow-win"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#FF4F00" />
            </marker>
            <marker
              id="trace-arrow-lose"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#A1A1AA" />
            </marker>
          </defs>
          {arrows.map((a, k) => (
            <line
              key={k}
              x1={a.x1}
              y1={a.y1}
              x2={a.x2}
              y2={a.y2}
              stroke={a.winner ? '#FF4F00' : '#A1A1AA'}
              strokeWidth={a.winner ? 1.5 : 1}
              strokeDasharray={a.winner ? undefined : '3 3'}
              markerEnd={`url(#${a.winner ? 'trace-arrow-win' : 'trace-arrow-lose'})`}
            />
          ))}
        </svg>
      </div>

      <div
        className="mono shrink-0 border border-[#E4E4E7] bg-white px-4 py-2.5 text-center text-[12.5px] text-[#18181B]"
        style={{ width }}
      >
        {hover ? <span className="text-[#71717A]">preview&nbsp;&nbsp;</span> : null}
        {formula}
      </div>

      <div
        className="mono flex shrink-0 items-center justify-between text-[11px] text-[#71717A]"
        style={{ width }}
      >
        <span>
          <span className="text-[#FF4F00]">—</span> WINNING DEPENDENCY
          &nbsp;&nbsp;
          <span className="text-[#A1A1AA]">- -</span> REJECTED
        </span>
        <span>
          {frame.decision === 'done'
            ? `OPTIMUM ${frame.dp[n][W]} · SELECTED ${
                frame.selected?.length
                  ? frame.selected.map((s) => `#${s}`).join(' ')
                  : '(NONE)'
              }`
            : 'HOVER A CELL TO PREVIEW'}
        </span>
      </div>
    </div>
  );
}
