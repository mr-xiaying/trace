import { useEffect, useRef, useState } from 'react';
import { ChevronDown, FolderOpen, Save, Trash2 } from 'lucide-react';
import type { PresetSlots } from '../utils/storage';

interface PresetMenuProps {
  presets: PresetSlots;
  onSave: (slot: number) => void;
  onLoad: (slot: number) => void;
  onClear: (slot: number) => void;
}

/** Minimal preset dropdown: 3 workspace slots, no modal. */
export default function PresetMenu({ presets, onSave, onLoad, onClear }: PresetMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const used = presets.filter(Boolean).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-7 items-center gap-1.5 rounded-[2px] border border-[#E4E4E7] bg-white px-2.5 text-[12px] text-[#18181B] hover:border-[#18181B]"
      >
        预设 <span className="mono text-[11px] text-[#71717A]">{used}/3</span>
        <ChevronDown size={13} strokeWidth={1.5} />
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-30 w-64 rounded-[4px] border border-[#E4E4E7] bg-white">
          {presets.map((preset, slot) => (
            <div
              key={slot}
              className="flex items-center gap-2 border-b border-[#E4E4E7] px-3 py-2 last:border-b-0"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[12px] text-[#18181B]">预设 {slot + 1}</div>
                <div className="mono truncate text-[10px] text-[#71717A]">
                  {preset ? preset.savedAt : 'EMPTY'}
                </div>
              </div>
              <button
                type="button"
                title="保存当前工作区到此槽位"
                aria-label={`保存到预设 ${slot + 1}`}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#E4E4E7] text-[#18181B] hover:border-[#18181B]"
                onClick={() => {
                  onSave(slot);
                  setOpen(false);
                }}
              >
                <Save size={12} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                title="加载此预设"
                aria-label={`加载预设 ${slot + 1}`}
                disabled={!preset}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#E4E4E7] text-[#18181B] hover:border-[#18181B] disabled:opacity-30"
                onClick={() => {
                  onLoad(slot);
                  setOpen(false);
                }}
              >
                <FolderOpen size={12} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                title="清空此槽位"
                aria-label={`清空预设 ${slot + 1}`}
                disabled={!preset}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#E4E4E7] text-[#18181B] hover:border-[#FF4F00] hover:text-[#FF4F00] disabled:opacity-30"
                onClick={() => onClear(slot)}
              >
                <Trash2 size={12} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
