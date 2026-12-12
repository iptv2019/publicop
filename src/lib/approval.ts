import {
  APPROVAL_ANCHOR,
  APPROVAL_HISTORY,
  APPROVAL_HISTORY_END,
  type HistoricalStory,
} from "../data/approvalHistory";
import approvalLiveJson from "../data/approvalLive.json";

/** Dias coletados pela atualização própria do site (approvalLive.json). */
interface LiveDay {
  date: string;
  balance: number;
  stories: HistoricalStory[];
  note?: string;
}
const approvalLive = approvalLiveJson as {
  updatedAt: string | null;
  days: LiveDay[];
};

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
  /** "ancora" = nível da pesquisa de referência de 29/11; "painel" = dia do
   *  levantamento histórico travado (30/11 a 11/12/2026); "site" = dia
   *  coletado e classificado pela atualização própria do site. */
  source: "ancora" | "painel" | "site";
  /** Matérias vinculadas do dia, com link para a fonte original. */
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
  /** Última atualização própria do site (ISO) ou null se ainda não houve. */
  liveUpdatedAt: string | null;
  articles: number;
  positive: number;
  negative: number;
  neutral: number;
  drivers: ApprovalDriver[];
}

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
 * Nível-âncora sem arredondar, derivado da pesquisa de referência
 * (campo de 25 a 29/11/2026, divulgada em 02/12/2026):
 * - Aprovação 48% e desaprovação 49,2%, com 2,7% de "não sabe"
 *   redistribuído proporcionalmente: 48 / (48 + 49,2).
 * - Ótimo/Bom 38,7% dividido na proporção 10:25 e Ruim/Péssimo 45,4%
 *   na proporção 20:15; Regular 15,9% como publicado.
 * Exibido com uma casa decimal, o nível de 29/11 é Aprovação 49,4% /
 * Reprovação 50,6% e Ótimo 11,1%, Bom 27,6%, Ruim 25,9%, Péssimo 19,5%,
 * Regular 15,9%. Nenhuma outra pesquisa entra.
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
 * - Âncora única: pesquisa de referência de 25–29/11/2026 (nível de 29/11).
 * - Histórico de 30/11 a 11/12/2026 travado: mesmas matérias classificadas
 *   e mesmos saldos diários S do levantamento do painel
 *   (src/data/approvalHistory.ts), com as matérias vinculadas por dia.
 *   O dia 11/12 é a parcial das 22h44 daquele levantamento.
 * - Depois do histórico travado, o site atualiza o modelo por conta
 *   própria, com o mesmo método: scripts/update-approval.mjs coleta os
 *   feeds RSS dos veículos três vezes ao dia (08h, 12h e 23h59,
 *   America/Sao_Paulo, via GitHub Actions), classifica as matérias do
 *   dia (sentimento -1/0/+1, peso 0,5 a 2, tema) e grava
 *   src/data/approvalLive.json, encadeado aqui dia a dia.
 *   Saldo S = 10 × média ponderada do sentimento, limitado a [-10, +10].
 * - Movimentos diários: Aprovação +0,35×S; Ótimo +0,08×S; Bom +0,20×S;
 *   Ruim −0,14×S; Péssimo −0,10×S; Regular −0,04×S, sempre fechando 100,0%.
 */
export function buildApprovalModel(): ApprovalModelResult {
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

  const liveDays = [...approvalLive.days]
    .filter((day) => day.date > APPROVAL_HISTORY_END)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const day of liveDays) {
    state = applyBalance(state, day.balance);
    const stories = day.stories.map((story) => ({
      title: story.title,
      url: story.url,
      source: story.source,
      theme: story.theme,
      sentiment: story.sentiment as -1 | 0 | 1,
      weight: story.weight,
      summary: story.summary,
    }));
    const positive = stories.filter((story) => story.sentiment > 0).length;
    const negative = stories.filter((story) => story.sentiment < 0).length;
    series.push(
      toDay(
        day.date,
        state,
        day.balance,
        {
          articles: stories.length,
          positive,
          negative,
          neutral: stories.length - positive - negative,
        },
        "site",
        stories,
      ),
    );
  }

  const counted = series.filter((day) => day.source !== "ancora");
  const lastSeven = series.slice(-7);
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
    liveUpdatedAt: approvalLive.updatedAt,
    articles: counted.reduce((sum, day) => sum + day.articles, 0),
    positive: counted.reduce((sum, day) => sum + day.positive, 0),
    negative: counted.reduce((sum, day) => sum + day.negative, 0),
    neutral: counted.reduce((sum, day) => sum + day.neutral, 0),
    drivers,
  };
}
