import type { Article } from "./data";

export interface ApprovalDay {
  date: string;
  label: string;
  approval: number;
  disapproval: number;
  evaluation: {
    otimo: number;
    bom: number;
    ruim: number;
    pessimo: number;
    regular: number;
  };
  balance: number;
  articles: number;
  positive: number;
  negative: number;
  neutral: number;
}

export interface ApprovalDriver {
  topic: string;
  articles: number;
  averageTone: number;
}

export interface ApprovalModelResult {
  current: ApprovalDay;
  previous: ApprovalDay | null;
  series: ApprovalDay[];
  windowDays: number;
  coverageDays: number;
  articles: number;
  positive: number;
  negative: number;
  neutral: number;
  drivers: ApprovalDriver[];
}

const WINDOW_DAYS = 14;
const MIN_ARTICLES_PER_DAY = 5;
const BRASILIA = "America/Sao_Paulo";

const dateKey = (timestamp: number) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: BRASILIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));

const addDays = (key: string, days: number) => {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const dayLabel = (key: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  })
    .format(new Date(`${key}T12:00:00Z`))
    .replace(".", "");

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Arredonda para uma casa decimal preservando a soma exata de 100,0%. */
function roundedPercentages(values: number[]) {
  const tenths = values.map((value) => Math.floor(value * 10));
  let remainder = 1000 - tenths.reduce((sum, value) => sum + value, 0);
  const order = values
    .map((value, index) => ({ index, fraction: value * 10 - tenths[index] }))
    .sort((a, b) => b.fraction - a.fraction);

  for (const item of order) {
    if (remainder <= 0) break;
    tenths[item.index] += 1;
    remainder -= 1;
  }

  return tenths.map((value) => value / 10);
}

/**
 * Modelo editorial de aprovação/evaliação baseado somente nas matérias do corpus.
 *
 * - Janela móvel de 14 dias encerrada na matéria relevante mais recente.
 * - Base matemática neutra no início da janela: 50/50 e 10/25/20/15/30.
 * - Matérias cujo assunto principal é Flávio Bolsonaro ficam fora, para não
 *   transformar desgaste da oposição em reprovação do governo.
 * - Saldo diário S = 20 × média do tom das manchetes, limitado a [-10, +10].
 *   Dias com menos de cinco matérias relevantes são cobertura insuficiente
 *   e não movem o modelo, evitando que uma manchete isolada domine o resultado.
 * - Aprovação se move 0,35 × S ponto percentual por dia; a avaliação usa
 *   coeficientes menores e simétricos, sempre fechando em 100%.
 * - Nenhuma pesquisa de opinião ou agregador entra no cálculo.
 */
export function buildApprovalModel(
  articles: Article[],
  reference: number,
): ApprovalModelResult | null {
  const relevant = articles.filter(
    (article) =>
      article.subject !== "Flávio Bolsonaro" && article.timestamp <= reference,
  );
  if (!relevant.length) return null;

  const latest = Math.max(...relevant.map((article) => article.timestamp));
  const endKey = dateKey(latest);
  const startKey = addDays(endKey, -(WINDOW_DAYS - 1));
  const byDay = new Map<string, Article[]>();

  for (const article of relevant) {
    const key = dateKey(article.timestamp);
    if (key < startKey || key > endKey) continue;
    const dayArticles = byDay.get(key) ?? [];
    dayArticles.push(article);
    byDay.set(key, dayArticles);
  }

  let approval = 50;
  let otimo = 10;
  let bom = 25;
  let ruim = 20;
  let pessimo = 15;
  let regular = 30;
  const series: ApprovalDay[] = [];

  for (let offset = 0; offset < WINDOW_DAYS; offset += 1) {
    const key = addDays(startKey, offset);
    const dayArticles = byDay.get(key) ?? [];
    const positive = dayArticles.filter((article) => article.toneScore > 0.05).length;
    const negative = dayArticles.filter((article) => article.toneScore < -0.05).length;
    const neutral = dayArticles.length - positive - negative;
    const averageTone = dayArticles.length
      ? dayArticles.reduce((sum, article) => sum + article.toneScore, 0) /
        dayArticles.length
      : 0;
    const balance =
      dayArticles.length >= MIN_ARTICLES_PER_DAY
        ? clamp(averageTone * 20, -10, 10)
        : 0;

    approval = clamp(approval + 0.35 * balance, 0, 100);
    otimo = clamp(otimo + 0.08 * balance, 0, 100);
    bom = clamp(bom + 0.2 * balance, 0, 100);
    ruim = clamp(ruim - 0.14 * balance, 0, 100);
    pessimo = clamp(pessimo - 0.1 * balance, 0, 100);
    regular = clamp(regular - 0.04 * balance, 0, 100);

    const [roundedApproval, roundedDisapproval] = roundedPercentages([
      approval,
      100 - approval,
    ]);
    const [roundedOtimo, roundedBom, roundedRuim, roundedPessimo, roundedRegular] =
      roundedPercentages([otimo, bom, ruim, pessimo, regular]);

    series.push({
      date: key,
      label: dayLabel(key),
      approval: roundedApproval,
      disapproval: roundedDisapproval,
      evaluation: {
        otimo: roundedOtimo,
        bom: roundedBom,
        ruim: roundedRuim,
        pessimo: roundedPessimo,
        regular: roundedRegular,
      },
      balance,
      articles: dayArticles.length,
      positive,
      negative,
      neutral,
    });
  }

  const windowArticles = [...byDay.values()].flat();
  const lastSevenKeys = new Set(series.slice(-7).map((day) => day.date));
  const topicMap = new Map<string, { articles: number; tone: number }>();

  for (const article of windowArticles) {
    if (!lastSevenKeys.has(dateKey(article.timestamp))) continue;
    const current = topicMap.get(article.topic) ?? { articles: 0, tone: 0 };
    current.articles += 1;
    current.tone += article.toneScore;
    topicMap.set(article.topic, current);
  }

  const drivers = [...topicMap.entries()]
    .filter(([, value]) => value.articles >= 3)
    .map(([topic, value]) => ({
      topic,
      articles: value.articles,
      averageTone: value.tone / value.articles,
    }))
    .sort((a, b) => Math.abs(b.averageTone) - Math.abs(a.averageTone))
    .slice(0, 4);

  return {
    current: series[series.length - 1],
    previous: series[series.length - 2] ?? null,
    series,
    windowDays: WINDOW_DAYS,
    coverageDays: series.filter((day) => day.articles >= MIN_ARTICLES_PER_DAY).length,
    articles: windowArticles.length,
    positive: windowArticles.filter((article) => article.toneScore > 0.05).length,
    negative: windowArticles.filter((article) => article.toneScore < -0.05).length,
    neutral: windowArticles.filter(
      (article) => article.toneScore >= -0.05 && article.toneScore <= 0.05,
    ).length,
    drivers,
  };
}

