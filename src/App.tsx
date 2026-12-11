import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Moon, Sun, Landmark, Activity, Building2, Scale, Gavel,
  ShieldCheck, TrendingUp, RefreshCw, BookOpenText,
} from "lucide-react";
import {
  ARTICLES, DATASET_NOW, DATASET_START, fmtFull, type Article,
} from "./lib/data";
import { AutomationCard } from "./components/AutomationCard";
import { ApprovalModel } from "./components/ApprovalModel";
import { BRASILIA, mergeArticles, refreshFromFeeds, loadCache, saveCache, lastNoon, startOfBrasiliaDay } from "./lib/live";
import feedSnapshot from "./data/feed.json";

const DAY = 86400000;

interface FeedFile {
  updatedAt: string | null;
  coverageThrough?: string;
  items: Article[];
}

const FEED = feedSnapshot as unknown as FeedFile;
const BUILD_ITEMS: Article[] = Array.isArray(FEED.items) ? FEED.items : [];
const COVERAGE_THROUGH = FEED.coverageThrough ? Date.parse(FEED.coverageThrough) : null;
const BUILD_SYNC = FEED.updatedAt ? Date.parse(FEED.updatedAt) : null;

/* ---------------- App shell ---------------- */
export default function App() {
  const [dark, setDark] = useState(false);
  const [liveItems, setLiveItems] = useState<Article[]>(() => {
    const cached = loadCache();
    return cached && cached.at > (COVERAGE_THROUGH ?? 0) ? mergeArticles(BUILD_ITEMS, cached.items) : BUILD_ITEMS;
  });
  const [syncState, setSyncState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [syncMessage, setSyncMessage] = useState("");
  const [lastSync, setLastSync] = useState<number | null>(() => {
    const cached = loadCache();
    if (cached && cached.at > Math.max(COVERAGE_THROUGH ?? 0, BUILD_SYNC ?? 0)) return cached.at;
    return COVERAGE_THROUGH === null ? BUILD_SYNC : null;
  });
  const syncing = useRef(false);

  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);

  const runSync = useCallback(async (manual = false) => {
    if (syncing.current) return;
    syncing.current = true;
    setSyncState("loading");
    setSyncMessage(manual ? "Consultando feeds dos veículos…" : "Atualização automática das 12h em andamento…");
    try {
      const rec = await refreshFromFeeds();
      const merged = mergeArticles(liveItems, rec.items);
      saveCache({ ...rec, items: merged.slice(0, 400) });
      setLiveItems(merged);
      setLastSync(rec.at);
      const previous = new Set(liveItems.map(article => article.id));
      const added = merged.filter(article => !previous.has(article.id));
      const addedToday = added.filter(article => article.timestamp >= startOfBrasiliaDay(rec.at)).length;
      const date = new Date(rec.at).toLocaleDateString("pt-BR", { timeZone: BRASILIA });
      setSyncState("success");
      setSyncMessage(
        `${rec.sources} feeds consultados. ${added.length} novas matérias; ${addedToday} publicadas em ${date}.` +
        (rec.errors.length ? ` ${rec.errors.length} feed(s) indisponível(is): ${rec.errors.slice(0, 3).join(" · ")}` : "")
      );
    } catch (err) {
      const msg = (err as Error).message;
      setSyncState("error");
      setSyncMessage(`Não foi possível buscar agora: ${msg} As matérias anteriores foram mantidas. Tente novamente mais tarde.`);
    } finally {
      syncing.current = false;
    }
  }, [liveItems]);

  useEffect(() => {
    const now = new Date();
    const today = startOfBrasiliaDay(now.getTime());
    if (COVERAGE_THROUGH !== null && today <= startOfBrasiliaDay(COVERAGE_THROUGH) + DAY) return;
    const noon = lastNoon(now);
    const key = "pa-brasil-autorefresh";
    const lastAuto = Number(localStorage.getItem(key) ?? 0);
    const alreadyToday = lastAuto >= noon.getTime() || (lastSync ?? 0) >= noon.getTime();
    if (!alreadyToday && noon.getTime() >= today) {
      const t = setTimeout(() => {
        if (syncing.current) return;
        localStorage.setItem(key, String(Date.now()));
        void runSync(false);
      }, 2500);
      return () => clearTimeout(t);
    }
  }, [lastSync, runSync]);

  const reference = useMemo(() => {
    const latestLive = liveItems.reduce((m, a) => Math.max(m, a.timestamp), 0);
    return Math.max(DATASET_NOW, latestLive);
  }, [liveItems]);

  const corpus = useMemo(() => mergeArticles(ARTICLES, liveItems), [liveItems]);

  const today = startOfBrasiliaDay();
  const newIds = useMemo(() => new Set(liveItems.filter(article => article.timestamp >= today).map(article => article.id)), [liveItems, today]);
  const addedToday = newIds.size;

  const counts = useMemo(() => ({
    articles: corpus.length,
    outlets: new Set(corpus.map(a => a.author)).size,
    latest: Math.max(...corpus.map(a => a.timestamp)),
  }), [corpus]);

  const powers = [
    { icon: <Building2 className="h-4 w-4" />, name: "Executivo", who: "Presidência · ministérios", color: "#0f3d2e" },
    { icon: <Landmark className="h-4 w-4" />, name: "Legislativo", who: "Senado · Câmara", color: "#1e3a5f" },
    { icon: <Scale className="h-4 w-4" />, name: "Judiciário", who: "STF · STJ · TSE", color: "#475569" },
    { icon: <Gavel className="h-4 w-4" />, name: "Controle", who: "PF · PGR · TCU", color: "#0f766e" },
  ];

  return (
    <div className="min-h-screen bg-[#f7f7f5] text-slate-900 transition-colors dark:bg-[#0b0f14] dark:text-slate-100">
      <div className="h-1 bg-emerald-800 dark:bg-emerald-600" />
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#0b0f14]/95">
        <div className="mx-auto flex max-w-[1280px] items-center gap-4 px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"><Landmark className="h-5 w-5" /></span>
            <span className="leading-tight">
              <span className="block font-serif text-lg font-bold tracking-tight sm:text-xl">PolictsAnalysis <span className="text-emerald-800 dark:text-emerald-400">Brasil</span></span>
              <span className="hidden text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400 sm:block">Análise da cobertura do Governo Brasileiro</span>
            </span>
          </a>
          <nav className="ml-6 hidden items-center gap-5 text-[13px] font-semibold text-slate-500 lg:flex dark:text-slate-400" aria-label="Seções da página">
            <a href="#aprovacao" className="transition hover:text-slate-900 dark:hover:text-white">Aprovação</a>
            <a href="#metodologia" className="transition hover:text-slate-900 dark:hover:text-white">Metodologia</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-500 md:inline-flex dark:border-slate-700 dark:text-slate-400">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-emerald-600" /> Atualização diária · 12h (Brasília)
            </span>
            <button
              onClick={() => void runSync(true)}
              disabled={syncState === "loading"}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncState === "loading" ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
            <button onClick={() => setDark(d => !d)} aria-label="Alternar modo escuro" className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        <section className="border-b-2 border-slate-900 pb-6 dark:border-slate-100">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-800 dark:text-emerald-400">
            <Activity className="h-3.5 w-3.5" /> Painel de cobertura · Governo Brasileiro
          </p>
          <h2 className="mt-2 max-w-3xl font-serif text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white">O governo na cobertura da imprensa, medido todos os dias</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
            Executivo, Congresso, Judiciário, economia e segurança nas manchetes dos veículos de imprensa — com um modelo de aprovação e avaliação ancorado na AtlasIntel e movido dia a dia pelo saldo dessas notícias.
          </p>
          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Matérias analisadas</dt><dd className="mt-0.5 font-serif text-xl font-bold text-slate-900 dark:text-white">{fmtFull(counts.articles)}</dd></div>
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Veículos de imprensa</dt><dd className="mt-0.5 font-serif text-xl font-bold text-slate-900 dark:text-white">{counts.outlets}</dd></div>
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Cobertura até</dt><dd className="mt-0.5 font-serif text-xl font-bold text-slate-900 dark:text-white">{new Date(counts.latest).toLocaleDateString("pt-BR", { timeZone: BRASILIA, day: "2-digit", month: "short", year: "numeric" })}</dd></div>
            <div><dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Fontes</dt><dd className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200"><ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" /> Somente imprensa</dd></div>
          </dl>
        </section>

        <ApprovalModel articles={corpus} reference={reference} />

        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {powers.map(p => (
            <div key={p.name} className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: p.color + "18", color: p.color }}>{p.icon}</div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">{p.name}</p>
                <p className="truncate text-[10px] text-slate-400">{p.who}</p>
              </div>
            </div>
          ))}
        </div>

        <AutomationCard
          lastSync={lastSync}
          coverageThrough={COVERAGE_THROUGH}
          syncState={syncState}
          syncMessage={syncMessage}
          addedToday={addedToday}
          totalLive={Math.max(0, counts.articles - ARTICLES.length)}
          onRefresh={() => void runSync(true)}
        />

        <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span>Fontes exclusivamente jornalísticas ({counts.outlets} veículos): contas de políticos, influenciadores e páginas pessoais estão fora do corpus. Manchetes e links são reais; engajamento e alcance são estimativas modeladas.</span>
        </p>

        <footer id="metodologia" className="scroll-mt-24 border-t-2 border-slate-900 pt-6 dark:border-slate-100">
          <div className="grid gap-6 pb-8 md:grid-cols-3">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400"><BookOpenText className="h-3.5 w-3.5" /> Metodologia</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">A aprovação é ancorada somente na AtlasIntel/Bloomberg (25–29/11/2026) e movida pelo saldo diário das notícias. O histórico de 30/11 a 11/12/2026 e suas matérias estão vinculados no bloco de aprovação, recolhidos por padrão.</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Fontes</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{counts.articles} matérias de {counts.outlets} veículos de imprensa, entre {new Date(DATASET_START).toLocaleDateString("pt-BR", { timeZone: BRASILIA })} e {new Date(counts.latest).toLocaleDateString("pt-BR", { timeZone: BRASILIA })}. Coleta automática diária às 12h (Brasília) via RSS.</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Limitações</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Tom classificado por palavras-chave da manchete; engajamento e alcance estimados, não métricas oficiais. O modelo é uma estimativa editorial, não uma medição contínua da opinião pública.</p>
            </div>
          </div>
          <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 py-4 text-[11px] text-slate-400 sm:flex-row dark:border-slate-800">
            <p className="font-serif text-sm font-bold text-slate-700 dark:text-slate-200">PolictsAnalysis Brasil</p>
            <p className="inline-flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5" /> Análise de cobertura jornalística do Governo Brasileiro</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
