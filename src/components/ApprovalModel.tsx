import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { buildApprovalModel, type ApprovalDay } from "../lib/approval";

const pct = (value: number) =>
  `${value.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;

const signedPoints = (value: number) => {
  const formatted = Math.abs(value).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  if (Math.abs(value) < 0.05) return "0,0 p.p.";
  return `${value > 0 ? "+" : "−"}${formatted} p.p.`;
};

const signedBalance = (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toLocaleString(
    "pt-BR",
    { minimumFractionDigits: 1, maximumFractionDigits: 1 },
  )}`;

const fullDate = (key: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${key}T12:00:00Z`));

function SentimentBadge({ sentiment }: { sentiment: -1 | 0 | 1 }) {
  const styles =
    sentiment > 0
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
      : sentiment < 0
        ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400";
  const label = sentiment > 0 ? "Positiva" : sentiment < 0 ? "Negativa" : "Neutra";
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles}`}>
      {label}
    </span>
  );
}

function HistoryDay({ day }: { day: ApprovalDay }) {
  return (
    <details className="rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800">
      <summary className="cursor-pointer text-xs text-slate-600 marker:text-slate-400 dark:text-slate-300">
        <span className="font-semibold">{fullDate(day.date)}</span>
        {" · saldo "}
        <span className="font-mono font-semibold">{signedBalance(day.balance)}</span>
        {" · aprovação "}
        <span className="font-semibold">{pct(day.approval)}</span>
        {" · "}
        {day.articles} matérias ({day.positive} positivas, {day.neutral} neutras,{" "}
        {day.negative} negativas)
      </summary>
      <ul className="mt-2 space-y-2 border-t border-slate-100 pt-2 dark:border-slate-800">
        {day.stories.map((story) => (
          <li key={`${story.url}-${story.title}`} className="text-xs leading-relaxed">
            <div className="flex items-start justify-between gap-3">
              <a
                href={story.url}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700 hover:decoration-emerald-500 dark:text-slate-200 dark:decoration-slate-600 dark:hover:text-emerald-400"
              >
                {story.title}
              </a>
              <SentimentBadge sentiment={story.sentiment} />
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {story.source} · {story.theme}
            </p>
            <p className="mt-0.5 line-clamp-1 text-slate-500 dark:text-slate-400">{story.summary}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Delta({ value, inverse = false }: { value: number; inverse?: boolean }) {
  const favorable = inverse ? value < 0 : value > 0;
  const Icon = Math.abs(value) < 0.05 ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  const color =
    Math.abs(value) < 0.05
      ? "text-slate-400"
      : favorable
        ? "text-emerald-700 dark:text-emerald-400"
        : "text-rose-700 dark:text-rose-400";

  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${color}`}>
      <Icon className="h-3 w-3" />
      {signedPoints(value)}
      <span className="font-medium text-slate-400">no dia</span>
    </span>
  );
}

export function ApprovalModel() {
  const model = useMemo(() => buildApprovalModel(), []);

  const { current, previous } = model;
  const approvalDelta = previous ? current.approval - previous.approval : 0;
  const disapprovalDelta = previous
    ? current.disapproval - previous.disapproval
    : 0;
  const positiveEvaluation = current.evaluation.otimo + current.evaluation.bom;
  const negativeEvaluation = current.evaluation.ruim + current.evaluation.pessimo;
  const evaluationRows = [
    { label: "Ótimo", value: current.evaluation.otimo, color: "#047857" },
    { label: "Bom", value: current.evaluation.bom, color: "#34d399" },
    { label: "Ruim", value: current.evaluation.ruim, color: "#fb7185" },
    { label: "Péssimo", value: current.evaluation.pessimo, color: "#be123c" },
    { label: "Regular", value: current.evaluation.regular, color: "#94a3b8" },
  ];
  const series = model.series;
  const chartSeries = [
    {
      key: "positive",
      label: "Ótimo + Bom",
      color: "#047857",
      value: (day: ApprovalDay) => day.evaluation.otimo + day.evaluation.bom,
      current: positiveEvaluation,
    },
    {
      key: "negative",
      label: "Ruim + Péssimo",
      color: "#f43f5e",
      value: (day: ApprovalDay) => day.evaluation.ruim + day.evaluation.pessimo,
      current: negativeEvaluation,
    },
    {
      key: "regular",
      label: "Regular",
      color: "#d97706",
      value: (day: ApprovalDay) => day.evaluation.regular,
      current: current.evaluation.regular,
    },
  ];
  const allValues = series.flatMap((day) =>
    chartSeries.map((line) => line.value(day)),
  );
  const chartMin = Math.max(0, Math.floor((Math.min(...allValues) - 1) / 10) * 10);
  const chartMax = Math.min(100, Math.ceil((Math.max(...allValues) + 1) / 10) * 10);
  const chartRange = Math.max(10, chartMax - chartMin);
  const gridValues = Array.from(
    { length: Math.floor(chartRange / 10) + 1 },
    (_, index) => chartMin + index * 10,
  );
  const plot = { left: 40, right: 496, top: 16, bottom: 252 };
  const xFor = (index: number) =>
    series.length === 1
      ? (plot.left + plot.right) / 2
      : plot.left + (index / (series.length - 1)) * (plot.right - plot.left);
  const yFor = (value: number) =>
    plot.bottom - ((value - chartMin) / chartRange) * (plot.bottom - plot.top);
  const pointsFor = (line: (typeof chartSeries)[number]) =>
    series
      .map((day, index) => `${xFor(index).toFixed(1)},${yFor(line.value(day)).toFixed(1)}`)
      .join(" ");
  const xLabelStep = series.length > 14 ? 3 : series.length > 8 ? 2 : 1;

  return (
    <section
      id="aprovacao"
      aria-labelledby="approval-model-title"
      className="scroll-mt-24 rounded-lg border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            Movimentos pelas notícias
          </p>
          <h3
            id="approval-model-title"
            className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Aprovação e avaliação do governo
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Série movida dia a dia pelo saldo das notícias, a partir do nível de
            partida de 29/11/2026, sincronizada três vezes ao dia (08h, 12h e
            23h59, horário de Brasília) com o mesmo método e os mesmos números
            do painel de aprovação.
          </p>
        </div>
        <div className="shrink-0 text-left text-[11px] leading-relaxed text-slate-400 sm:text-right">
          <p>
            Início da série em {fullDate(model.anchor.anchorDate)} · {model.articles} matérias
            no levantamento
          </p>
          <p>
            Leitura atual de {fullDate(current.date)} · sincronização às 08h,
            12h e 23h59
          </p>
        </div>
      </div>

      <div className="grid gap-6 pt-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Aprovação
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {pct(current.approval)}
              </p>
              <div className="mt-1">
                <Delta value={approvalDelta} />
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Reprovação
              </p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {pct(current.disapproval)}
              </p>
              <div className="mt-1">
                <Delta value={disapprovalDelta} inverse />
              </div>
            </div>
          </div>

          <div
            className="mt-4 flex h-2 overflow-hidden rounded-full bg-rose-100 dark:bg-rose-950/50"
            role="img"
            aria-label={`Aprovação de ${pct(current.approval)} e reprovação de ${pct(current.disapproval)}`}
          >
            <div
              className="h-full bg-emerald-600 transition-all duration-700"
              style={{ width: `${current.approval}%` }}
            />
            <div
              className="h-full bg-rose-500 transition-all duration-700"
              style={{ width: `${current.disapproval}%` }}
            />
          </div>

          <div className="mt-6 space-y-2.5">
            {evaluationRows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[64px_1fr_48px] items-center gap-3 text-xs"
              >
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  {row.label}
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <span
                    className="block h-full rounded-full transition-all duration-700"
                    style={{ width: `${row.value}%`, background: row.color }}
                  />
                </span>
                <span className="text-right font-mono font-semibold text-slate-700 dark:text-slate-200">
                  {pct(row.value)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                Ótimo + Bom:
              </strong>{" "}
              {pct(positiveEvaluation)}
            </span>
            <span>
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                Ruim + Péssimo:
              </strong>{" "}
              {pct(negativeEvaluation)}
            </span>
            <span>
              <strong className="font-semibold text-slate-700 dark:text-slate-200">
                Regular:
              </strong>{" "}
              {pct(current.evaluation.regular)}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 dark:border-slate-800 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="flex items-baseline justify-between gap-3">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Série diária
            </h4>
            <span className="text-[11px] text-slate-400">
              ótimo + bom, ruim + péssimo e regular
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span className="h-0.5 w-4 rounded bg-emerald-600" /> Ótimo + Bom{" "}
              {pct(positiveEvaluation)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
              <span className="h-0.5 w-4 rounded bg-rose-500" /> Ruim + Péssimo{" "}
              {pct(negativeEvaluation)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <span className="h-0.5 w-4 rounded bg-amber-600" /> Regular{" "}
              {pct(current.evaluation.regular)}
            </span>
          </div>

          <svg
            viewBox="0 0 560 288"
            className="mt-2 h-auto w-full"
            role="img"
            aria-label={`Série diária de ${series[0].label} a ${current.label}: ótimo mais bom em ${pct(positiveEvaluation)}, ruim mais péssimo em ${pct(negativeEvaluation)} e regular em ${pct(current.evaluation.regular)}`}
          >
            {gridValues.map((value) => (
              <g key={value}>
                <line
                  x1={plot.left}
                  x2={plot.right}
                  y1={yFor(value)}
                  y2={yFor(value)}
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray={value === chartMin ? undefined : "3 4"}
                  className="text-slate-200 dark:text-slate-700"
                />
                <text
                  x={plot.left - 7}
                  y={yFor(value) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="currentColor"
                  className="text-slate-400 dark:text-slate-500"
                >
                  {value}%
                </text>
              </g>
            ))}
            {series.map((day, index) =>
              index % xLabelStep === 0 || index === series.length - 1 ? (
                <text
                  key={day.date}
                  x={xFor(index)}
                  y={plot.bottom + 22}
                  textAnchor={
                    index === 0
                      ? "start"
                      : index === series.length - 1
                        ? "end"
                        : "middle"
                  }
                  fontSize="11"
                  fill="currentColor"
                  className="text-slate-400 dark:text-slate-500"
                >
                  {day.label}
                </text>
              ) : null,
            )}
            {chartSeries.map((line) => (
              <polyline
                key={line.key}
                points={pointsFor(line)}
                fill="none"
                stroke={line.color}
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {chartSeries.map((line) =>
              series.map((day, index) => {
                const isLast = index === series.length - 1;
                return (
                  <circle
                    key={`${line.key}-${day.date}`}
                    cx={xFor(index)}
                    cy={yFor(line.value(day))}
                    r={isLast ? 5 : 3}
                    fill={line.color}
                    stroke="white"
                    strokeWidth={isLast ? 2 : 1.4}
                    className="dark:[stroke:#0f172a]"
                  >
                    <title>
                      {day.label}: ótimo + bom{" "}
                      {pct(day.evaluation.otimo + day.evaluation.bom)} · ruim +
                      péssimo {pct(day.evaluation.ruim + day.evaluation.pessimo)}{" "}
                      · regular{" "}
                      {pct(day.evaluation.regular)} · saldo{" "}
                      {signedBalance(day.balance)}
                    </title>
                  </circle>
                );
              }),
            )}
            {chartSeries.map((line) => (
              <text
                key={`${line.key}-current`}
                x={plot.right + 10}
                y={yFor(line.current) + 4}
                fontSize="12"
                fontWeight="700"
                fill={line.color}
              >
                {pct(line.current)}
              </text>
            ))}
          </svg>

          <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 px-2 py-3 dark:bg-slate-800/60">
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Positivas
              </dt>
              <dd className="mt-1 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {model.positive}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-2 py-3 dark:bg-slate-800/60">
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Neutras
              </dt>
              <dd className="mt-1 text-sm font-bold text-slate-600 dark:text-slate-300">
                {model.neutral}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 px-2 py-3 dark:bg-slate-800/60">
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Negativas
              </dt>
              <dd className="mt-1 text-sm font-bold text-rose-700 dark:text-rose-400">
                {model.negative}
              </dd>
            </div>
          </dl>

          {model.drivers.length > 0 && (
            <div className="mt-5">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Temas que mais pesaram nos últimos 7 dias
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                {model.drivers.map((driver) => (
                  <li key={driver.topic} className="flex items-baseline justify-between gap-3">
                    <span className="truncate">{driver.topic}</span>
                    <span className="shrink-0 font-mono text-[11px]">
                      {driver.averageTone > 0 ? "+" : ""}
                      {driver.averageTone.toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      · {driver.articles} matérias
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <details className="mt-5 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 marker:text-slate-300 hover:text-slate-600 dark:marker:text-slate-600 dark:hover:text-slate-200">
          Levantamento de matérias · 30/11/2026 a {fullDate(current.date)} · {model.articles} matérias recolhidas
        </summary>
        <p className="mt-2">
          As matérias classificadas e os saldos diários da série, dia a dia,
          recolhidos por padrão. De 30/11 a 11/12/2026 é o levantamento
          histórico vinculado; os dias seguintes entram pela sincronização
          três vezes ao dia. Expanda um dia para ver as matérias, com link para a
          fonte original.
        </p>
        <div className="mt-3 space-y-2">
          {model.series
            .filter((day) => day.source !== "ancora")
            .slice()
            .reverse()
            .map((day) => (
              <HistoryDay key={day.date} day={day} />
            ))}
        </div>
      </details>

      <details className="mt-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 marker:text-slate-300 hover:text-slate-600 dark:marker:text-slate-600 dark:hover:text-slate-200">
          Como o modelo é calculado
        </summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <p>
            O nível de partida da série, em 29/11/2026, é Aprovação 49,4% /
            Reprovação 50,6%, com Ótimo 11,1%, Bom 27,6%, Ruim 25,9%, Péssimo
            19,5% e Regular 15,9%. A partir daí, só o saldo diário das notícias
            move os números.
          </p>
          <p>
            De 30/11 a 11/12/2026, os saldos diários e as matérias são os do
            levantamento histórico vinculado acima. A aprovação se move 0,35
            ponto por unidade do saldo do dia;
            Ótimo, Bom, Ruim, Péssimo e Regular se movem 0,08, 0,20, −0,14, −0,10 e
            −0,04 ponto por unidade, sempre fechando 100,0%.
          </p>
          <p>
            A partir de 12/12/2026, os dias novos entram pela sincronização
            três vezes ao dia (08h, 12h e 23h59, horário de Brasília), com as
            matérias do dia sobre o governo classificadas (positiva, neutra ou
            negativa, com peso de 0,5 a 2) e o saldo calculado como 10 vezes a
            média ponderada do sentimento — o mesmo método e os mesmos números
            do painel de aprovação.
          </p>
          <p>
            É uma estimativa editorial movida pela
            cobertura jornalística, não uma medição direta e contínua da opinião da
            população. Mudanças na seleção de veículos ou na classificação das
            manchetes do levantamento podem alterar os movimentos da série.
          </p>
        </div>
      </details>
    </section>
  );
}
