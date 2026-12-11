import type { Article } from "./data";
import {
  APPROVAL_ANCHOR,
  APPROVAL_HISTORY,
  APPROVAL_HISTORY_END,
  type HistoricalStory,
} from "../data/approvalHistory";

export type { HistoricalStory };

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
  /** "ancora" = nível AtlasIntel de 29/11; "painel" = levantamento histórico
   *  travado (30/11 a 11/12); "site" = dia calculado do corpus do site. */
  source: "ancora" | "painel" | "site";
  /** Matérias vinculadas do dia (só no levantamento histórico do painel). */
  stories: HistoricalStory[];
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
  anchor: typeof APPROVAL_ANCHOR;
  historyEnd: string;
  articles: number;
  positive: number;
  negative: number;
  neutral: number;
  drivers: ApprovalDriver[];
}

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

/**
 * Arredonda para uma casa decimal preservando a soma exata de 100,0%:
 * arredondamento independente de cada categoria e ajuste da diferença
 * (quando houver) na maior categoria — o mesmo critério do painel Muse,
 * que reproduz exatamente a série histórica publicada lá.
 */
function roundedPercentages(values: number[]) {
  const rounded = values.map(
    (value) => Math.round((value + 1e-9) * 10) / 10,
  );
  const difference = Math.round((100 - rounded.reduce((s, v) => s + v, 0)) * 10) / 10;
  if (difference !== 0) {
    const largest = values.indexOf(Math.max(...values));
    rounded[largest] = Math.round((rounded[largest] + difference) * 10) / 10;
  }
  return rounded;
}

interface ModelState {
  approval: number;
  otimo: number;
  bom: number;
  ruim: number;
  pessimo: number;
  regular: number;
}

/**
 * Nível-âncora sem arredondar, derivado da AtlasIntel/Bloomberg
 * (campo de 25 a 29/11/2026, divulgada em 02/12/2026):
 * - Aprovação 48% e desaprovação 49,2%, com 2,7% de "não sabe"
 *   redistribuído proporcionalmente: 48 / (48 + 49,2).
 * - Ótimo/Bom 38,7% dividido na proporção 10:25 e Ruim/Péssimo 45,4%
 *   na proporção 20:15; Regular 15,9% como publicado.
 * Exibido com uma casa decimal, o nível de 29/11 é Aprovação 49,4% /
 * Reprovação 50,6% e Ótimo 11,1%, Bom 27,6%, Ruim 25,9%, Péssimo 19,5%,
 * Regular 15,9%. Nenhuma outra pesquisa entra (a Ipsos-Ipec fica fora).
 */
function anchorState(): ModelState {
  const { poll } = APPROVAL_ANCHOR;
  return {
    approval: (poll.approval / (poll.approval + poll.disapproval)) * 100,
    otimo: (poll.evalPositive * 10) / 35,
    bom: (poll.evalPositive * 25) / 35,
    ruim: (poll.evalNegative * 20) / 35,
    pessimo: (poll.evalNegative * 15) / 35,
    regular: poll.evalRegular,
  };
}

/** Aplica o saldo diário S das notícias com os coeficientes do painel. */
function applyBalance(state: ModelState, balance: number): ModelState {
  return {
    approval: clamp(state.approval + 0.35 * balance, 0, 100),
    otimo: clamp(state.otimo + 0.08 * balance, 0, 100),
    bom: clamp(state.bom + 0.2 * balance, 0, 100),
    ruim: clamp(state.ruim - 0.14 * balance, 0, 100),
    pessimo: clamp(state.pessimo - 0.1 * balance, 0, 100),
    regular: clamp(state.regular - 0.04 * balance, 0, 100),
  };
}

function toDay(
  date: string,
  state: ModelState,
  balance: number,
  counts: { articles: number; positive: number; negative: number; neutral: number },
  source: ApprovalDay["source"],
  stories: HistoricalStory[],
): ApprovalDay {
  const [approval, disapproval] = roundedPercentages([
    state.approval,
    100 - state.approval,
  ]);
  const [otimo, bom, ruim, pessimo, regular] = roundedPercentages([
    state.otimo,
    state.bom,
    state.ruim,
    state.pessimo,
    state.regular,
  ]);
  return {
    date,
    label: dayLabel(date),
    approval,
    disapproval,
    evaluation: { otimo, bom, ruim, pessimo, regular },
    balance,
    ...counts,
    source,
    stories,
  };
}

