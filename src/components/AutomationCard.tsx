import { useEffect, useState } from "react";
import {
  RefreshCw, Clock, CheckCircle2, AlertCircle, ChevronDown, Server, ListChecks,
  GitBranch, Database, Calculator, LayoutDashboard, CalendarClock, Zap,
} from "lucide-react";
import { BRASILIA, SOURCES, nextNoon, startOfBrasiliaDay, REFRESH_CRON_UTC } from "../lib/live";

function countdown(target: Date, now: number) {
  const ms = Math.max(0, target.getTime() - now);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

const STEPS = [
  { icon: <Server className="h-4 w-4" />, n: "1", title: "Coleta", desc: `GitHub Action dispara ${REFRESH_CRON_UTC} UTC (12h em Brasília) e lê o RSS de ${SOURCES.length} seções de veículos.` },
  { icon: <ListChecks className="h-4 w-4" />, n: "2", title: "Curadoria", desc: "Filtra por palavras-chave do governo, descarta contas de políticos/influenciadores e deduplica por manchete e link." },
  { icon: <Calculator className="h-4 w-4" />, n: "3", title: "Classificação", desc: "Atribui tema, assunto e tom da manchete; calcula engajamento e alcance estimados de forma determinística." },
  { icon: <Database className="h-4 w-4" />, n: "4", title: "Publicação", desc: "Grava src/data/feed.json e recompila o painel estático. O painel recalcula KPIs, gráficos e tabela." },
];

export function AutomationCard({ lastSync, coverageThrough, syncState, syncMessage, addedToday, onRefresh, totalLive }: {
  lastSync: number | null;
  coverageThrough: number | null;
  syncState: "idle" | "loading" | "success" | "error";
  syncMessage: string;
  addedToday: number;
  onRefresh: () => void;
  totalLive: number;
}) {
  const [now, setNow] = useState(Date.now());
  const [showSources, setShowSources] = useState(false);
  const [showHow, setShowHow] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const next = nextNoon(new Date(now));
  const doneToday = lastSync !== null && lastSync >= startOfBrasiliaDay(now);
  const showingSnapshot = lastSync === null && coverageThrough !== null;
  const shownDate = lastSync ?? coverageThrough;

  return (
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white"><CalendarClock className="h-5 w-5" /></div>
          <div>
            <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">Automação diária — 12h (Brasília)</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Coleta automática nos feeds dos veículos, sem contas de políticos ou influenciadores.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${doneToday ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"}`}>
            {doneToday ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {doneToday ? "Atualizado hoje" : "Aguardando atualização"}
          </span>
          <button onClick={onRefresh} disabled={syncState === "loading"} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">
            <RefreshCw className={`h-3.5 w-3.5 ${syncState === "loading" ? "animate-spin" : ""}`} />
            {syncState === "loading" ? "Buscando…" : "Buscar agora"}
          </button>
        </div>
      </div>

      <div className="grid gap-px bg-slate-100 sm:grid-cols-2 lg:grid-cols-4 dark:bg-slate-800">
        <div className="bg-white p-4 dark:bg-slate-900">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Próxima execução</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">{countdown(next, now)}</p>
          <p className="text-[11px] text-slate-400">{next.toLocaleDateString("pt-BR", { timeZone: BRASILIA, day: "2-digit", month: "short" })} · 12:00 BRT</p>
        </div>
        <div className="bg-white p-4 dark:bg-slate-900">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{showingSnapshot ? "Base de notícias até" : "Última atualização"}</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {shownDate !== null ? new Date(shownDate).toLocaleDateString("pt-BR", { timeZone: BRASILIA }) : "—"}
          </p>
          <p className="text-[11px] text-slate-400">{lastSync ? `${new Date(lastSync).toLocaleTimeString("pt-BR", { timeZone: BRASILIA, hour: "2-digit", minute: "2-digit" })} · Brasília` : "Base inicial do painel"}</p>
        </div>
        <div className="bg-white p-4 dark:bg-slate-900">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Novas hoje</p>
          <p className="mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-400">+{addedToday}</p>
          <p className="text-[11px] text-slate-400">{totalLive} matérias desde o primeiro sync</p>
        </div>
        <div className="bg-white p-4 dark:bg-slate-900">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Fontes monitoradas</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{new Set(SOURCES.map(s => s.name)).size}</p>
          <button onClick={() => setShowSources(s => !s)} className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline dark:text-emerald-400">
            {SOURCES.length} feeds <ChevronDown className={`h-3 w-3 transition-transform ${showSources ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {(syncState === "success" || syncState === "error") && (
        <div role="status" className={`flex items-start gap-2 border-t px-5 py-3 text-[11px] font-medium ${syncState === "success" ? "border-emerald-100 bg-emerald-50/60 text-emerald-800 dark:border-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-300" : "border-amber-100 bg-amber-50/70 text-amber-800 dark:border-amber-950 dark:bg-amber-950/20 dark:text-amber-300"}`}>
          {syncState === "success" ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
          <span>{syncMessage}</span>
        </div>
      )}

      {showSources && (
        <div className="animate-fade-in grid gap-2 border-t border-slate-100 p-5 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800">
          {SOURCES.map(s => (
            <a key={s.name + s.section} href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs transition hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-800 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/20">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[9px] font-bold text-white" style={{ background: s.color }}>{s.name.slice(0, 2).toUpperCase()}</span>
              <span className="min-w-0">
                <span className="block truncate font-bold text-slate-800 dark:text-slate-200">{s.name}</span>
                <span className="block text-[10px] text-slate-400">{s.section} · RSS</span>
              </span>
            </a>
          ))}
        </div>
      )}

      <div className="border-t border-slate-100 dark:border-slate-800">
        <button onClick={() => setShowHow(s => !s)} className="flex w-full items-center justify-between px-5 py-3 text-left">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200"><Zap className="h-3.5 w-3.5 text-emerald-600" /> Como funciona o robô</span>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${showHow ? "rotate-180" : ""}`} />
        </button>
        {showHow && (
          <div className="animate-fade-in grid gap-3 px-5 pb-5 md:grid-cols-2 xl:grid-cols-4">
            {STEPS.map(s => (
              <div key={s.n} className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  {s.icon}<span className="text-[10px] font-bold">ETAPA {s.n}</span>
                </div>
                <p className="mt-1.5 text-xs font-bold text-slate-900 dark:text-white">{s.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{s.desc}</p>
              </div>
            ))}
            <div className="rounded-xl border border-slate-100 p-3.5 md:col-span-2 xl:col-span-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5"><GitBranch className="h-3.5 w-3.5 text-slate-400" /> Repositório: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-800">.github/workflows/update-news.yml</code></span>
                <span className="inline-flex items-center gap-1.5"><Database className="h-3.5 w-3.5 text-slate-400" /> Script: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-800">scripts/ingest.mjs</code></span>
                <span className="inline-flex items-center gap-1.5"><LayoutDashboard className="h-3.5 w-3.5 text-slate-400" /> Saída: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-800">src/data/feed.json</code></span>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
                Use “Buscar agora” para consultar os feeds diretamente. Fora do dia reservado para o teste manual, o painel também tenta atualizar uma vez por dia após as 12h. Engajamento e alcance são estimados; manchetes, datas e links são da publicação original.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
