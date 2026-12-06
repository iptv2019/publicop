import type { Article } from "./data";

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
export const BRASILIA = "America/Sao_Paulo";

export function startOfBrasiliaDay(now = Date.now()) {
  const offset = 3 * 3600000;
  return Math.floor((now - offset) / 86400000) * 86400000 + offset;
}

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

const normalize = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

export function mergeArticles(base: Article[], incoming: Article[]): Article[] {
  const titles = new Set<string>();
  const ids = new Set<string>();
  return [...base, ...incoming].filter(article => {
    const title = normalize(article.text);
    if (!title || titles.has(title) || ids.has(article.id)) return false;
    titles.add(title);
    ids.add(article.id);
    return true;
  }).sort((first, second) => second.timestamp - first.timestamp);
}

const CACHE_KEY = "pa-brasil-live-v2";
export interface SyncRecord {
  at: number;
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

export async function refreshFromFeeds(): Promise<SyncRecord> {
  const response = await fetch("/api/news", { cache: "no-store", signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error("A coleta não está disponível no momento.");
  return response.json();
}
