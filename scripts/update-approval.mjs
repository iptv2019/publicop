/**
 * Atualização própria do modelo de aprovação do site.
 *
 * Mesmo método do painel de aprovação, sem depender de sincronização:
 * - O histórico de 30/11 a 11/12/2026 (src/data/approvalHistory.ts) é
 *   travado e nunca é alterado por este script.
 * - Para cada dia posterior, coleta os feeds RSS dos veículos
 *   (scripts/feeds.mjs), filtra as matérias do dia relevantes ao governo,
 *   deduplica, classifica sentimento para o governo (-1/0/+1), peso
 *   (0,5 a 2) e tema, e grava em src/data/approvalLive.json.
 * - Saldo diário S = 10 × média ponderada do sentimento
 *   (Σ sentimento×peso / Σ peso), arredondado a 1 casa, limitado a
 *   [-10, +10]. A matemática da série (âncora + coeficientes) vive em
 *   src/lib/approval.ts.
 * - Entre execuções do mesmo dia (08h, 12h e 23h59 de Brasília) as
 *   matérias acumulam por merge sem duplicar; só o dia corrente é
 *   recalculado. Dias passados ficam travados. Se um dia inteiro passar
 *   sem coleta, ele é registrado explicitamente com saldo 0 e nenhuma
 *   matéria (note: "sem-coleta"), sem mover o modelo.
 *
 * Uso:
 *   node scripts/update-approval.mjs [--dry-run] [--date=YYYY-MM-DD]
 */
import { readFile, writeFile } from "node:fs/promises";
import { collectFeeds } from "./feeds.mjs";

const HISTORY_END = "2026-12-11"; // último dia travado (approvalHistory.ts)
const LIVE_PATH = new URL("../src/data/approvalLive.json", import.meta.url);
const MAX_STORIES_PER_DAY = 20;
const MAX_PER_OUTLET = 3;
const BRASILIA = "America/Sao_Paulo";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const dateArg = args.find((a) => a.startsWith("--date="))?.slice(7);

const dateKey = (timestamp) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: BRASILIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));

