import { Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { pad3 } from '../utils/format';

interface TimelineProps {
  index: number;
  total: number;
  playing: boolean;
  speed: number;
  onTogglePlay: () => void;
  onStep: (delta: number) => void;
  onReset: () => void;
  onSeek: (index: number) => void;
  onSpeed: (speed: number) => void;
}

const SPEEDS = [0.5, 1, 2, 4] as const;

const btn =
  'flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B] disabled:opacity-30 disabled:hover:border-[#E4E4E7]';

export default function Timeline({
  index,
  total,
  playing,
  speed,
  onTogglePlay,
  onStep,
  onReset,
  onSeek,
  onSpeed,
}: TimelineProps) {
  const max = Math.max(0, total - 1);
  return (
    <div className="flex h-14 shrink-0 items-center gap-3 border-t border-[#E4E4E7] bg-white px-4">
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-[2px] bg-[#FF4F00] text-white hover:bg-[#E04600]"
        onClick={onTogglePlay}
        title="播放 / 暂停 (Space)"
        aria-label="播放 / 暂停"
      >
        {playing ? (
          <Pause size={14} strokeWidth={1.5} />
        ) : (
          <Play size={14} strokeWidth={1.5} />
        )}
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => onStep(-1)}
        disabled={index <= 0}
        title="上一帧 (←)"
        aria-label="上一帧"
      >
        <StepBack size={14} strokeWidth={1.5} />
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => onStep(1)}
        disabled={index >= max}
        title="下一帧 (→)"
        aria-label="下一帧"
      >
        <StepForward size={14} strokeWidth={1.5} />
      </button>
      <button
        type="button"
        className={btn}
        onClick={onReset}
        title="重置 (R)"
        aria-label="重置"
      >
        <RotateCcw size={14} strokeWidth={1.5} />
      </button>

      <span className="mono shrink-0 text-[12px] text-[#18181B]">
        {pad3(index)} <span className="text-[#71717A]">/ {pad3(max)}</span>
      </span>

      <input
        type="range"
        className="trace-scrubber min-w-0 flex-1"
        min={0}
        max={max}
        step={1}
        value={index}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="时间轴"
      />

      <div className="flex shrink-0 overflow-hidden rounded-[2px] border border-[#E4E4E7]">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSpeed(s)}
            className={`mono h-7 px-2 text-[11px] ${
              speed === s
                ? 'bg-[#18181B] text-white'
                : 'bg-white text-[#71717A] hover:text-[#18181B]'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
}
