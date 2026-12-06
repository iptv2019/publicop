import type { Article, Region, Subject, Tone } from "./data";
import { OUTLETS } from "./data";

/* ------------------------------------------------------------------
   Automação — Opção A
   Pipeline diário às 12h (America/Sao_Paulo = 15:00 UTC):
   RSS dos veículos → normalização → dedupe → classificação → JSON → build
   O script scripts/ingest.mjs roda no GitHub Actions.
   O painel também tenta atualizar no navegador (fontes com CORS aberto).
------------------------------------------------------------------- */

export interface SourceFeed {
  name: string;
  handle: string;
  color: string;
  section: string;
  feed: string;
  url: string;
}

export const SOURCES: SourceFeed[] = [
  { name: "g1", handle: "@g1", color: "#c4170c", section: "Política", feed: "https://g1.globo.com/rss/g1/politica/", url: "https://g1.globo.com/politica/" },
  { name: "g1", handle: "@g1", color: "#c4170c", section: "Economia", feed: "https://g1.globo.com/rss/g1/economia/", url: "https://g1.globo.com/economia/" },
  { name: "Folha de S.Paulo", handle: "@folha", color: "#0b5fa5", section: "Poder", feed: "https://feeds.folha.uol.com.br/poder/rss.xml", url: "https://www1.folha.uol.com.br/poder/" },
  { name: "O Globo", handle: "@OGlobo", color: "#0b3d6b", section: "Política", feed: "https://oglobo.globo.com/rss/oglobo/politica/", url: "https://oglobo.globo.com/politica/" },
  { name: "Estadão", handle: "@Estadao", color: "#1d4ed8", section: "Política", feed: "https://www.estadao.com.br/arc/outboundfeeds/rss/?outputType=xml", url: "https://www.estadao.com.br/politica/" },
  { name: "CartaCapital", handle: "@cartacapital", color: "#0f172a", section: "Política", feed: "https://www.cartacapital.com.br/feed/", url: "https://www.cartacapital.com.br/politica/" },
  { name: "Valor Econômico", handle: "@valor", color: "#14532d", section: "Política", feed: "https://valor.globo.com/rss/valor/politica/", url: "https://valor.globo.com/politica/" },
  { name: "Metrópoles", handle: "@Metropoles", color: "#b91c1c", section: "Política", feed: "https://www.metropoles.com/feed", url: "https://www.metropoles.com/politica" },
  { name: "Poder360", handle: "@poder360", color: "#334155", section: "Poder", feed: "https://www.poder360.com.br/feed/", url: "https://www.poder360.com.br/poder/" },
  { name: "CNN Brasil", handle: "@CNNBrasil", color: "#9f1239", section: "Política", feed: "https://www.cnnbrasil.com.br/feed/", url: "https://www.cnnbrasil.com.br/politica/" },
  { name: "Jornal de Brasília", handle: "@JornalDeBrasilia", color: "#64748b", section: "Brasil", feed: "https://www.jornaldebrasilia.com.br/feed/", url: "https://jornaldebrasilia.com.br/noticias/brasil/" },
  { name: "Exame", handle: "@exame", color: "#7c3aed", section: "Economia", feed: "https://exame.com/feed/", url: "https://exame.com/economia/" },
];

/** 12h em Brasília (UTC-3, sem horário de verão desde 2019) = 15:00 UTC. */
export const REFRESH_HOUR_BRASILIA = 12;
export const REFRESH_CRON_UTC = "0 15 * * *";

export function lastNoon(now = new Date()): Date {
  const brt = new Date(now.getTime() - 3 * 3600 * 1000);
  const d = new Date(Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate(), 12, 0, 0));
  if (d.getTime() > brt.getTime()) d.setUTCDate(d.getUTCDate() - 1);
  return new Date(d.getTime() + 3 * 3600 * 1000);
}
export function nextNoon(now = new Date()): Date {
  const brt = new Date(now.getTime() - 3 * 3600 * 1000);
  const d = new Date(Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate(), 12, 0, 0));
  if (d.getTime() <= brt.getTime()) d.setUTCDate(d.getUTCDate() + 1);
  return new Date(d.getTime() + 3 * 3600 * 1000);
}

const GOV_KEYWORDS = [
  "governo", "lula", "bolsonaro", "flávio", "flavio", "congresso", "senado", "senador", "câmara", "deputado",
  "stf", "supremo", "ministro", "ministério", "política", "eleição", "eleições", "orçamento", "fiscal", "economia",
  "inflação", "banco central", "selic", "reforma", "emenda", "planalto", "partido", "pgr", "polícia federal",
  "desmatamento", "amazônia", "cop30", "cop31", "tributária", "pib", "dólar", "previdência", "segurança pública",
  "saúde", "educação", "itamaraty", "imposto", "receita", "tcu", "tse", "moraes", "dino", "alcolumbre",
];


