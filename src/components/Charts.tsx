import {
  Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, Cell, PieChart, Pie, LineChart, Line, ComposedChart,
} from "recharts";
import { fmt, TONE_COLORS, OUTLETS, topicColor, type Article, type TimePoint } from "../lib/data";
import { useMemo } from "react";

export function ChartCard({ title, subtitle, children, action }: { title: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-3 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <div className="space-y-1.5">
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color || p.payload?.fill || p.stroke }} />
            <span className="text-slate-500 dark:text-slate-400">{p.name}:</span>
            <span className="ml-auto pl-4 font-bold text-slate-900 dark:text-white">
              {typeof p.value === "number" ? (Number.isInteger(p.value) ? fmt(p.value) : p.value.toFixed(2)) : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DonutTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-3 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <div className="flex items-center gap-2 text-xs">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.payload.color }} />
        <span className="font-semibold text-slate-900 dark:text-white">{d.name}</span>
        <span className="ml-2 font-bold text-slate-900 dark:text-white">{fmt(d.value)}</span>
        <span className="text-slate-400">({d.payload.pct}%)</span>
      </div>
    </div>
  );
}

export function VolumeChart({ data, dark }: { data: TimePoint[]; dark: boolean }) {
  const axisColor = dark ? "#64748b" : "#94a3b8";
  const gridColor = dark ? "#1e293b" : "#e2e8f0";
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
        <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: axisColor }} axisLine={false} tickLine={false} minTickGap={30} />
        <YAxis yAxisId="left" tick={{ fill: axisColor }} axisLine={false} tickLine={false} tickFormatter={(v: number) => fmt(v)} />
        <YAxis yAxisId="right" orientation="right" tick={{ fill: axisColor }} axisLine={false} tickLine={false} tickFormatter={(v: number) => fmt(v)} />
        <Tooltip content={<CustomTooltip />} cursor={{ stroke: dark ? "#334155" : "#cbd5e1", strokeDasharray: "4 4" }} />
        <Legend wrapperStyle={{ fontSize: 12, fontWeight: 600 }} iconType="circle" iconSize={8} />
        <Area yAxisId="left" type="monotone" dataKey="posts" name="Reportagens" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.12} strokeWidth={2.5} animationDuration={800} />
        <Area yAxisId="right" type="monotone" dataKey="engagement" name="Engajamento" stroke="#0d9488" fill="#0d9488" fillOpacity={0.10} strokeWidth={2.5} animationDuration={800} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function SentimentDonut({ posts }: { posts: Article[]; dark?: boolean }) {
  const data = useMemo(() => {
    const counts: Record<string, number> = { Positivo: 0, Negativo: 0, Neutro: 0, Misto: 0 };
    posts.forEach(p => counts[p.tone]++);
    const total = posts.length || 1;
    return Object.entries(counts).map(([name, value]) => ({
      name, value, pct: Math.round((value / total) * 100),
      color: TONE_COLORS[name as keyof typeof TONE_COLORS],
    })).filter(d => d.value > 0);
  }, [posts]);
  const total = data.reduce((s, d) => s + d.value, 0);
  const dominant = data.sort((a, b) => b.value - a.value)[0];
  return (
    <div>
      <div className="relative mx-auto h-[220px] w-full max-w-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<DonutTooltip />} />
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={68} outerRadius={95} paddingAngle={3} cornerRadius={6} strokeWidth={0} animationDuration={900}>
              {data.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{fmt(total)}</span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">matérias</span>
          {dominant && <span className="mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: dominant.color + "1a", color: dominant.color }}>{dominant.name} {dominant.pct}%</span>}
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {data.map(d => (
          <div key={d.name} className="flex items-center gap-2.5 text-xs">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: d.color }} />
            <span className="font-medium text-slate-600 dark:text-slate-300">{d.name}</span>
            <span className="ml-auto font-bold text-slate-900 dark:text-white">{fmt(d.value)}</span>
            <span className="w-10 text-right text-slate-400">{d.pct}%</span>
          </div>
        ))}
      </div>
      <p className="mt-3 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-400 dark:border-slate-800">
        Tom atribuído automaticamente pelas palavras da manchete (−1 a +1). Não representa a linha editorial do veículo.
      </p>
    </div>
  );
}