/**
 * Modelo de aprovação/avaliação alinhado ao painel Muse.
 *
 * - Âncora única: AtlasIntel/Bloomberg de 25–29/11/2026 (nível de 29/11).
 * - Histórico de 30/11 a 11/12/2026 travado: mesmas matérias classificadas
 *   e mesmos saldos diários S do levantamento do painel
 *   (src/data/approvalHistory.ts), com as matérias vinculadas por dia.
 *   O dia 11/12 é a parcial das 13h45 daquele levantamento.
 * - Depois de 11/12, a cadeia continua viva com o corpus do próprio site
 *   (feed.json + busca ao vivo): para cada dia posterior presente no corpus,
 *   S = 20 × média do tom das manchetes relevantes, limitado a [-10, +10];
 *   dias com menos de cinco matérias relevantes não movem o modelo.
 *   Matérias cujo assunto principal é Flávio Bolsonaro ficam fora, para não
 *   transformar desgaste da oposição em reprovação do governo.
 * - Movimentos diários: Aprovação +0,35×S; Ótimo +0,08×S; Bom +0,20×S;
 *   Ruim −0,14×S; Péssimo −0,10×S; Regular −0,04×S, sempre fechando 100,0%.
 */
export function buildApprovalModel(
  articles: Article[],
  reference: number,
): ApprovalModelResult {
  const series: ApprovalDay[] = [];
  let state = anchorState();

  series.push(
    toDay(
      APPROVAL_ANCHOR.anchorDate,
      state,
      0,
      { articles: 0, positive: 0, negative: 0, neutral: 0 },
      "ancora",
      [],
    ),
  );

  for (const day of APPROVAL_HISTORY) {
    state = applyBalance(state, day.balance);
    const positive = day.stories.filter((story) => story.sentiment > 0).length;
    const negative = day.stories.filter((story) => story.sentiment < 0).length;
    series.push(
      toDay(
        day.date,
        state,
        day.balance,
        {
          articles: day.stories.length,
          positive,
          negative,
          neutral: day.stories.length - positive - negative,
        },
        "painel",
        day.stories,
      ),
    );
  }

  // Continuação viva: dias posteriores ao histórico travado, do corpus do site.
  const relevant = articles.filter(
    (article) =>
      article.subject !== "Flávio Bolsonaro" && article.timestamp <= reference,
  );
  const byDay = new Map<string, Article[]>();
  for (const article of relevant) {
    const key = dateKey(article.timestamp);
    if (key <= APPROVAL_HISTORY_END) continue;
    const dayArticles = byDay.get(key) ?? [];
    dayArticles.push(article);
    byDay.set(key, dayArticles);
  }

  if (byDay.size) {
    const lastKey = [...byDay.keys()].sort().at(-1)!;
    for (
      let key = addDays(APPROVAL_HISTORY_END, 1);
      key <= lastKey;
      key = addDays(key, 1)
    ) {
      const dayArticles = byDay.get(key) ?? [];
      const positive = dayArticles.filter(
        (article) => article.toneScore > 0.05,
      ).length;
      const negative = dayArticles.filter(
        (article) => article.toneScore < -0.05,
      ).length;
      const averageTone = dayArticles.length
        ? dayArticles.reduce((sum, article) => sum + article.toneScore, 0) /
          dayArticles.length
        : 0;
      const balance =
        dayArticles.length >= MIN_ARTICLES_PER_DAY
          ? clamp(averageTone * 20, -10, 10)
          : 0;
      state = applyBalance(state, balance);
      series.push(
        toDay(
          key,
          state,
          balance,
          {
            articles: dayArticles.length,
            positive,
            negative,
            neutral: dayArticles.length - positive - negative,
          },
          "site",
          [],
        ),
      );
    }
  }

  const counted = series.filter((day) => day.source !== "ancora");
  const lastSeven = series.slice(-7);
  const lastSevenKeys = new Set(lastSeven.map((day) => day.date));
  const topicMap = new Map<string, { articles: number; tone: number }>();
  const addTopic = (topic: string, tone: number) => {
    const current = topicMap.get(topic) ?? { articles: 0, tone: 0 };
    current.articles += 1;
    current.tone += tone;
    topicMap.set(topic, current);
  };
  for (const day of lastSeven) {
    for (const story of day.stories) addTopic(story.theme, story.sentiment);
  }
  for (const [key, dayArticles] of byDay) {
    if (!lastSevenKeys.has(key)) continue;
    for (const article of dayArticles) addTopic(article.topic, article.toneScore);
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
    anchor: APPROVAL_ANCHOR,
    historyEnd: APPROVAL_HISTORY_END,
    articles: counted.reduce((sum, day) => sum + day.articles, 0),
    positive: counted.reduce((sum, day) => sum + day.positive, 0),
    negative: counted.reduce((sum, day) => sum + day.negative, 0),
    neutral: counted.reduce((sum, day) => sum + day.neutral, 0),
    drivers,
  };
}