const BLOCK_KEYWORDS = ["futebol","flamengo","corinthians","palmeiras","campeonato","seleção brasileira","novela","bbb","celebridade","horóscopo","receita de","como fazer","carimbo na carne","loteria","mega-sena","bbb","big brother","série","streaming","culinária","receitas","trânsito","previsão do tempo"];

const TOPIC_RULES: { topic: string; words: string[] }[] = [
  { topic: "Justiça & STF", words: ["stf", "supremo", "moraes", "dino", "ministro do supremo", "inquérito", "prisão", "passaporte", "emenda", "dosimetria", "8 de janeiro", "8/1"] },
  { topic: "Economia & Orçamento", words: ["economia", "pib", "inflação", "ipca", "selic", "juros", "dólar", "orçamento", "fiscal", "déficit", "superávit", "tributária", "imposto", "receita", "banco central", "mercado"] },
  { topic: "Congresso & Votações", words: ["congresso", "senado", "câmara", "votação", "projeto", "pec", "plp", "relator", "pauta", "escala 6x1", "6x1", "medida provisória"] },
  { topic: "Governo & Ministérios", words: ["lula", "planalto", "ministério", "ministros", "governo", "reforma ministerial", "fazenda", "casa civil", "abin"] },
  { topic: "Eleições 2026", words: ["eleição", "eleições", "2026", "datafolha", "quaest", "pesquisa", "candidat", "voto", "campanha"] },
  { topic: "Meio Ambiente & Amazônia", words: ["amazônia", "desmatamento", "cop30", "cop31", "clima", "incêndio", "queimada", "ibama", "madeira"] },
  { topic: "Relações Exteriores", words: ["itamaraty", "eua", "estados unidos", "trump", "china", "brics", "diploma", "exterior", "cop", "ue", "mercosul"] },
  { topic: "Segurança Pública", words: ["segurança", "polícia", "facção", "crime", "violência", "intervenção"] },
  { topic: "Saúde & SUS", words: ["saúde", "sus", "dengue", "vacina", "hospital", "medicamento"] },
  { topic: "Educação", words: ["educação", "escola", "professor", "universidade", "mec", "ensino"] },
];

export function classifyTopic(text: string): string {
  const t = text.toLowerCase();
  let best = { topic: "Congresso & Votações", score: 0 };
  for (const rule of TOPIC_RULES) {
    const score = rule.words.reduce((s, w) => s + (t.includes(w) ? 1 : 0), 0);
    if (score > best.score) best = { topic: rule.topic, score };
  }
  return best.topic;
}

export function classifySubject(text: string): Subject {
  const t = text.toLowerCase();
  if (t.includes("flávio") || t.includes("flavio")) return "Flávio Bolsonaro";
  if (t.includes("lula") || t.includes("planalto") || t.includes("governo")) return "Lula";
  return "Brasil";
}

const NEG = ["crise", "queda", "cai", "investig", "suspeit", "denúnc", "escândalo", "derrota", "risco", "problema", "aumenta", "alta", "piora", "crític", "contra", "barr", "suspens", "restri", "fuga", "foragido", "preso", "condenad", "réu", "acima da meta", "déficit"];
const POS = ["avança", "aprova", "acordo", "recorde", "cresce", "melhora", "reduz", "libera", "anuncia", "vitória", "apoio", "defende", "confirma", "sucesso", "menor", "conquista", "investimento"];

export function classifyTone(headline: string): { tone: Tone; toneScore: number } {
  const t = headline.toLowerCase();
  const neg = NEG.filter(w => t.includes(w)).length;
  const pos = POS.filter(w => t.includes(w)).length;
  const diff = pos - neg;
  let tone: Tone = "Neutro";
  if (neg > 0 && pos > 0 && Math.abs(diff) <= 1) tone = "Misto";
  else if (diff >= 2) tone = "Positivo";
  else if (diff <= -1) tone = "Negativo";
  return { tone, toneScore: Math.round(Math.max(-0.9, Math.min(0.9, (diff / Math.max(2, pos + neg)) * 0.9)) * 100) / 100 };
}

export function isGovernmentNews(title: string, _description = ""): boolean {
  const t = title.toLowerCase();
  if (BLOCK_KEYWORDS.some(k => t.includes(k))) return false;
  return GOV_KEYWORDS.some(k => t.includes(k));
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967295;
}
const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

