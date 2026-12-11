import { useState, useRef, useEffect } from "react";
import { ChevronDown, X, RotateCcw, CalendarRange, SlidersHorizontal, Newspaper } from "lucide-react";
import { TOPICS, TONES, REGIONS, OUTLETS, topicColor, TONE_COLORS } from "../lib/data";

export type RangeKey = "7d" | "30d" | "90d" | "180d";
export const RANGE_DAYS: Record<RangeKey, number> = { "7d": 7, "30d": 30, "90d": 90, "180d": 180 };
export const RANGE_LABELS: Record<RangeKey, string> = { "7d": "7D", "30d": "30D", "90d": "90D", "180d": "6M" };

export interface FilterState {
  topics: Set<string>;
  tones: Set<string>;
  outlets: Set<string>;
  regions: Set<string>;
}

export const emptyFilters = (): FilterState => ({ topics: new Set(), tones: new Set(), outlets: new Set(), regions: new Set() });

export const countFilters = (f: FilterState) => f.topics.size + f.tones.size + f.outlets.size + f.regions.size;

function toggle(set: Set<string>, v: string) {
  const n = new Set(set);
  if (n.has(v)) n.delete(v); else n.add(v);
  return n;
}

function MultiSelect({ label, options, selected, onChange, renderDot }: {
  label: string; options: string[]; selected: Set<string>; onChange: (s: Set<string>) => void; renderDot?: (o: string) => string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)} className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${selected.size ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}>
        {label}
        {selected.size > 0 && <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">{selected.size}</span>}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="animate-fade-in absolute left-0 z-40 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
            {selected.size > 0 && <button onClick={() => onChange(new Set())} className="text-[11px] font-bold text-emerald-600 hover:underline">Limpar</button>}
          </div>
          <div className="max-h-60 overflow-y-auto">
            {options.map(o => {
              const active = selected.has(o);
              const dot = renderDot?.(o);
              return (
                <button key={o} onClick={() => onChange(toggle(selected, o))} className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-medium transition ${active ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200" : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"}`}>
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${active ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 dark:border-slate-600"}`}>
                    {active && <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none"><path d="M2 6.5L4.5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" /></svg>}
                  </span>
                  {dot && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dot }} />}
                  <span className="truncate">{o}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function FilterBar({ range, setRange, filters, setFilters, activeCount, onReset }: {
  range: RangeKey; setRange: (r: RangeKey) => void; filters: FilterState; setFilters: (f: FilterState) => void; activeCount: number; onReset: () => void;
}) {
  const [showMobile, setShowMobile] = useState(false);
  const content = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
        <CalendarRange className="ml-2 h-4 w-4 text-slate-400" />
        {(Object.keys(RANGE_LABELS) as RangeKey[]).map(k => (
          <button key={k} onClick={() => setRange(k)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${range === k ? "bg-emerald-700 text-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}>{RANGE_LABELS[k]}</button>
        ))}
      </div>
      <MultiSelect label="Veículo" options={Object.values(OUTLETS).map(o => o.name)} selected={filters.outlets} onChange={s => setFilters({ ...filters, outlets: s })} renderDot={o => Object.values(OUTLETS).find(x => x.name === o)?.color} />
      <MultiSelect label="Tema" options={TOPICS.map(t => t.name)} selected={filters.topics} onChange={s => setFilters({ ...filters, topics: s })} renderDot={o => topicColor(o)} />
      <MultiSelect label="Tom da manchete" options={TONES} selected={filters.tones} onChange={s => setFilters({ ...filters, tones: s })} renderDot={o => TONE_COLORS[o as keyof typeof TONE_COLORS]} />
      <MultiSelect label="Região" options={REGIONS} selected={filters.regions} onChange={s => setFilters({ ...filters, regions: s })} />
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
        <Newspaper className="h-3.5 w-3.5" /> Somente veículos de imprensa
      </span>
      {activeCount > 0 && (
        <button onClick={onReset} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40">
          <RotateCcw className="h-3.5 w-3.5" /> Limpar ({activeCount})
        </button>
      )}
      {activeCount > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {[...filters.topics, ...filters.tones, ...filters.outlets, ...filters.regions].map(v => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-slate-900">
              {v}
              <button onClick={() => {
                const f = { ...filters };
                (Object.keys(f) as (keyof FilterState)[]).forEach(k => { if (f[k].has(v)) f[k] = toggle(f[k], v); });
                setFilters(f);
              }}><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400"><SlidersHorizontal className="h-3.5 w-3.5" /> Filtros — atualizam todas as visões</span>
        <button onClick={() => setShowMobile(s => !s)} className="text-xs font-bold text-emerald-600 lg:hidden">{showMobile ? "Ocultar" : "Mostrar"}</button>
      </div>
      <div className={`${showMobile ? "block" : "hidden"} lg:block`}>{content}</div>
    </div>
  );
}
