import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Moon, Sun, Landmark, Activity, Building2, Scale, Gavel, ExternalLink,
  ShieldCheck, MessageSquare, Heart, Eye, Smile, TrendingUp, Sparkles, Radio,
  RefreshCw, ChevronDown, Database, BarChart3, BookOpenText,
} from "lucide-react";
import {
  ARTICLES, DATASET_NOW, DATASET_START, aggregateTimeSeries, fmt, fmtFull, pctChange, topicColor,
  TONE_COLORS, OUTLETS, type Article,
} from "./lib/data";
import { KpiCard } from "./components/KpiCard";
import { ChartCard, VolumeChart, SentimentDonut, TopicBarChart, OutletChart, SentimentTrendChart } from "./components/Charts";
import { DataTable } from "./components/DataTable";
import { FilterBar, RANGE_DAYS, emptyFilters, countFilters, type FilterState, type RangeKey } from "./components/Filters";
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

function applySegments(posts: Article[], f: FilterState) {
  return posts.filter(p =>
    (f.topics.size === 0 || f.topics.has(p.topic)) &&
    (f.tones.size === 0 || f.tones.has(p.tone)) &&
    (f.outlets.size === 0 || f.outlets.has(p.author)) &&
    (f.regions.size === 0 || f.regions.has(p.region))
  );
}

