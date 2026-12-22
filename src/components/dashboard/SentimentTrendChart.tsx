"use client";

import { useId, useState } from "react";
import { Activity, BarChart3, Calendar, TrendingUp } from "lucide-react";

export interface DailyTrendPoint {
  day: string;
  articleCount: number;
  avgSentiment: number;
  highRiskCount: number;
}

interface SentimentTrendChartProps {
  data: DailyTrendPoint[];
  avgSentiment: number | null;
  totalArticles: number;
  highRiskCount: number;
}

function formatAxisDate(isoDay: string): string {
  const parts = isoDay.split("-");
  if (parts.length !== 3) return isoDay;
  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatScore(score: number | null): string {
  if (score === null) return "0.00";
  return score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2);
}

function buildSmoothCurve(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
      1
    )} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function SentimentTrendChart({
  data,
  avgSentiment,
  totalArticles,
  highRiskCount,
}: SentimentTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [chartMode, setChartMode] = useState<"area" | "columns">("area");
  const gradId = useId().replace(/:/g, "");

  const cooperativeCount = Math.max(0, totalArticles - highRiskCount);

  if (data.length === 0) {
    return (
      <section
        aria-label="Trajektori sentimen harian"
        className="bento-card p-5 sm:p-6 flex flex-col justify-between min-h-[290px]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#A1A1AA]">
            <Activity size={15} strokeWidth={1.75} className="text-[#71717A]" />
            <span>Sentiment trajectory</span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-[#17171C] border border-white/[0.07] text-xs text-[#A1A1AA]">
            <Calendar size={12} strokeWidth={1.75} />
            <span>Last 30 days</span>
          </span>
        </div>

        <div className="my-auto py-8">
          <p className="text-2xl font-semibold tabular-nums-sans text-white">
            {formatScore(avgSentiment)}
          </p>
          <p className="text-xs text-[#71717A] mt-1.5 max-w-[46ch]">
            Belum ada agregasi harian di tabel{" "}
            <code className="font-code text-[#D4D4D8]">analyses</code>. Jalankan
            siklus dispatch untuk memetakan trajektori sentimen.
          </p>
        </div>
      </section>
    );
  }

  const width = 680;
  const height = 198;
  const padLeft = 18;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const baselineY = padTop + plotH;

  const yForSentiment = (score: number) => {
    const clamped = Math.max(-1, Math.min(1, score));
    const ratio = (1 - clamped) / 2;
    return padTop + 8 + ratio * (plotH - 16);
  };

  const maxVolume = Math.max(...data.map((d) => d.articleCount), 1);

  const points = data.map((d, index) => {
    const x =
      data.length === 1
        ? padLeft + plotW / 2
        : padLeft + (index / (data.length - 1)) * plotW;
    const y = yForSentiment(d.avgSentiment);
    return { ...d, x, y, index };
  });

  const smoothLine = buildSmoothCurve(points);
  const smoothArea =
    points.length >= 2
      ? `${smoothLine} L ${points[points.length - 1].x.toFixed(
          1
        )} ${baselineY.toFixed(1)} L ${points[0].x.toFixed(
          1
        )} ${baselineY.toFixed(1)} Z`
      : "";

  const activePoint =
    hoveredIndex !== null ? points[hoveredIndex] : points[points.length - 1];
  const prevPoint =
    activePoint && activePoint.index > 0
      ? points[activePoint.index - 1]
      : null;

  return (
    <section
      aria-label="Trajektori sentimen dan volume berita harian"
      className="bento-card p-5 sm:p-6 flex flex-col justify-between"
      data-stagger
    >
      {/* Card Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#A1A1AA]">
          <TrendingUp size={15} strokeWidth={1.75} className="text-[#71717A]" />
          <span>Sentiment trajectory</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-[#17171C] border border-white/[0.08] text-xs text-[#D4D4D8]">
            <Calendar size={12} strokeWidth={1.75} className="text-[#71717A]" />
            <span>Last {data.length}d</span>
          </span>

          <button
            type="button"
            onClick={() =>
              setChartMode((prev) => (prev === "area" ? "columns" : "area"))
            }
            className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-[#17171C] hover:bg-[#1F1F26] border border-white/[0.08] hover:border-white/[0.15] text-xs font-medium text-[#D4D4D8] transition-colors duration-130 focus-ring cursor-pointer"
          >
            <BarChart3
              size={12}
              strokeWidth={1.75}
              className="text-[#A1A1AA]"
            />
            <span>{chartMode === "area" ? "Columns" : "Spline"}</span>
          </button>
        </div>
      </div>

      {/* Hero Readout + Cooperative / Escalatory Deltas */}
      <div className="mt-3.5 mb-2 flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
        <span className="text-[30px] sm:text-[34px] font-semibold tracking-tight tabular-nums-sans text-white leading-none">
          {activePoint
            ? formatScore(activePoint.avgSentiment)
            : formatScore(avgSentiment)}
        </span>

        <div className="flex items-center gap-3 text-xs font-medium tabular-nums-sans">
          <span className="text-[#34D399]">
            &#8599; {cooperativeCount} stable
          </span>
          <span className="text-[#F87171]">
            &#8600; {highRiskCount} high-risk
          </span>
        </div>
      </div>

      {/* Smooth Spline / Column Plot */}
      <div className="mt-2 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Grafik trajektori skor sentimen dan volume berita harian"
          className="w-full min-w-[420px] h-auto block"
        >
          <defs>
            <linearGradient id={`${gradId}-area`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id={`${gradId}-focus`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Subtle Neutral Equilibrium Rule (0.0) */}
          <line
            x1={padLeft}
            y1={yForSentiment(0)}
            x2={width - padRight}
            y2={yForSentiment(0)}
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="3 4"
            strokeWidth="1"
          />

          {chartMode === "area" ? (
            <>
              {/* Active Interval Highlight Band (Criptell-style range focus) */}
              {activePoint && prevPoint && (
                <g>
                  <rect
                    x={prevPoint.x}
                    y={padTop}
                    width={Math.max(2, activePoint.x - prevPoint.x)}
                    height={plotH}
                    fill={`url(#${gradId}-focus)`}
                  />
                  <line
                    x1={prevPoint.x}
                    y1={padTop}
                    x2={prevPoint.x}
                    y2={baselineY}
                    stroke="rgba(255,255,255,0.16)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <line
                    x1={activePoint.x}
                    y1={padTop}
                    x2={activePoint.x}
                    y2={baselineY}
                    stroke="rgba(255,255,255,0.24)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                </g>
              )}

              {/* Smooth Area & Spline Stroke */}
              {points.length >= 2 && (
                <>
                  <path d={smoothArea} fill={`url(#${gradId}-area)`} />
                  <path
                    d={smoothLine}
                    fill="none"
                    stroke="#D4D4D8"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}

              {/* Focused Nodes + Floating Readout Label */}
              {prevPoint && (
                <circle
                  cx={prevPoint.x}
                  cy={prevPoint.y}
                  r="3.8"
                  fill="#F4F4F5"
                  stroke="#121216"
                  strokeWidth="1.5"
                />
              )}

              {activePoint && (
                <g>
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r="7"
                    fill="rgba(255,255,255,0.14)"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r="4"
                    fill="#FFFFFF"
                    stroke="#121216"
                    strokeWidth="1.5"
                  />
                  <text
                    x={Math.min(
                      width - 54,
                      Math.max(54, prevPoint ? (prevPoint.x + activePoint.x) / 2 : activePoint.x)
                    )}
                    y={Math.max(16, Math.min(activePoint.y, prevPoint?.y ?? activePoint.y) - 12)}
                    textAnchor="middle"
                    fill="#E4E4E7"
                    fontSize="11"
                    fontWeight="500"
                  >
                    {formatScore(activePoint.avgSentiment)} ·{" "}
                    {activePoint.articleCount} art.
                  </text>
                </g>
              )}
            </>
          ) : (
            /* Column Bar Mode */
            points.map((p) => {
              const isActive = activePoint?.index === p.index;
              const barW = Math.min(24, Math.max(8, plotW / (points.length * 1.8)));
              const barH = Math.max(8, (p.articleCount / maxVolume) * (plotH - 12));
              const barY = baselineY - barH;
              return (
                <g key={`col-${p.day}`}>
                  <rect
                    x={p.x - barW / 2}
                    y={barY}
                    width={barW}
                    height={barH}
                    rx="4"
                    fill={isActive ? "#A78BFA" : "rgba(167, 139, 250, 0.35)"}
                  />
                </g>
              );
            })
          )}

          {/* Hover Hit Targets & X-Axis Labels */}
          {points.map((p) => {
            const isActive = activePoint?.index === p.index;
            const step = Math.max(1, Math.ceil(points.length / 6));
            const showLabel =
              points.length <= 7 ||
              p.index === 0 ||
              p.index === points.length - 1 ||
              p.index % step === 0;

            return (
              <g
                key={p.day}
                onMouseEnter={() => setHoveredIndex(p.index)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                <rect
                  x={p.x - Math.max(16, plotW / Math.max(points.length, 2) / 2)}
                  y={padTop}
                  width={Math.max(32, plotW / Math.max(points.length, 2))}
                  height={plotH}
                  fill="transparent"
                />
                {showLabel && (
                  <text
                    x={p.x}
                    y={height - 8}
                    textAnchor="middle"
                    fill={isActive ? "#F4F4F5" : "#71717A"}
                    fontSize="11"
                  >
                    {formatAxisDate(p.day)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