export function makeArticle(input: { title: string; link: string; date: string; sourceName: string; description?: string }): Article {
  const outlet = OUTLETS[input.sourceName] ?? Object.values(OUTLETS).find(o => o.name === input.sourceName);
  const { tone, toneScore } = classifyTone(input.title);
  const topic = classifyTopic(`${input.title} ${input.description ?? ""}`);
  const r1 = hash(input.title + input.link);
  const r2 = hash(input.link + "rep");
  const r3 = hash(input.title + "views");
  const followers = outlet?.followers ?? 250000;
  const reachFactor = followers / 3000000 + 0.6;
  const likes = Math.floor(Math.pow(r1, 2.1) * 26000 * reachFactor + r1 * 500);
  const reposts = Math.floor(likes * (0.18 + r2 * 0.5));
  const replies = Math.floor(likes * (0.08 + r3 * 0.35));
  const quotes = Math.floor(likes * (0.03 + r2 * 0.12));
  const views = Math.floor(likes * (28 + r3 * 70) + followers * (0.04 + r1 * 0.18));
  const subject = classifySubject(input.title);
  return {
    id: `live-${normalize(input.link).slice(-48)}`,
    timestamp: new Date(input.date).getTime(),
    author: outlet?.name ?? input.sourceName,
    handle: outlet?.handle ?? "",
    verified: true,
    followers,
    text: input.title.trim(),
    summary: (input.description ?? "").replace(/<[^>]+>/g, "").trim().slice(0, 220),
    url: input.link,
    topic,
    tone,
    toneScore,
    region: "Nacional" as Region,
    subject,
    sourceType: "Veículo de imprensa" as const,
    likes, reposts, replies, quotes, views,
    engagement: likes + reposts + replies + quotes,
    hashtags: subject === "Lula" ? ["#Lula", "#GovernoFederal"] : subject === "Flávio Bolsonaro" ? ["#FlávioBolsonaro", "#STF"] : ["#Política", "#Brasil"],
  };
}

export function mergeArticles(base: Article[], incoming: Article[]): Article[] {
  const seen = new Set<string>();
  const normalizedBase = new Set(base.map(a => normalize(a.text)));
  const out: Article[] = [];
  for (const a of [...incoming, ...base]) {
    const key = normalize(a.text);
    if (seen.has(key) || !a.text) continue;
    if (incoming.includes(a) && normalizedBase.has(key)) continue;
    seen.add(key);
    out.push(a);
  }
  return out.sort((a, b) => b.timestamp - a.timestamp);
}

const CACHE_KEY = "pa-brasil-live-v1";
export interface SyncRecord {
  at: number;
  fetched: number;
  added: number;
  sources: number;
  errors: string[];
  items: Article[];
}
export function loadCache(): SyncRecord | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SyncRecord;
    if (!Array.isArray(parsed.items)) return null;
    return parsed;
  } catch { return null; }
}
export function saveCache(rec: SyncRecord) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(rec)); } catch { /* quota */ }
}

const PROXIES = [
  (u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  (u: string) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
];

async function fetchXml(url: string, signal: AbortSignal): Promise<string | null> {
  for (const make of PROXIES) {
    try {
      const res = await fetch(make(url), { signal });
      if (!res.ok) continue;
      const text = await res.text();
      if (text && (text.includes("<rss") || text.includes("<feed") || text.includes("<item"))) return text;
    } catch { /* try next proxy */ }
  }
  return null;
}

function parseXml(xml: string, _source: SourceFeed): { title: string; link: string; date: string; description: string }[] {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const nodes = Array.from(doc.querySelectorAll("item, entry"));
  return nodes.map(node => {
    const get = (sel: string) => node.querySelector(sel)?.textContent?.trim() ?? "";
    const linkEl = node.querySelector("link");
    const link = linkEl?.getAttribute("href") || linkEl?.textContent || get("guid");
    const rawDate = get("pubDate") || get("published") || get("updated") || get("dc\\:date") || get("date");
    const guid = get("guid");
    const date = rawDate || (guid.length === 12 ? `${guid.slice(0,4)}-${guid.slice(4,6)}-${guid.slice(6,8)}T${guid.slice(8,10)}:${guid.slice(10,12)}:00-03:00` : new Date().toISOString());
    return { title: get("title"), link, date, description: get("description") || get("summary") || get("content") };
  }).filter(x => x.title && x.link);
}

/** Busca agora, nos feeds dos veículos, apenas notícias do governo. */
export async function refreshFromFeeds(): Promise<SyncRecord> {
  const started = Date.now();
  const errors: string[] = [];
  const found: Article[] = [];
  let sourcesOk = 0;

  await Promise.all(SOURCES.map(async source => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const xml = await fetchXml(source.feed, controller.signal);
      if (!xml) { errors.push(`${source.name} (${source.section}): feed indisponível`); return; }
      const items = parseXml(xml, source);
      sourcesOk++;
      for (const item of items.slice(0, 25)) {
        const d = new Date(item.date);
        if (isNaN(d.getTime())) continue;
        if (!isGovernmentNews(item.title, item.description)) continue;
        // aceita apenas os últimos 45 dias para não misturar arquivo antigo
        if (Date.now() - d.getTime() > 45 * 86400000) continue;
        found.push(makeArticle({ ...item, date: d.toISOString(), sourceName: source.name }));
      }
    } catch (e) {
      errors.push(`${source.name} (${source.section}): ${(e as Error).name === "AbortError" ? "tempo esgotado" : "falha de rede"}`);
    } finally {
      clearTimeout(timer);
    }
  }));

  const record: SyncRecord = { at: started, fetched: found.length, added: found.length, sources: sourcesOk, errors, items: found };
  return record;
}
