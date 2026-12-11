import { useMemo, useState } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, BadgeCheck, Search, Download, ExternalLink, Newspaper } from "lucide-react";
import { fmt, fmtFull, TONE_COLORS, OUTLETS, topicColor, type Article } from "../lib/data";
import { BRASILIA } from "../lib/live";

type SortKey = "timestamp" | "engagement" | "views" | "toneScore" | "likes" | "author";
type SortDir = "asc" | "desc";
const PAGE_SIZE = 8;

export function DataTable({ posts, search, setSearch, onExport, title = "Reportagens" }: { posts: Article[]; search: string; setSearch: (s: string) => void; onExport: () => void; title?: string }) {
  const [sortKey, setSortKey] = useState<SortKey>("timestamp");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let arr = posts;
    if (q) {
      arr = arr.filter(p =>
        p.text.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.subject.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    }
    return [...arr].sort((a, b) => {
      const av = (a as any)[sortKey]; const bv = (b as any)[sortKey];
      const cmp = typeof av === "string" ? av.localeCompare(bv) : av - bv;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [posts, search, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
    setPage(0);
  };

  const SortHeader = ({ label, k }: { label: string; k: SortKey }) => (
    <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 transition-colors hover:text-slate-700 dark:hover:text-slate-200">
        {label}
        {sortKey === k ? (sortDir === "asc" ? <ArrowUp className="h-3 w-3 text-emerald-600" /> : <ArrowDown className="h-3 w-3 text-emerald-600" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold tracking-tight text-slate-900 dark:text-white"><Newspaper className="h-4 w-4 text-emerald-600" /> {title}</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{fmtFull(filtered.length)} matérias de veículos de imprensa · clique nos cabeçalhos para ordenar</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0); }}
              placeholder="Buscar manchete, veículo, tema…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100 sm:w-64 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900 dark:focus:ring-emerald-950"
            />
          </div>
          <button onClick={onExport} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200">
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/50">
            <tr>
              <SortHeader label="Data" k="timestamp" />
              <SortHeader label="Veículo" k="author" />
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">Manchete / Tema</th>
              <SortHeader label="Tom" k="toneScore" />
              <SortHeader label="Engajamento*" k="engagement" />
              <SortHeader label="Alcance*" k="views" />
              <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-slate-400">Fonte</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pageItems.map(p => {
              const outlet = Object.values(OUTLETS).find(o => o.name === p.author);
              return (
                <tr key={p.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                    <div className="font-semibold text-slate-700 dark:text-slate-200">{new Date(p.timestamp).toLocaleDateString("pt-BR", { timeZone: BRASILIA, day: "2-digit", month: "short" })}</div>
                    <div className="text-[11px] text-slate-400">{new Date(p.timestamp).toLocaleTimeString("pt-BR", { timeZone: BRASILIA, hour: "2-digit", minute: "2-digit" })}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white" style={{ background: outlet?.color ?? "#64748b" }}>{p.author.slice(0, 2).toUpperCase()}</div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 text-xs font-bold text-slate-900 dark:text-white">{p.author} <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-500" /></div>
                        <div className="truncate text-[11px] text-slate-400">{p.handle} · {fmt(p.followers)} seguidores</div>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[360px] px-4 py-3.5">
                    <p className="line-clamp-2 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200">{p.text}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: topicColor(p.topic) + "1a", color: topicColor(p.topic) }}>
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: topicColor(p.topic) }} />{p.topic}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">{p.subject}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: TONE_COLORS[p.tone] + "1a", color: TONE_COLORS[p.tone] }}>
                      {p.tone} <span className="font-mono text-[10px] opacity-80">{p.toneScore > 0 ? "+" : ""}{p.toneScore.toFixed(2)}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{fmt(p.engagement)}</div>
                    <div className="text-[11px] text-slate-400">{fmt(p.likes)} curtidas · {fmt(p.reposts)} reposts</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-200">{fmt(p.views)}</td>
                  <td className="px-4 py-3.5">
                    {p.url ? (
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300">
                        Ler matéria <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <a href={outlet?.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-emerald-700">
                        Seção de política <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </td>
                </tr>
              );
            })}
            {pageItems.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">Nenhuma reportagem corresponde aos filtros atuais. Amplie o período ou limpe os filtros.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-100 px-5 pb-2 pt-3 sm:flex-row dark:border-slate-800">
        <p className="text-[10px] leading-relaxed text-slate-400">* Engajamento e alcance são estimativas modeladas para fins de análise — não são métricas oficiais do X. Manchetes, datas e links são de matérias publicadas pelos veículos.</p>
      </div>
      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row dark:border-slate-800">
        <p className="text-xs text-slate-400">Mostrando <b className="text-slate-700 dark:text-slate-200">{filtered.length ? safePage * PAGE_SIZE + 1 : 0}–{Math.min(filtered.length, (safePage + 1) * PAGE_SIZE)}</b> de {fmtFull(filtered.length)} matérias</p>
        <div className="flex items-center gap-1.5">
          <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition enabled:hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:enabled:hover:bg-slate-800"><ChevronLeft className="h-4 w-4" /></button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let idx = i;
            if (totalPages > 5) idx = Math.max(0, Math.min(safePage - 2, totalPages - 5)) + i;
            return (
              <button key={idx} onClick={() => setPage(idx)} className={`h-8 w-8 rounded-lg text-xs font-bold transition ${idx === safePage ? "bg-emerald-700 text-white" : "border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"}`}>{idx + 1}</button>
            );
          })}
          <button disabled={safePage >= totalPages - 1} onClick={() => setPage(safePage + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition enabled:hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:enabled:hover:bg-slate-800"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}