/* ---------------- Dashboard ---------------- */
function Dashboard({ articles, reference, dark, accent, newIds }: {
  articles: Article[]; reference: number; dark: boolean; accent: string; newIds: Set<string>;
}) {
  const [range, setRange] = useState<RangeKey>("180d");
  const [filters, setFilters] = useState<FilterState>(emptyFilters());
  const [search, setSearch] = useState("");

  const days = RANGE_DAYS[range];
  const cutoff = reference - days * DAY;
  const prevCutoff = cutoff - days * DAY;

  const filtered = useMemo(() => applySegments(articles.filter(p => p.timestamp >= cutoff), filters), [articles, cutoff, filters]);
  const prevFiltered = useMemo(() => applySegments(articles.filter(p => p.timestamp >= prevCutoff && p.timestamp < cutoff), filters), [articles, prevCutoff, cutoff, filters]);
  const timeSeries = useMemo(() => aggregateTimeSeries(filtered, days, reference), [filtered, days, reference]);

  const kpis = useMemo(() => {
    const sum = (arr: Article[], k: "engagement" | "views") => arr.reduce((s, p) => s + p[k], 0);
    const avgTone = (arr: Article[]) => arr.length ? arr.reduce((s, p) => s + p.toneScore, 0) / arr.length : 0;
    const curr = { articles: filtered.length, outlets: new Set(filtered.map(p => p.author)).size, engagement: sum(filtered, "engagement"), reach: sum(filtered, "views"), tone: avgTone(filtered) };
    const prev = { engagement: sum(prevFiltered, "engagement"), reach: sum(prevFiltered, "views"), tone: avgTone(prevFiltered) };
    return { curr, deltas: { articles: pctChange(curr.articles, prevFiltered.length), engagement: pctChange(curr.engagement, prev.engagement), reach: pctChange(curr.reach, prev.reach), tone: curr.tone - prev.tone } };
  }, [filtered, prevFiltered]);

  const spark = (key: "posts" | "engagement" | "reach" | "avgSentiment") => timeSeries.map(d => d[key]);

  const outletStats = useMemo(() => {
    const map = new Map<string, { name: string; count: number; engagement: number }>();
    filtered.forEach(p => {
      const cur = map.get(p.author) ?? { name: p.author, count: 0, engagement: 0 };
      cur.count++; cur.engagement += p.engagement;
      map.set(p.author, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.engagement - a.engagement);
  }, [filtered]);

  const topStories = useMemo(() => [...filtered].sort((a, b) => b.engagement - a.engagement).slice(0, 5), [filtered]);
  const latest = useMemo(() => [...filtered].sort((a, b) => b.timestamp - a.timestamp).slice(0, 6), [filtered]);

  const insights = useMemo(() => {
    if (!filtered.length) return [];
    const byTopic = new Map<string, { n: number; tone: number; eng: number }>();
    filtered.forEach(p => {
      const c = byTopic.get(p.topic) ?? { n: 0, tone: 0, eng: 0 };
      c.n++; c.tone += p.toneScore; c.eng += p.engagement;
      byTopic.set(p.topic, c);
    });
    const topics = Array.from(byTopic.entries()).map(([t, v]) => ({ t, n: v.n, avg: v.tone / v.n, eng: v.eng })).sort((a, b) => b.n - a.n);
    const mostNeg = [...topics].sort((a, b) => a.avg - b.avg)[0];
    const topOutlet = outletStats[0];
    const list: { title: string; body: string }[] = [];
    if (topics[0]) list.push({ title: `${topics[0].t} concentra a cobertura`, body: `${topics[0].n} de ${filtered.length} matérias no período (${Math.round(topics[0].n / filtered.length * 100)}%) e ${fmt(topics[0].eng)} de engajamento estimado.` });
    if (mostNeg) list.push({ title: `Tom mais crítico: ${mostNeg.t}`, body: `Tom médio das manchetes ${mostNeg.avg.toFixed(2)} (escala −1 a +1). Classificação automática por palavras, não a linha editorial do veículo.` });
    if (topOutlet) list.push({ title: `${topOutlet.name} lidera o alcance`, body: `${topOutlet.count} matérias no recorte, com ${fmt(topOutlet.engagement)} de engajamento estimado. Apenas veículos de imprensa entram na conta.` });
    return list;
  }, [filtered, outletStats]);

  const activeFilterCount = countFilters(filters);
  const rangeLabel = `${new Date(cutoff).toLocaleDateString("pt-BR", { timeZone: BRASILIA, day: "2-digit", month: "short" })} — ${new Date(reference).toLocaleDateString("pt-BR", { timeZone: BRASILIA, day: "2-digit", month: "short", year: "numeric" })}`;

  const topicChips = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach(p => map.set(p.topic, (map.get(p.topic) ?? 0) + 1));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const exportCsv = () => {
    const rows = [
      ["data", "veiculo", "assunto", "tema", "tom", "tom_score", "regiao", "url", "curtidas", "reposts", "respostas", "alcance_estimado", "engajamento_estimado", "manchete"].join(","),
      ...filtered.map(p => [new Date(p.timestamp).toISOString(), `"${p.author}"`, p.subject, `"${p.topic}"`, p.tone, p.toneScore, `"${p.region}"`, p.url ?? "", p.likes, p.reposts, p.replies, p.views, p.engagement, `"${p.text.replace(/"/g, '""')}"`].join(",")),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `politicsanalysis-governo-${range}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div id="cobertura" className="scroll-mt-24 border-b border-slate-200 pb-3 dark:border-slate-800">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400"><BarChart3 className="h-3.5 w-3.5" /> Cobertura da imprensa</p>
        <h3 className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-900 dark:text-white">Indicadores do recorte</h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Volume, tom e repercussão das manchetes. As matérias individuais ficam recolhidas na base de dados, ao final da página.</p>
      </div>
      <FilterBar range={range} setRange={setRange} filters={filters} setFilters={setFilters} activeCount={activeFilterCount} onReset={() => { setFilters(emptyFilters()); setSearch(""); }} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Matérias analisadas" value={kpis.curr.articles} format={n => fmtFull(n)} delta={kpis.deltas.articles} spark={spark("posts")} color={accent} icon={<MessageSquare className="h-5 w-5" />} />
        <KpiCard label="Engajamento estimado" value={kpis.curr.engagement} format={fmt} delta={kpis.deltas.engagement} spark={spark("engagement")} color="#0d9488" icon={<Heart className="h-5 w-5" />} />
        <KpiCard label="Alcance estimado" value={kpis.curr.reach} format={fmt} delta={kpis.deltas.reach} spark={spark("reach")} color="#2563eb" icon={<Eye className="h-5 w-5" />} />
        <KpiCard label="Tom médio das manchetes" value={kpis.curr.tone} format={n => (n > 0 ? "+" : "") + n.toFixed(2)} delta={kpis.deltas.tone * 100} deltaLabel="pontos vs. período anterior" spark={spark("avgSentiment")} color="#d97706" icon={<Smile className="h-5 w-5" />} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartCard title="Cobertura ao longo do tempo" subtitle="Matérias publicadas (eixo esquerdo) e engajamento estimado (eixo direito)" action={<span className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: accent }}>{range.toUpperCase()} · {rangeLabel}</span>}>
            <VolumeChart data={timeSeries} dark={dark} />
          </ChartCard>
        </div>
        <ChartCard title="Tom das manchetes" subtitle="Classificação automática das palavras da manchete">
          <SentimentDonut posts={filtered} dark={dark} />
        </ChartCard>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold tracking-tight">Leituras automáticas</h3>
          <span className="text-[11px] font-medium text-slate-400">calculadas a partir da seleção atual · somente imprensa</span>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {insights.map((ins, i) => (
            <div key={i} className="border-l-2 border-emerald-700 bg-slate-50 p-4 dark:border-emerald-500 dark:bg-slate-800/50">
              <p className="text-xs font-bold text-slate-900 dark:text-white">{ins.title}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{ins.body}</p>
            </div>
          ))}
          {insights.length === 0 && <p className="text-sm text-slate-400">Sem matérias nesta seleção — amplie o período ou limpe os filtros.</p>}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="Cobertura por tema" subtitle="Engajamento estimado por tema · passe o mouse">
          <TopicBarChart posts={filtered} dark={dark} />
        </ChartCard>
        <div className="space-y-4">
          <ChartCard title="Matérias por veículo" subtitle="Número de reportagens no recorte selecionado">
            <OutletChart posts={filtered} dark={dark} />
          </ChartCard>
          <ChartCard title="Tom médio no tempo" subtitle="Média diária/semanal das manchetes e contagens">
            <SentimentTrendChart data={timeSeries} dark={dark} />
          </ChartCard>
        </div>
        <div className="space-y-4 lg:col-span-2 xl:col-span-1">
          <ChartCard title="Veículos no recorte" subtitle="Participação no total de matérias">
            <div className="space-y-3">
              {outletStats.slice(0, 7).map(o => {
                const outlet = Object.values(OUTLETS).find(x => x.name === o.name);
                const max = outletStats[0]?.count || 1;
                return (
                  <div key={o.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200"><span className="h-2 w-2 rounded-full" style={{ background: outlet?.color }} />{o.name}</span>
                      <span className="font-mono text-[11px] text-slate-400">{o.count} matérias · {fmt(o.engagement)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(5, (o.count / max) * 100)}%`, background: outlet?.color ?? accent }} />
                    </div>
                  </div>
                );
              })}
              {outletStats.length === 0 && <p className="text-xs text-slate-400">Nenhum veículo nesta seleção.</p>}
            </div>
          </ChartCard>

          <details className="group rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-white">Manchetes em destaque</span>
                <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">Recolhido por padrão · expanda para ver as matérias</span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-4 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
          <ChartCard title="Manchetes com mais repercussão" subtitle="Engajamento estimado · link para a matéria original">
            <div className="space-y-3">
              {topStories.map((p, i) => (
                <a key={p.id} href={p.url ?? Object.values(OUTLETS).find(o => o.name === p.author)?.url} target="_blank" rel="noopener noreferrer" className="group flex gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800">
                  <span className="w-4 pt-0.5 text-center text-xs font-bold text-slate-300 dark:text-slate-600">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-xs font-semibold leading-snug text-slate-800 group-hover:text-emerald-700 dark:text-slate-200 dark:group-hover:text-emerald-400">{p.text}</p>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                      <span className="font-bold" style={{ color: Object.values(OUTLETS).find(o => o.name === p.author)?.color }}>{p.author}</span>
                      <span>{new Date(p.timestamp).toLocaleDateString("pt-BR", { timeZone: BRASILIA, day: "2-digit", month: "short" })}</span>
                      <span>· {fmt(p.engagement)} interações</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </div>
                  </div>
                </a>
              ))}
              {topStories.length === 0 && <p className="text-xs text-slate-400">Nenhuma matéria nesta seleção.</p>}
            </div>
          </ChartCard>

          <ChartCard title="Últimas publicações" subtitle="Reportagens mais recentes dos veículos" action={<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"><Radio className="h-2.5 w-2.5" /> REAL</span>}>
            <div className="space-y-3">
              {latest.map(p => (
                <a key={p.id} href={p.url ?? Object.values(OUTLETS).find(o => o.name === p.author)?.url} target="_blank" rel="noopener noreferrer" className="group flex gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0 dark:border-slate-800">
                  <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ background: topicColor(p.topic) }}>
                    {p.author.slice(0, 2).toUpperCase()}
                    {newIds.has(p.id) && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500 dark:border-slate-900" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                      <span className="font-bold text-slate-900 dark:text-white">{p.author}</span>
                      <span className="text-slate-400">{new Date(p.timestamp).toLocaleDateString("pt-BR", { timeZone: BRASILIA, day: "2-digit", month: "short" })}</span>
                      <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold" style={{ background: TONE_COLORS[p.tone] + "1a", color: TONE_COLORS[p.tone] }}>{p.tone}</span>
                      {newIds.has(p.id) && <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white">NOVA</span>}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200">{p.text}</p>
                  </div>
                </a>
              ))}
            </div>
          </ChartCard>
            </div>
          </details>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-3 text-sm font-bold tracking-tight">Frentes do governo cobertas no recorte</h3>
        <div className="flex flex-wrap gap-2">
          {topicChips.map(([t, n]) => (
            <button key={t} onClick={() => setFilters({ ...filters, topics: new Set([t]) })} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/30">
              <span className="h-2 w-2 rounded-full" style={{ background: topicColor(t) }} />{t}<span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">{n}</span>
            </button>
          ))}
        </div>
      </section>

      <details id="base-de-dados" className="group scroll-mt-24">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 [&::-webkit-details-marker]:hidden dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
          <span className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"><Database className="h-4 w-4" /></span>
            <span>
              <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-white">Base de matérias</span>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{fmtFull(filtered.length)} reportagens no recorte atual · recolhida por padrão, expanda para consultar, buscar e exportar</span>
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3">
          <DataTable posts={filtered} search={search} setSearch={setSearch} onExport={exportCsv} title="Reportagens sobre o Governo Brasileiro" />
        </div>
      </details>
    </div>
  );
}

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
            <a href="#cobertura" className="transition hover:text-slate-900 dark:hover:text-white">Cobertura</a>
            <a href="#base-de-dados" className="transition hover:text-slate-900 dark:hover:text-white">Base de dados</a>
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

        <Dashboard articles={corpus} reference={reference} dark={dark} accent="#047857" newIds={newIds} />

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