const addDays = (key, days) => {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const norm = (s) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Alcance editorial aproximado por veículo (base do peso). */
const OUTLET_TIER = {
  g1: 1.5,
  "Folha de S.Paulo": 1.5,
  "O Globo": 1.5,
  "Estadão": 1.5,
  "Valor Econômico": 1.5,
  "CNN Brasil": 1,
  "Metrópoles": 1,
  Exame: 1,
  Poder360: 1,
  CartaCapital: 1,
  "Jornal de Brasília": 0.5,
};

/** Temas no padrão do levantamento histórico. */
const THEME_RULES = [
  ["Segurança pública", ["seguranca publica", "policia federal", "policia", "faccao", "crime organizado", "violencia", "homicidio", "ministro da seguranca", "ministerio da seguranca"]],
  ["Programas sociais", ["bolsa familia", "programa social", "programas sociais", "auxilio", "minha casa", "pe de meia", "beneficio social", "cadastro unico", "fome", "pobreza", "desigualdade"]],
  ["Meio ambiente e clima", ["amazonia", "desmatamento", "clima", "cop", "ibama", "queimada", "incendio florestal", "meio ambiente", "emissoes"]],
  ["Infraestrutura e energia", ["infraestrutura", "energia", "petrobras", "rodovia", "ferrovia", "porto", "aeroporto", "saneamento", "leilao de energia", "combustivel", "gasolina", "diesel"]],
  ["Saúde", ["saude", "sus", "vacina", "dengue", "hospital", "medicamento", "anvisa"]],
  ["Educação", ["educacao", "escola", "universidade", "professor", "mec", "enem", "ensino"]],
  ["Relações exteriores", ["itamaraty", "diplomacia", "diplomacao", "mercosul", "brics", "estados unidos", "china", "trump", "exterior", "embaixador"]],
  ["Economia", ["economia", "pib", "inflacao", "ipca", "selic", "juros", "dolar", "orcamento", "fiscal", "deficit", "superavit", "tributaria", "imposto", "receita federal", "banco central", "mercado financeiro", "fazenda", "desemprego", "emprego", "renda", "divida publica", "arcabouco", "ajuste fiscal", "pacote fiscal", "crescimento"]],
  ["Política e instituições", ["lula", "governo", "planalto", "congresso", "camara", "senado", "ministro", "ministerio", "stf", "supremo", "reforma", "votacao", "projeto de lei", "pec", "eleicao", "partido", "oposicao", "base aliada", "articulacao"]],
];

const THEME_IMPORTANCE = {
  Economia: 1,
  "Política e instituições": 1,
  "Segurança pública": 0.7,
  "Programas sociais": 0.7,
  "Infraestrutura e energia": 0.5,
  "Relações exteriores": 0.5,
  Saúde: 0.5,
  Educação: 0.5,
  "Meio ambiente e clima": 0.4,
  Outros: 0.2,
};

/** Centralidade do governo na matéria (título pesa o dobro). */
const GOV_TERMS = [
  "lula", "governo federal", "governo lula", "planalto", "presidente",
  "ministro", "ministra", "ministerio", "congresso", "camara dos deputados",
  "senado", "stf", "supremo", "fazenda", "casa civil", "governo",
  "banco central", "receita federal", "policia federal", "itamaraty",
  "orcamento", "pacote fiscal", "ajuste fiscal", "reforma tributaria",
];

/** Assunto principal fora do governo: oposição/família Bolsonaro, pesquisas. */
const EXCLUDE_PATTERNS = [
  /\bbolsonaro\b/, /\bflavio\b/, /\bnikolas\b/, /\bmichelle\b/,
  /\bgoverno (do|de|da) (rio|sao paulo|minas|bahia|parana|goias|para|ceara|pernambuco|maranhao|amazonas|mato grosso|espirito santo|santa catarina|rio grande|distrito federal|acre|amapa|rondonia|roraima|tocantins|alagoas|sergipe|piaui|paraiba)\b/,
  /\bpesquisa (eleitoral|de opiniao|de intencao)\b/, /\bintencao de voto\b/,
  /\bdatafolha\b/, /\bquaest\b/, /\bipec\b/, /\bgenial\b/,
  /\baprovacao do governo (sobe|cai|e de|atinge)\b/,
];

/**
 * Léxico de sentimento PARA O GOVERNO (manchete + descrição).
 * Frases valem 2, palavras soltas valem 1; título conta o dobro.
 */
const POSITIVE = [
  ["aprovacao", 2], ["aprova", 2], ["promulg", 2],
  ["sanciona", 2], ["acordo fechado", 2], ["fecha acordo", 2],
  ["recorde", 2], ["melhora", 2], ["avanca", 2], ["avanco", 2],
  ["vitoria", 2], ["conquista", 2], ["desemprego cai", 3],
  ["desemprego recua", 3], ["inflacao desacelera", 3],
  ["inflacao cai", 3], ["inflacao recua", 3], ["pib cresce", 3],
  ["crescimento acima", 2], ["superavit", 2], ["arrecadacao recorde", 3],
  ["arrecadacao sobe", 2], ["emprego cresce", 2], ["renda sobe", 2],
  ["renda cresce", 2], ["pobreza cai", 3], ["fome cai", 3],
  ["desmatamento cai", 3], ["desmatamento recua", 3],
  ["investimento", 1], ["anuncia investimento", 2], ["libera recursos", 2],
  ["amplia programa", 2], ["expande", 1], ["reduz imposto", 2],
  ["isencao", 1], ["apoio da base", 2], ["base aprova", 2],
  ["diplomacao", 1], ["posse", 1], ["entrega", 1], ["inaugura", 2],
  ["menor taxa", 2], ["menor nivel", 2], ["queda do desemprego", 3],
  ["queda da inflacao", 3], ["queda da pobreza", 3], ["sucesso", 2],
  ["fortalece", 1], ["reforca", 1], ["garante", 1], ["assegura", 1],
];
const NEGATIVE = [
  ["crise", 2], ["derrota", 3], ["rejeita", 2], ["rejeitado", 2],
  ["barra", 2], ["barrado", 2], ["suspende", 2], ["suspenso", 2],
  ["denuncia", 2], ["escandalo", 3], ["investigacao contra", 2],
  ["investigado", 1], ["suspeita de corrupcao", 3], ["corrupcao", 2],
  ["inflacao sobe", 3], ["inflacao acelera", 3], ["inflacao acima", 3],
  ["desemprego sobe", 3], ["pib cai", 3], ["pib recua", 3],
  ["deficit aumenta", 3], ["deficit maior", 2], ["rombo", 2],
  ["divida sobe", 2], ["juros sobem", 2], ["dolar sobe", 1],
  ["dolar dispara", 2], ["mercado reage mal", 3], ["desconfianca", 2],
  ["reduz impacto", 3], ["dilui", 2], ["diluicao", 2], ["desidrata", 3],
  ["alerta", 1], ["risco fiscal", 2], ["perda", 1], ["perde", 1],
  ["queda de arrecadacao", 3], ["arrecadacao cai", 3],
  ["corte no orcamento", 2], ["cortes", 1], ["contingencia", 2],
  ["greve", 2], ["protesto", 1], ["impasse", 2], ["trava", 2],
  ["atrasa", 1], ["atraso", 1], ["fracasso", 3], ["piora", 2],
  ["critica o governo", 2], ["criticas ao governo", 2],
  ["oposicao vence", 3], ["governo perde", 3], ["desgaste", 2],
  ["queda de popularidade", 3], ["rejeicao ao governo", 2],
  ["violencia aumenta", 2], ["homicidios sobem", 2],
  ["desmatamento sobe", 3], ["desmatamento aumenta", 3],
  ["fome aumenta", 3], ["pobreza sobe", 3], ["preco sobe", 1],
  ["alta dos precos", 2], ["combustivel sobe", 2], ["gasolina sobe", 2],
];

const lexiconRegex = new Map();
function termRegex(term) {
  if (!lexiconRegex.has(term)) {
    // Fronteira de palavra com sufixos verbais/plurais comuns, para
    // "sucesso" não casar "sucessor" e "promulg" casar "promulgação".
    lexiconRegex.set(
      term,
      new RegExp(`(^| )${term}(s|es|a|e|u|ou|am|aram|ando|ado|ada|ados|adas|do|da|dos|das|acao|acoes)?( |$)`),
    );
  }
  return lexiconRegex.get(term);
}

function scoreLexicon(text, lexicon) {
  let score = 0;
  for (const [term, value] of lexicon) {
    if (termRegex(term).test(text)) score += value;
  }
  return score;
}

function classifyTheme(text) {
  let best = "Outros";
  let bestScore = 0;
  for (const [theme, terms] of THEME_RULES) {
    const score = terms.reduce((s, t) => s + (text.includes(t) ? 1 : 0), 0);
    if (score > bestScore) {
      best = theme;
      bestScore = score;
    }
  }
  return best;
}

function classify(article) {
  const title = norm(article.text);
  const summary = norm(article.summary);
  const text = `${title} ${summary}`;

  if (EXCLUDE_PATTERNS.some((re) => re.test(title))) return null;

  const centrality =
    GOV_TERMS.reduce((s, t) => s + (title.includes(t) ? 2 : 0), 0) +
    GOV_TERMS.reduce((s, t) => s + (summary.includes(t) ? 1 : 0), 0);
  if (centrality < 2) return null; // governo não é o assunto

  const theme = classifyTheme(text);
  const pos = scoreLexicon(title, POSITIVE) * 2 + scoreLexicon(summary, POSITIVE);
  const neg = scoreLexicon(title, NEGATIVE) * 2 + scoreLexicon(summary, NEGATIVE);
  const diff = pos - neg;
  const sentiment = diff >= 3 ? 1 : diff <= -3 ? -1 : 0;

  const tier = OUTLET_TIER[article.author] ?? 1;
  let weight = tier;
  if (centrality >= 6) weight += 0.5;
  if (centrality <= 2) weight -= 0.5;
  weight = Math.min(2, Math.max(0.5, Math.round(weight * 2) / 2));

  const relevance =
    centrality + tier + (THEME_IMPORTANCE[theme] ?? 0.2) * 2 + Math.abs(sentiment);

  return {
    title: article.text,
    url: article.url,
    source: article.author,
    theme,
    sentiment,
    weight,
    summary: (article.summary || article.text).slice(0, 220),
    relevance: Math.round(relevance * 100) / 100,
  };
}

function selectStories(candidates) {
  const byUrl = new Map();
  const titles = new Set();
  for (const story of candidates) {
    const key = norm(story.title);
    if (byUrl.has(story.url) || titles.has(key)) continue;
    byUrl.set(story.url, story);
    titles.add(key);
  }
  const ranked = [...byUrl.values()].sort(
    (a, b) => (b.relevance ?? b.weight * 2) - (a.relevance ?? a.weight * 2),
  );
  const selected = [];
  const perOutlet = new Map();
  for (const story of ranked) {
    if (selected.length >= MAX_STORIES_PER_DAY) break;
    const count = perOutlet.get(story.source) ?? 0;
    if (count >= MAX_PER_OUTLET) continue;
    perOutlet.set(story.source, count + 1);
    selected.push(story);
  }
  // Segunda passada: completa até o teto se a diversidade deixou vagas.
  if (selected.length < MAX_STORIES_PER_DAY) {
    for (const story of ranked) {
      if (selected.length >= MAX_STORIES_PER_DAY) break;
      if (!selected.includes(story)) selected.push(story);
    }
  }
  return selected.sort((a, b) => (b.relevance ?? 0) - (a.relevance ?? 0));
}

function balanceOf(stories) {
  if (!stories.length) return 0;
  const weighted = stories.reduce((s, st) => s + st.sentiment * st.weight, 0);
  const weights = stories.reduce((s, st) => s + st.weight, 0);
  const raw = 10 * (weighted / weights);
  return Math.min(10, Math.max(-10, Math.round(raw * 10) / 10));
}

async function loadLive() {
  try {
    const parsed = JSON.parse(await readFile(LIVE_PATH, "utf8"));
    if (Array.isArray(parsed.days)) return parsed;
  } catch {
    /* arquivo ainda não existe ou está vazio */
  }
  return { updatedAt: null, days: [] };
}

async function main() {
  const today = dateKey(Date.now());
  const target = dateArg ?? today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) {
    throw new Error(`--date inválida: ${target}`);
  }
  if (target <= HISTORY_END && !dryRun) {
    throw new Error(
      `${target} está no histórico travado (até ${HISTORY_END}); use --dry-run para simular.`,
    );
  }
  if (target > today && !dryRun) {
    throw new Error(`${target} é futuro; use --dry-run para simular.`);
  }

  // Coleta até o fim do dia-alvo (ou agora, se for hoje).
  const endOfTarget = new Date(`${target}T23:59:59-03:00`).getTime();
  const through = Math.min(Date.now(), endOfTarget);
  const { items, errors } = await collectFeeds({ through });
  if (errors.length) console.error(`Feeds com falha: ${errors.join(", ")}`);

  const candidates = items
    .filter((article) => dateKey(article.timestamp) === target)
    .map(classify)
    .filter(Boolean);

  const live = await loadLive();
  const existing = live.days.find((day) => day.date === target);
  const merged = selectStories([...(existing?.stories ?? []), ...candidates]);
  const balance = balanceOf(merged);

  const counts = {
    positive: merged.filter((s) => s.sentiment > 0).length,
    neutral: merged.filter((s) => s.sentiment === 0).length,
    negative: merged.filter((s) => s.sentiment < 0).length,
  };
  console.log(
    `${target}: ${merged.length} matérias (${counts.positive} positivas, ` +
      `${counts.neutral} neutras, ${counts.negative} negativas), saldo S = ${balance}`,
  );
  for (const story of merged) {
    console.log(
      `  [${story.sentiment > 0 ? "+" : story.sentiment < 0 ? "−" : "0"}] ` +
        `peso ${story.weight} · ${story.source} · ${story.theme} · ${story.title}`,
    );
  }

  if (dryRun) {
    console.log("--dry-run: nada gravado.");
    return;
  }
  if (!merged.length && !existing) {
    console.log("Nenhuma matéria relevante hoje ainda; nada gravado.");
    return;
  }

  const days = live.days.filter((day) => day.date !== target);
  // Dias inteiros sem coleta entre o último registro e ontem: saldo 0 explícito.
  const lastRecorded = days.length
    ? days.map((d) => d.date).sort().at(-1)
    : HISTORY_END;
  for (let key = addDays(lastRecorded, 1); key < target; key = addDays(key, 1)) {
    days.push({ date: key, balance: 0, stories: [], note: "sem-coleta" });
  }
  days.push({ date: target, balance, stories: merged });
  days.sort((a, b) => a.date.localeCompare(b.date));

  if (JSON.stringify(days) === JSON.stringify(live.days)) {
    console.log("Sem mudança em relação ao já gravado; nada gravado.");
    return;
  }
  const output = { updatedAt: new Date().toISOString(), days };
  await writeFile(LIVE_PATH, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  console.log(`Gravado src/data/approvalLive.json (${days.length} dias).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