export function TopicBarChart({ posts, dark }: { posts: Article[]; dark: boolean }) {
  const data = useMemo(() => {
    const map = new Map<string, { topic: string; engagement: number; posts: number; reach: number }>();
    posts.forEach(p => {
      const cur = map.get(p.topic) ?? { topic: p.topic, engagement: 0, posts: 0, reach: 0 };
      cur.engagement += p.engagement; cur.posts++; cur.reach += p.views;
      map.set(p.topic, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.engagement - a.engagement).slice(0, 8);
  }, [posts]);
  const axisColor = dark ? "#64748b" : "#94a3b8";
  const gridColor = dark ? "#1e293b" : "#e2e8f0";
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid stroke={gridColor} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tick={{ fill: axisColor }} axisLine={false} tickLine={false} tickFormatter={(v: number) => fmt(v)} />
        <YAxis type="category" dataKey="topic" width={130} tick={{ fill: dark ? "#cbd5e1" : "#475569", fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" }} />
        <Bar dataKey="engagement" name="Engajamento" radius={[0, 6, 6, 0]} animationDuration={800} maxBarSize={22}>
          {data.map((d, i) => <Cell key={i} fill={topicColor(d.topic)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function OutletChart({ posts, dark }: { posts: Article[]; dark: boolean }) {
  const data = useMemo(() => {
    const map = new Map<string, { name: string; reportagens: number; engagement: number }>();
    posts.forEach(p => {
      const cur = map.get(p.author) ?? { name: p.author, reportagens: 0, engagement: 0 };
      cur.reportagens++; cur.engagement += p.engagement;
      map.set(p.author, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.reportagens - a.reportagens || b.engagement - a.engagement);
  }, [posts]);
  const axisColor = dark ? "#64748b" : "#94a3b8";
  const gridColor = dark ? "#1e293b" : "#e2e8f0";
  const colorOf = (name: string) => Object.values(OUTLETS).find(o => o.name === name)?.color ?? "#64748b";
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -14, bottom: 0 }} barCategoryGap="26%">
        <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={52} />
        <YAxis allowDecimals={false} tick={{ fill: axisColor }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)" }} />
        <Bar dataKey="reportagens" name="Reportagens" radius={[6, 6, 0, 0]} animationDuration={800} maxBarSize={40}>
          {data.map((d, i) => <Cell key={i} fill={colorOf(d.name)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SentimentTrendChart({ data, dark }: { data: TimePoint[]; dark: boolean }) {
  const axisColor = dark ? "#64748b" : "#94a3b8";
  const gridColor = dark ? "#1e293b" : "#e2e8f0";
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
        <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={{ fill: axisColor }} axisLine={false} tickLine={false} minTickGap={30} />
        <YAxis yAxisId="sent" domain={[-1, 1]} tick={{ fill: axisColor }} axisLine={false} tickLine={false} width={36} />
        <YAxis yAxisId="count" orientation="right" tick={{ fill: axisColor }} axisLine={false} tickLine={false} width={36} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 11, fontWeight: 600 }} iconType="circle" iconSize={7} />
        <Line yAxisId="sent" type="monotone" dataKey="avgSentiment" name="Tom médio" stroke="#d97706" strokeWidth={2.5} dot={false} animationDuration={800} />
        <Line yAxisId="count" type="monotone" dataKey="positive" name="Manchetes positivas" stroke="#059669" strokeWidth={1.5} dot={false} animationDuration={800} />
        <Line yAxisId="count" type="monotone" dataKey="negative" name="Manchetes negativas" stroke="#e11d48" strokeWidth={1.5} dot={false} animationDuration={800} />
      </LineChart>
    </ResponsiveContainer>
  );
}
