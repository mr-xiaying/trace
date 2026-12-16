import type { ReactNode } from 'react';

interface InspectorProps {
  code: readonly string[];
  activeLine: number;
  children: ReactNode;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-8 shrink-0 items-center border-b border-[#E4E4E7] px-4">
      <span className="mono text-[11px] font-medium tracking-[0.18em] text-[#71717A]">
        {children}
      </span>
    </div>
  );
}

export function VarRow({ label, value, accent = false }: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between border-b border-[#E4E4E7] py-1.5 last:border-b-0">
      <span className="mono text-[11px] text-[#71717A]">{label}</span>
      <span
        className={`mono text-[12px] ${accent ? 'font-semibold text-[#FF4F00]' : 'text-[#18181B]'}`}
      >
        {value}
      </span>
    </div>
  );
}

/** Right-hand inspector: C++ source (top half) + memory & state (bottom). */
export default function Inspector({ code, activeLine, children }: InspectorProps) {
  return (
    <aside className="flex min-h-0 w-[38%] shrink-0 flex-col border-l border-[#E4E4E7] bg-white">
      <section className="flex min-h-0 flex-1 flex-col">
        <SectionTitle>C++ SOURCE</SectionTitle>
        <div className="min-h-0 flex-1 overflow-auto py-2">
          {code.map((line, i) => {
            const active = i === activeLine;
            return (
              <div
                key={i}
                className={`flex items-stretch whitespace-pre ${
                  active ? 'bg-[#FFF5F0]' : ''
                }`}
              >
                <span
                  className={`w-[2px] shrink-0 ${active ? 'bg-[#FF4F00]' : 'bg-transparent'}`}
                />
                <span className="mono w-10 shrink-0 pr-3 text-right text-[11px] leading-5 text-[#A1A1AA]">
                  {i + 1}
                </span>
                <code
                  className={`mono pr-4 text-[12px] leading-5 ${
                    active ? 'font-medium text-[#18181B]' : 'text-[#3F3F46]'
                  }`}
                >
                  {line || ' '}
                </code>
              </div>
            );
          })}
        </div>
      </section>
      <section className="flex min-h-0 flex-1 flex-col border-t border-[#E4E4E7]">
        <SectionTitle>MEMORY &amp; STATE</SectionTitle>
        <div className="min-h-0 flex-1 overflow-auto px-4 py-2">{children}</div>
      </section>
    </aside>
  );
}
