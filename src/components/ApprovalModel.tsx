import { useMemo } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { Article } from "../lib/data";
import { buildApprovalModel } from "../lib/approval";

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

export function ApprovalModel({
  articles,
  reference,
}: {
  articles: Article[];
  reference: number;
}) {
  const model = useMemo(
    () => buildApprovalModel(articles, reference),
    [articles, reference],
  );

  if (!model) return null;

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
  const lastSeven = model.series.slice(-7);
  const minApproval = Math.min(...lastSeven.map((day) => day.approval));
  const maxApproval = Math.max(...lastSeven.map((day) => day.approval));
  const chartRange = Math.max(1, maxApproval - minApproval);
  const points = lastSeven
    .map((day, index) => {
      const x = lastSeven.length === 1 ? 50 : (index / (lastSeven.length - 1)) * 100;
      const y = 88 - ((day.approval - minApproval) / chartRange) * 72;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <section
      aria-labelledby="approval-model-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            Modelo pelas notícias
          </p>
          <h3
            id="approval-model-title"
            className="mt-1 font-serif text-xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Aprovação e avaliação do governo
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Estimativa editorial a partir do tom das matérias dos veículos acompanhados.
            Não é pesquisa de opinião e não usa agregadores.
          </p>
        </div>
        <div className="shrink-0 text-left text-[11px] leading-relaxed text-slate-400 sm:text-right">
          <p>
            Janela de {model.windowDays} dias · {model.articles} matérias
          </p>
          <p>
            Cobertura suficiente em {model.coverageDays} dias · até {current.label}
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
              <p className="mt-1 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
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
              <p className="mt-1 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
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
              Evolução da aprovação
            </h4>
            <span className="text-[11px] text-slate-400">últimos 7 dias da janela</span>
          </div>

          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="mt-3 h-24 w-full overflow-visible"
            role="img"
            aria-label={`Aprovação variou de ${pct(lastSeven[0].approval)} para ${pct(current.approval)} nos últimos sete dias da janela`}
          >
            <line
              x1="0"
              x2="100"
              y1="88"
              y2="88"
              stroke="currentColor"
              strokeWidth="0.5"
              className="text-slate-200 dark:text-slate-700"
            />
            <polyline
              points={points}
              fill="none"
              stroke="#047857"
              strokeWidth="1.8"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {lastSeven.map((day, index) => {
              const x =
                lastSeven.length === 1 ? 50 : (index / (lastSeven.length - 1)) * 100;
              const y = 88 - ((day.approval - minApproval) / chartRange) * 72;
              return (
                <circle
                  key={day.date}
                  cx={x}
                  cy={y}
                  r="1.7"
                  fill="white"
                  stroke="#047857"
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                >
                  <title>
                    {day.label}: {pct(day.approval)} · {day.articles} matérias
                  </title>
                </circle>
              );
            })}
          </svg>
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>{lastSeven[0].label}</span>
            <span>{current.label}</span>
          </div>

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
        <summary className="cursor-pointer font-semibold text-slate-600 marker:text-slate-400 dark:text-slate-300">
          Como o modelo é calculado
        </summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <p>
            A janela móvel de 14 dias começa de uma base matemática neutra de 50% de
            aprovação e 50% de reprovação. Na avaliação, a base é Ótimo 10%, Bom 25%,
            Ruim 20%, Péssimo 15% e Regular 30%.
          </p>
          <p>
            A cada dia, o saldo das notícias é 20 vezes a média do tom das manchetes,
            limitado entre −10 e +10. A aprovação se move 0,35 ponto por unidade desse
            saldo; a avaliação se move em coeficientes menores. Matérias centradas em
            Flávio Bolsonaro ficam fora para não confundir desgaste da oposição com
            avaliação do governo.
          </p>
          <p>
            O tom é classificado por palavras-chave na manchete, sem usar engajamento
            estimado. Dias sem cobertura ou com menos de cinco matérias relevantes
            são tratados como cobertura insuficiente e não movem o modelo. Os percentuais são
            arredondados para uma casa decimal preservando a soma de 100%.
          </p>
          <p>
            É um termômetro da cobertura jornalística acompanhada pelo painel, não uma
            medição direta da opinião da população. Mudanças na seleção de veículos ou
            na classificação das manchetes podem alterar o resultado.
          </p>
        </div>
      </details>
    </section>
  );
}
