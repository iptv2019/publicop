import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AreaChart, Area, ResponsiveContainer } from "recharts";

function useAnimatedNumber(value: number, duration = 700) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);
  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    if (from === to) { setDisplay(to); return; }
    const start = performance.now();
    let raf: number;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else prevRef.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); prevRef.current = to; };
  }, [value, duration]);
  return display;
}

interface Props {
  label: string;
  value: number;
  format?: (n: number) => string;
  delta: number; // percent
  deltaLabel?: string;
  spark: number[];
  color: string;
  icon: React.ReactNode;
  invert?: boolean; // for sentiment where down might be bad etc - keep simple
}

export function KpiCard({ label, value, format = (n) => Math.round(n).toLocaleString(), delta, deltaLabel = "vs prev. period", spark, color, icon }: Props) {
  const animated = useAnimatedNumber(value);
  const positive = delta > 0.5;
  const negative = delta < -0.5;
  const sparkData = spark.map((v, i) => ({ i, v }));
  return (
    <div className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:shadow-md hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
          <p className="mt-2 text-[28px] font-bold leading-none tracking-tight text-slate-900 dark:text-white">{format(animated)}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: color + "18", color }}>
          {icon}
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold ${positive ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400" : negative ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"}`}>
            {positive ? <TrendingUp className="h-3 w-3" /> : negative ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
            {positive ? "+" : ""}{delta.toFixed(1)}%
          </span>
          <p className="mt-1.5 text-[11px] text-slate-400">{deltaLabel}</p>
        </div>
        <div className="h-10 w-24 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <Area type="monotone" dataKey="v" stroke={color} fill={color} fillOpacity={0.14} strokeWidth={1.8} dot={false} animationDuration={700} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
