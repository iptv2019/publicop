#!/usr/bin/env node
/**
 * PolictsAnalysis Brasil — ingestão diária (Opção A)
 * Agenda: 12:00 America/Sao_Paulo = 15:00 UTC (cron: 0 15 * * *).
 *
 * Lê feeds RSS de veículos de imprensa, filtra notícias do governo brasileiro,
 * remove duplicatas, classifica tema/assunto/tom, estima engajamento e grava
 * src/data/feed.json (importado pelo painel no build).
 *
 * Uso: node scripts/ingest.mjs [--dry-run]
 */
import { writeFile, readFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const FEED_PATH = path.resolve("src/data/feed.json");
const MAX_ITEMS = 400;

const SOURCES = [
  { name: "g1", handle: "@g1", section: "Política", feed: "https://g1.globo.com/rss/g1/politica/" },
  { name: "g1", handle: "@g1", section: "Economia", feed: "https://g1.globo.com/rss/g1/economia/" },
  { name: "Folha de S.Paulo", handle: "@folha", section: "Poder", feed: "https://feeds.folha.uol.com.br/poder/rss.xml" },
  { name: "O Globo", handle: "@OGlobo", section: "Política", feed: "https://oglobo.globo.com/rss/oglobo/politica/" },
  { name: "Estadão", handle: "@Estadao", section: "Política", feed: "https://www.estadao.com.br/arc/outboundfeeds/rss/?outputType=xml" },
  { name: "CartaCapital", handle: "@cartacapital", section: "Política", feed: "https://www.cartacapital.com.br/feed/" },
  { name: "Valor Econômico", handle: "@valor", section: "Política", feed: "https://valor.globo.com/rss/valor/politica/" },
  { name: "Metrópoles", handle: "@Metropoles", section: "Política", feed: "https://www.metropoles.com/feed" },
  { name: "Poder360", handle: "@poder360", section: "Poder", feed: "https://www.poder360.com.br/feed/" },
  { name: "CNN Brasil", handle: "@CNNBrasil", section: "Política", feed: "https://www.cnnbrasil.com.br/feed/" },
  { name: "Jornal de Brasília", handle: "@JornalDeBrasilia", section: "Brasil", feed: "https://www.jornaldebrasilia.com.br/feed/" },
  { name: "Exame", handle: "@exame", section: "Economia", feed: "https://exame.com/feed/" },
];

const OUTLET_META = {
  "g1": { color: "#c4170c", followers: 8900000 },
  "Folha de S.Paulo": { color: "#0b5fa5", followers: 3400000 },
  "Estadão": { color: "#1d4ed8", followers: 2900000 },
  "UOL": { color: "#e67e22", followers: 2600000 },
  "Gazeta do Povo": { color: "#0f766e", followers: 980000 },
  "Metrópoles": { color: "#b91c1c", followers: 1800000 },
  "Poder360": { color: "#334155", followers: 420000 },
  "CNN Brasil": { color: "#9f1239", followers: 2100000 },
  "Exame": { color: "#7c3aed", followers: 1200000 },
  "O Globo": { color: "#0b3d6b", followers: 4200000 },
  "Valor Econômico": { color: "#14532d", followers: 1100000 },
  "Jornal de Brasília": { color: "#64748b", followers: 320000 },
  "CartaCapital": { color: "#0f172a", followers: 760000 },
};

const GOV_KEYWORDS = ["governo","lula","bolsonaro","flávio","flavio","congresso","senado","senador","câmara","deputado","stf","supremo","ministro","ministério","política","eleição","eleições","orçamento","fiscal","economia","inflação","banco central","selic","reforma","emenda","planalto","partido","pgr","polícia federal","desmatamento","amazônia","cop30","cop31","tributária","pib","dólar","previdência","segurança pública","saúde","educação","itamaraty","imposto","receita","tcu","tse","moraes","dino","alcolumbre"];


const BLOCK_KEYWORDS = ["futebol","flamengo","corinthians","palmeiras","campeonato","seleção brasileira","novela","bbb","celebridade","horóscopo","receita de","como fazer","carimbo na carne","loteria","mega-sena","bbb","big brother","série","streaming","culinária","receitas","trânsito","previsão do tempo"];

const TOPIC_RULES = [
  ["Justiça & STF", ["stf","supremo","moraes","dino","inquérito","prisão","passaporte","dosimetria","8 de janeiro","8/1"]],
  ["Economia & Orçamento", ["economia","pib","inflação","ipca","selic","juros","dólar","orçamento","fiscal","déficit","superávit","tributária","imposto","receita","banco central","mercado"]],
  ["Congresso & Votações", ["congresso","senado","câmara","votação","projeto","pec","plp","relator","pauta","6x1"]],
  ["Governo & Ministérios", ["lula","planalto","ministério","ministros","governo","fazenda","casa civil","abin"]],
  ["Eleições 2026", ["eleição","eleições","2026","datafolha","quaest","pesquisa","candidat","voto","campanha"]],
  ["Meio Ambiente & Amazônia", ["amazônia","desmatamento","cop30","cop31","clima","incêndio","queimada","ibama"]],
  ["Relações Exteriores", ["itamaraty","eua","estados unidos","trump","china","brics","diploma","exterior","mercosul"]],
  ["Segurança Pública", ["segurança","polícia","facção","crime","violência","intervenção"]],
  ["Saúde & SUS", ["saúde","sus","dengue","vacina","hospital","medicamento"]],
  ["Educação", ["educação","escola","professor","universidade","mec","ensino"]],
];

const NEG = ["crise","queda","cai","investig","suspeit","denúnc","escândalo","derrota","risco","problema","aumenta","alta","piora","crític","contra","barr","suspens","restri","fuga","foragido","preso","condenad","réu","acima da meta","déficit"];
const POS = ["avança","aprova","acordo","recorde","cresce","melhora","reduz","libera","anuncia","vitória","apoio","defende","confirma","sucesso","menor","conquista","investimento"];

const norm = s => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
const strip = s => (s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#\d+;/g, " ").replace(/\s+/g, " ").trim();
const decode = s => strip(s).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

function pick(re, xml) {
  const m = xml.match(re);
  return m ? decode(m[1]) : "";
}
function parseItems(xml) {
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return blocks.map(block => {
    const title = pick(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i, block);
    let link = pick(/<link[^>]*>([\s\S]*?)<\/link>/i, block);
    if (!link) {
      const href = block.match(/<link[^>]*href=["']([^"']+)["']/i);
      link = href ? href[1] : "";
    }
    const date = pick(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i, block) || pick(/<published[^>]*>([\s\S]*?)<\/published>/i, block) || pick(/<updated[^>]*>([\s\S]*?)<\/updated>/i, block) || pick(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i, block) || pick(/<date[^>]*>([\s\S]*?)<\/date>/i, block) || "";
    const description = pick(/<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i, block) || pick(/<summary[^>]*>([\s\S]*?)<\/summary>/i, block);
    const guid = pick(/<guid[^>]*>([\s\S]*?)<\/guid>/i, block);
    return { title: strip(title), link: strip(link), date: strip(date) || strip(guid), description: strip(description) };
  }).filter(i => i.title && i.link);
}

function parseItemDate(raw) {
  const s = (raw || "").trim();
  if (/^\d{12}$/.test(s)) {
    return new Date(`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}T${s.slice(8,10)}:${s.slice(10,12)}:00-03:00`).getTime();
  }
  if (/^\d{8}$/.test(s)) return new Date(`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}T12:00:00-03:00`).getTime();
  return new Date(s).getTime();
}

function classifyTopic(text) {
  const t = text.toLowerCase();
  let best = ["Congresso & Votações", 0];
  for (const [topic, words] of TOPIC_RULES) {
    const score = words.reduce((s, w) => s + (t.includes(w) ? 1 : 0), 0);
    if (score > best[1]) best = [topic, score];
  }
  return best[0];
}
function classifyTone(headline) {
  const t = headline.toLowerCase();
  const neg = NEG.filter(w => t.includes(w)).length;
  const pos = POS.filter(w => t.includes(w)).length;
  const diff = pos - neg;
  let tone = "Neutro";
  if (neg > 0 && pos > 0 && Math.abs(diff) <= 1) tone = "Misto";
  else if (diff >= 2) tone = "Positivo";
  else if (diff <= -1) tone = "Negativo";
  return { tone, toneScore: Math.round(Math.max(-0.9, Math.min(0.9, (diff / Math.max(2, pos + neg)) * 0.9)) * 100) / 100 };
}
function classifySubject(text) {
  const t = text.toLowerCase();
  if (t.includes("flávio") || t.includes("flavio")) return "Flávio Bolsonaro";
  if (t.includes("lula") || t.includes("planalto") || t.includes("governo")) return "Lula";
  return "Brasil";
}
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967295;
}

function toArticle({ title, link, date, description, sourceName }) {
  const meta = OUTLET_META[sourceName] || { color: "#64748b", followers: 250000 };
  const { tone, toneScore } = classifyTone(title);
  const r1 = hash(title + link), r2 = hash(link + "r"), r3 = hash(title + "v");
  const likes = Math.floor(Math.pow(r1, 2.1) * 26000 * (meta.followers / 3000000 + 0.6) + r1 * 500);
  const reposts = Math.floor(likes * (0.18 + r2 * 0.5));
  const replies = Math.floor(likes * (0.08 + r3 * 0.35));
  const quotes = Math.floor(likes * (0.03 + r2 * 0.12));
  const views = Math.floor(likes * (28 + r3 * 70) + meta.followers * (0.04 + r1 * 0.18));
  const subject = classifySubject(title);
  return {
    id: `live-${norm(link).slice(-48)}`,
    timestamp: new Date(date).getTime(),
    author: sourceName,
    handle: "",
    verified: true,
    followers: meta.followers,
    text: title,
    summary: description.slice(0, 220),
    url: link,
    topic: classifyTopic(`${title} ${description}`),
    tone, toneScore,
    region: "Nacional",
    subject,
    sourceType: "Veículo de imprensa",
    likes, reposts, replies, quotes, views,
    engagement: likes + reposts + replies + quotes,
    hashtags: subject === "Lula" ? ["#Lula", "#GovernoFederal"] : subject === "Flávio Bolsonaro" ? ["#FlávioBolsonaro", "#STF"] : ["#Política", "#Brasil"],
  };
}

async function fetchFeed(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "PolictsAnalysisBot/1.0 (+automated news dashboard)", accept: "application/rss+xml, application/xml, text/xml, */*" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally { clearTimeout(timer); }
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  console.log(`[ingest] início ${new Date().toISOString()} — ${SOURCES.length} feeds`);

  const previous = existsSync(FEED_PATH) ? JSON.parse(await readFile(FEED_PATH, "utf8")) : [];
  const merged = new Map();
  (Array.isArray(previous) ? previous : []).forEach(a => merged.set(norm(a.text), a));

  const errors = [];
  let collected = 0;
  const cutoff = Date.now() - 45 * 86400000;

  // Feeds em paralelo (cada um com timeout próprio) para caber na janela do job.
  const results = await Promise.allSettled(SOURCES.map(async source => {
    const xml = await fetchFeed(source.feed);
    return { source, xml };
  }));

  for (const result of results) {
    if (result.status === "rejected") {
      errors.push(result.reason?.message ?? "falha de rede");
      console.warn(`[ingest] falha de feed: ${result.reason?.message ?? result.reason}`);
      continue;
    }
    const { source, xml } = result.value;
    try {
      const items = parseItems(xml);
      let kept = 0;
      for (const item of items.slice(0, 40)) {
        const t = item.title.toLowerCase();
        if (BLOCK_KEYWORDS.some(k => t.includes(k))) continue;
        if (!GOV_KEYWORDS.some(k => t.includes(k))) continue;
        const ts = parseItemDate(item.date);
        if (isNaN(ts) || ts < cutoff) continue;
        const article = toArticle({ ...item, sourceName: source.name });
        const key = norm(article.text);
        if (!key || merged.has(key)) continue;
        merged.set(key, article);
        kept++; collected++;
      }
      console.log(`[ingest] ${source.name} (${source.section}): ${items.length} itens, ${kept} novos`);
    } catch (e) {
      errors.push(`${source.name} (${source.section}): ${e.message}`);
    }
  }

  const articles = [...merged.values()]
    .filter(a => a && a.text && typeof a.timestamp === "number")
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, MAX_ITEMS);

  const payload = {
    updatedAt: new Date().toISOString(),
    schedule: "0 15 * * * (12:00 America/Sao_Paulo)",
    sources: SOURCES.length,
    outlets: [...new Set(SOURCES.map(s => s.name))],
    errors,
    itemCount: articles.length,
    addedThisRun: collected,
    items: articles,
  };

  if (dryRun) {
    console.log(`[ingest] dry-run: ${articles.length} matérias, ${collected} novas. Nada gravado.`);
    return;
  }
  await mkdir(path.dirname(FEED_PATH), { recursive: true });
  await writeFile(FEED_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`[ingest] ${articles.length} matérias (${collected} novas) → src/data/feed.json`);

  if (process.env.GITHUB_OUTPUT) {
    const { appendFile } = await import("node:fs/promises");
    await appendFile(process.env.GITHUB_OUTPUT, `added=${collected}\nitemCount=${articles.length}\n`);
  }
}

main().catch(err => { console.error("[ingest] erro fatal:", err); process.exit(1); });
