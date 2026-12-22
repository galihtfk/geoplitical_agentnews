"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Eye,
  Globe2,
  Hash,
  Loader2,
  Play,
  Plus,
  Terminal,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import type { DashboardSnapshot } from "@/lib/dashboard-data";
import { SentimentTrendChart } from "@/components/dashboard/SentimentTrendChart";

interface DashboardWorkspaceProps {
  snapshot: DashboardSnapshot;
}

type WorkspaceTab = "briefing" | "agent" | "schema";

interface AgentActionBanner {
  tone: "success" | "warning" | "error";
  title: string;
  detail: string;
}

interface LlmTestResult {
  ok: boolean;
  resolvedModel?: string;
  latencyMs?: number;
  sampleReply?: string;
  error?: string;
}

const RISK_PILL_STYLES: Record<string, string> = {
  CRITICAL: "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25",
  HIGH: "text-[#FBBF24] bg-[#FBBF24]/14 border-[#FBBF24]/25",
  MEDIUM: "text-[#60A5FA] bg-[#60A5FA]/14 border-[#60A5FA]/25",
  LOW: "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25",
};

const SENTIMENT_PILL_STYLES: Record<
  string,
  { pill: string; dot: string; label: string }
> = {
  POSITIVE: {
    pill: "text-[#34D399] bg-[#34D399]/12 border-[#34D399]/22",
    dot: "bg-[#34D399]",
    label: "Cooperative",
  },
  NEUTRAL: {
    pill: "text-[#D4D4D8] bg-[#1E1E26] border-white/[0.08]",
    dot: "bg-[#A1A1AA]",
    label: "Balanced",
  },
  NEGATIVE: {
    pill: "text-[#F87171] bg-[#F87171]/12 border-[#F87171]/22",
    dot: "bg-[#F87171]",
    label: "Escalatory",
  },
};

const RUN_STATUS_STYLES: Record<string, string> = {
  SUCCESS: "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25",
  PARTIAL: "text-[#FBBF24] bg-[#FBBF24]/14 border-[#FBBF24]/25",
  FAILED: "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25",
  RUNNING: "text-[#A78BFA] bg-[#A78BFA]/14 border-[#A78BFA]/25",
};

const AVATAR_TINTS = [
  "bg-[#251E38] text-[#C4B5FD] border-[#A78BFA]/30",
  "bg-[#142922] text-[#6EE7B7] border-[#34D399]/30",
  "bg-[#172538] text-[#93C5FD] border-[#60A5FA]/30",
  "bg-[#2D2112] text-[#FCD34D] border-[#FBBF24]/30",
  "bg-[#2D161B] text-[#FCA5A5] border-[#F87171]/30",
];

function getActorInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function formatSentimentScore(score: number | null): string {
  if (score === null) return "--";
  return score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2);
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatRiskLabel(level: string): string {
  return level.charAt(0) + level.slice(1).toLowerCase();
}

function MiniBarSpark({ values }: { values: number[] }) {
  const bars = values.length > 0 ? values.slice(-7) : [2, 4, 3, 5, 4, 6, 4];
  const max = Math.max(...bars, 1);

  return (
    <svg
      width="58"
      height="28"
      viewBox="0 0 58 28"
      aria-hidden="true"
      className="shrink-0"
    >
      {bars.map((val, idx) => {
        const h = Math.max(5, Math.round((val / max) * 24));
        const x = idx * 8 + 2;
        const y = 26 - h;
        const isLast = idx === bars.length - 1;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width="4.5"
            height={h}
            rx="2"
            fill={isLast ? "#A78BFA" : "rgba(139, 92, 246, 0.55)"}
          />
        );
      })}
    </svg>
  );
}

function MiniLineSpark({ scores }: { scores: number[] }) {
  const pts =
    scores.length >= 2 ? scores.slice(-8) : [-0.2, 0.1, -0.05, 0.25, 0.18, 0.4];
  const w = 66;
  const h = 28;
  const coords = pts.map((s, idx) => {
    const clamped = Math.max(-1, Math.min(1, s));
    const x = 3 + (idx / (pts.length - 1)) * (w - 6);
    const y = 4 + ((1 - clamped) / 2) * (h - 8);
    return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  });

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d={coords.join(" ")}
        fill="none"
        stroke="#A78BFA"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DashboardWorkspace({ snapshot }: DashboardWorkspaceProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const hasAnimatedRef = useRef(false);
  const regionFilterId = useId();
  const riskFilterId = useId();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    snapshot.dbConnected ? "briefing" : "schema"
  );
  const [selectedRegion, setSelectedRegion] = useState<string>("ALL");
  const [selectedRisk, setSelectedRisk] = useState<string>("ALL");
  const [isRunningAgent, setIsRunningAgent] = useState(false);
  const [isFetchingOnly, setIsFetchingOnly] = useState(false);
  const [isTestingLlm, setIsTestingLlm] = useState(false);
  const [banner, setBanner] = useState<AgentActionBanner | null>(null);
  const [llmTestResult, setLlmTestResult] = useState<LlmTestResult | null>(
    null
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          "[data-stagger]",
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.3,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity",
          }
        );
      }, el);
      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const a of snapshot.recentArticles) {
      if (a.primaryRegion) set.add(a.primaryRegion);
    }
    for (const r of snapshot.regionalBreakdown) {
      if (r.region) set.add(r.region);
    }
    return Array.from(set).sort();
  }, [snapshot.recentArticles, snapshot.regionalBreakdown]);

  const filteredArticles = useMemo(() => {
    return snapshot.recentArticles.filter((article) => {
      if (selectedRegion !== "ALL" && article.primaryRegion !== selectedRegion) {
        return false;
      }
      if (selectedRisk !== "ALL" && article.riskLevel !== selectedRisk) {
        return false;
      }
      return true;
    });
  }, [snapshot.recentArticles, selectedRegion, selectedRisk]);

  const coveragePct = useMemo(() => {
    if (!snapshot.dbConnected || snapshot.kpis.totalArticles === 0) return 0;
    const analyzed = Math.max(
      0,
      snapshot.kpis.totalArticles - snapshot.kpis.pendingArticles
    );
    return Math.round((analyzed / snapshot.kpis.totalArticles) * 100);
  }, [
    snapshot.dbConnected,
    snapshot.kpis.totalArticles,
    snapshot.kpis.pendingArticles,
  ]);

  async function triggerPipeline(options: {
    skipAnalyze?: boolean;
    retryFailed?: boolean;
  }) {
    if (!snapshot.dbConnected) {
      setBanner({
        tone: "error",
        title: "PostgreSQL lokal belum aktif",
        detail:
          "Jalankan `npx prisma dev -n geopolitical_news` di terminal terlebih dahulu.",
      });
      return;
    }

    const fetchOnly = Boolean(options.skipAnalyze);
    if (fetchOnly) {
      setIsFetchingOnly(true);
    } else {
      setIsRunningAgent(true);
    }
    setBanner(null);

    try {
      const response = await fetch("/api/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxPerSource: 4,
          maxAnalyze: 4,
          skipAnalyze: fetchOnly,
          retryFailed: Boolean(options.retryFailed),
        }),
      });

      const data = (await response.json()) as {
        status?: string;
        articlesFetched?: number;
        articlesAnalyzed?: number;
        durationMs?: number;
        errorMessage?: string | null;
        error?: string;
      };

      if (!response.ok && response.status !== 207) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const fetched = data.articlesFetched ?? 0;
      const analyzed = data.articlesAnalyzed ?? 0;
      const durationSec = ((data.durationMs ?? 0) / 1000).toFixed(1);

      if (data.status === "FAILED") {
        setBanner({
          tone: "error",
          title: `Dispatch cycle failed (${durationSec}s)`,
          detail:
            data.errorMessage ||
            "Periksa konfigurasi LLM_BASE_URL, LLM_API_KEY, dan LLM_MODEL di .env.",
        });
      } else if (data.status === "PARTIAL") {
        setBanner({
          tone: "warning",
          title: `Partial cycle (${durationSec}s) — ${fetched} fetched, ${analyzed} analyzed`,
          detail: data.errorMessage || "Sebagian feed atau analisis tertunda.",
        });
      } else {
        setBanner({
          tone: "success",
          title: fetchOnly
            ? `RSS fetch complete (${durationSec}s) — ${fetched} new dispatches`
            : `Intelligence cycle complete (${durationSec}s) — ${fetched} fetched, ${analyzed} analyzed`,
          detail: fetchOnly
            ? "Dispatches stored as PENDING in `articles` with URL deduplication."
            : "Executive summaries, sentiment polarity, and actor relations committed to PostgreSQL.",
        });
      }

      router.refresh();
    } catch (error) {
      setBanner({
        tone: "error",
        title: "Pipeline execution interrupted",
        detail:
          error instanceof Error
            ? error.message
            : "Kesalahan jaringan lokal.",
      });
    } finally {
      setIsRunningAgent(false);
      setIsFetchingOnly(false);
    }
  }

  async function handleTestLlm() {
    setIsTestingLlm(true);
    setLlmTestResult(null);

    try {
      const response = await fetch("/api/llm/test", { method: "POST" });
      const data = (await response.json()) as LlmTestResult;
      setLlmTestResult(data);
      if (activeTab !== "agent") {
        setBanner({
          tone: data.ok ? "success" : "error",
          title: data.ok
            ? `LLM endpoint online (${data.latencyMs}ms)`
            : "LLM endpoint unreachable",
          detail: data.ok
            ? `Connected to ${data.resolvedModel}`
            : data.error || "Periksa pengaturan LLM di .env.",
        });
      }
    } catch (error) {
      setLlmTestResult({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menghubungi endpoint.",
      });
    } finally {
      setIsTestingLlm(false);
    }
  }

  return (
    <div ref={rootRef} className="space-y-6">
      {/* Top Page Title & Action Toolbar (1 Primary + Max 3 Secondary Controls) */}
      <header className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-white leading-tight">
              Dashboard
            </h1>
            <p className="text-[13.5px] text-[#A1A1AA] mt-0.5">
              Global foreign affairs dispatches, sentiment trajectory, and actor
              escalation index.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => triggerPipeline({ skipAnalyze: false })}
              disabled={
                isRunningAgent || isFetchingOnly || !snapshot.dbConnected
              }
              className="btn-primary"
            >
              {isRunningAgent ? (
                <Loader2
                  size={14}
                  strokeWidth={2}
                  className="animate-spin"
                />
              ) : (
                <Play size={13} strokeWidth={2.25} />
              )}
              <span>{isRunningAgent ? "Running..." : "Run Dispatch"}</span>
            </button>

            <button
              type="button"
              onClick={() => triggerPipeline({ skipAnalyze: true })}
              disabled={
                isFetchingOnly || isRunningAgent || !snapshot.dbConnected
              }
              className="btn-secondary"
            >
              {isFetchingOnly ? (
                <Loader2
                  size={14}
                  strokeWidth={1.75}
                  className="animate-spin"
                />
              ) : (
                <Download size={14} strokeWidth={1.75} />
              )}
              <span>Fetch RSS</span>
            </button>

            <button
              type="button"
              onClick={handleTestLlm}
              disabled={isTestingLlm}
              className="btn-secondary"
            >
              {isTestingLlm ? (
                <Loader2
                  size={14}
                  strokeWidth={1.75}
                  className="animate-spin"
                />
              ) : (
                <Zap size={14} strokeWidth={1.75} />
              )}
              <span>Ping LLM</span>
            </button>

            <Link href="/feed" className="btn-secondary">
              <span>Archive</span>
              <ArrowUpRight size={14} strokeWidth={1.75} />
            </Link>
          </div>
        </div>

        {/* Sub-Navigation Pill Tabs + Unified Page-Level Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div
            role="tablist"
            aria-label="Mode tampilan dashboard"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: "briefing", label: "Overview" },
                { id: "agent", label: "Agent & LLM" },
                { id: "schema", label: "Schema (9)" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 h-8 text-[13px] font-medium rounded-full border transition-colors duration-130 focus-ring cursor-pointer ${
                    active
                      ? "bg-[#1D1D24] text-white border-white/[0.1]"
                      : "text-[#A1A1AA] border-transparent hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "briefing" && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={regionFilterId} className="sr-only">
                Filter kawasan geopolitik
              </label>
              <select
                id={regionFilterId}
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="ui-input h-8 text-xs rounded-full px-3.5 bg-[#121216]"
              >
                <option value="ALL">All theaters</option>
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>

              <label htmlFor={riskFilterId} className="sr-only">
                Filter tingkat risiko
              </label>
              <select
                id={riskFilterId}
                value={selectedRisk}
                onChange={(e) => setSelectedRisk(e.target.value)}
                className="ui-input h-8 text-xs rounded-full px-3.5 bg-[#121216]"
              >
                <option value="ALL">All risk levels</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          )}
        </div>
      </header>

      {/* Live Pipeline Feedback Toast Banner */}
      {banner && (
        <div
          role="status"
          aria-live="polite"
          className={`bento-card px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            banner.tone === "success"
              ? "border-[#34D399]/30 bg-[#34D399]/[0.06]"
              : banner.tone === "warning"
              ? "border-[#FBBF24]/30 bg-[#FBBF24]/[0.06]"
              : "border-[#F87171]/30 bg-[#F87171]/[0.06]"
          }`}
        >
          <div className="flex items-start gap-2.5 text-sm">
            {banner.tone === "success" ? (
              <CheckCircle2
                size={16}
                strokeWidth={1.75}
                className="text-[#34D399] shrink-0 mt-0.5"
              />
            ) : banner.tone === "warning" ? (
              <AlertTriangle
                size={16}
                strokeWidth={1.75}
                className="text-[#FBBF24] shrink-0 mt-0.5"
              />
            ) : (
              <XCircle
                size={16}
                strokeWidth={1.75}
                className="text-[#F87171] shrink-0 mt-0.5"
              />
            )}
            <div className="space-y-0.5">
              <p className="font-medium text-white text-[13px]">
                {banner.title}
              </p>
              <p className="text-xs text-[#A1A1AA] max-w-[68ch] break-words">
                {banner.detail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="pill-action shrink-0 self-end sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Offline Database Advisory */}
      {!snapshot.dbConnected && (
        <section
          aria-label="Status koneksi database lokal"
          className="bento-card p-5 border-[#FBBF24]/30 space-y-3"
          data-stagger
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={18}
              strokeWidth={1.75}
              className="text-[#FBBF24] shrink-0 mt-0.5"
            />
            <div className="space-y-1">
              <h2 className="text-[15px] font-semibold text-white">
                Local PostgreSQL database is offline
              </h2>
              <p className="text-xs text-[#A1A1AA] max-w-[66ch] leading-relaxed">
                Start the Prisma local PostgreSQL instance so dispatches,
                sentiment analytics, and AI Agent runs can load.
              </p>
            </div>
          </div>

          <div className="inset-well p-3.5 overflow-x-auto">
            <pre className="font-code text-xs text-[#E4E4E7] leading-6">
              {`npx prisma dev -n geopolitical_news`}
            </pre>
          </div>
        </section>
      )}

      {/* KPI Bento Row (4 Distinct Cards with Micro-Charts & Monogram Counts) */}
      <section
        aria-label="Indikator utama situasi geopolitik"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
        data-stagger
      >
        {/* Card 1: Dispatches Indexed + Mini Bar Chart */}
        <div className="bento-card p-4.5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Dispatches indexed
            </span>
            <span className="tabular-nums-sans px-2 py-0.5 rounded-full bg-[#34D399]/14 border border-[#34D399]/25 text-[11px] font-medium text-[#34D399]">
              {snapshot.kpis.activeSources} RSS active
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <p className="text-[32px] font-semibold tracking-tight tabular-nums-sans text-white leading-none">
              {snapshot.dbConnected ? snapshot.kpis.totalArticles : "--"}
            </p>
            <MiniBarSpark
              values={snapshot.dailyTrend.map((d) => d.articleCount)}
            />
          </div>
        </div>

        {/* Card 2: Analysis Coverage + Mini Line Sparkline */}
        <div className="bento-card p-4.5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Analysis coverage
            </span>
            <span
              className={`tabular-nums-sans px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                snapshot.kpis.pendingArticles === 0
                  ? "bg-[#34D399]/14 border-[#34D399]/25 text-[#34D399]"
                  : "bg-[#FBBF24]/14 border-[#FBBF24]/25 text-[#FBBF24]"
              }`}
            >
              {snapshot.kpis.pendingArticles === 0
                ? "Synced"
                : `${snapshot.kpis.pendingArticles} queued`}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <p className="text-[32px] font-semibold tracking-tight tabular-nums-sans text-white leading-none">
              {snapshot.dbConnected ? `${coveragePct}%` : "--"}
            </p>
            <MiniLineSpark
              scores={snapshot.dailyTrend.map((d) => d.avgSentiment)}
            />
          </div>
        </div>

        {/* Card 3: Escalation Alerts + Top Actor Monograms with Counts */}
        <div className="bento-card p-4.5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              High-risk alerts
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F87171]/14 border border-[#F87171]/25 text-[11px] font-medium text-[#F87171]">
              High &amp; Critical
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <p className="text-[32px] font-semibold tracking-tight tabular-nums-sans text-white leading-none">
              {snapshot.dbConnected ? snapshot.kpis.highRiskCount : "--"}
            </p>
            {snapshot.topActors.length > 0 && (
              <div className="flex items-end gap-2">
                {snapshot.topActors.slice(0, 3).map((actor, idx) => (
                  <div
                    key={actor.id}
                    className="flex flex-col items-center gap-1"
                    title={`${actor.name}: ${actor.mentionCount} citations`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border flex items-center justify-center text-[9.5px] font-semibold ${
                        AVATAR_TINTS[idx % AVATAR_TINTS.length]
                      }`}
                    >
                      {(actor.isoCode ?? getActorInitials(actor.name)).slice(
                        0,
                        2
                      )}
                    </span>
                    <span className="tabular-nums-sans text-[10.5px] text-[#A1A1AA] leading-none">
                      {actor.mentionCount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Card 4: Mean Polarity & Pipeline Status */}
        <div className="bento-card p-4.5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Mean polarity
            </span>
            <span
              className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                RUN_STATUS_STYLES[snapshot.kpis.lastRunStatus ?? ""] ??
                "bg-white/[0.06] border-white/[0.1] text-[#D4D4D8]"
              }`}
            >
              {snapshot.kpis.lastRunStatus
                ? formatRiskLabel(snapshot.kpis.lastRunStatus)
                : "Standby"}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <p
              className={`text-[32px] font-semibold tracking-tight tabular-nums-sans leading-none ${
                snapshot.kpis.avgSentiment === null
                  ? "text-white"
                  : snapshot.kpis.avgSentiment > 0.1
                  ? "text-[#34D399]"
                  : snapshot.kpis.avgSentiment < -0.1
                  ? "text-[#F87171]"
                  : "text-white"
              }`}
            >
              {formatSentimentScore(snapshot.kpis.avgSentiment)}
            </p>
            <span className="text-[11.5px] text-[#71717A] tabular-nums-sans text-right">
              {snapshot.kpis.lastRunAt
                ? formatShortDate(snapshot.kpis.lastRunAt)
                : "No runs yet"}
            </span>
          </div>
        </div>
      </section>

      {/* VIEW 1: OVERVIEW (BENTO TRAJECTORY + THEATERS + DISPATCH CARDS) */}
      {activeTab === "briefing" && (
        <div className="space-y-6">
          {/* Middle Bento Split: Hero Trajectory Chart (7 cols) + Regional Theaters (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7 flex flex-col [&>section]:flex-1">
              <SentimentTrendChart
                data={snapshot.dailyTrend}
                avgSentiment={snapshot.kpis.avgSentiment}
                totalArticles={snapshot.kpis.totalArticles}
                highRiskCount={snapshot.kpis.highRiskCount}
              />
            </div>

            {/* Regional Theaters ("Accounts"-Style Stacked Rows Card) */}
            <section
              aria-label="Polaritas per teater kawasan"
              className="lg:col-span-5 bento-card p-5 sm:p-6 flex flex-col justify-between"
              data-stagger
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#A1A1AA]">
                    <Globe2
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#71717A]"
                    />
                    <span>Regional theaters</span>
                  </div>
                  <Link href="/sources" className="pill-action">
                    <Plus size={12} strokeWidth={2} />
                    <span>New Source</span>
                  </Link>
                </div>

                <div className="mt-4 space-y-2.5">
                  {snapshot.regionalBreakdown.length === 0 ? (
                    <div className="bento-inner p-4 text-xs text-[#71717A]">
                      No regional aggregations recorded yet.
                    </div>
                  ) : (
                    snapshot.regionalBreakdown.slice(0, 4).map((item) => {
                      const isSelected = selectedRegion === item.region;
                      const isPos = item.avgSentiment > 0.1;
                      const isNeg = item.avgSentiment < -0.1;

                      return (
                        <button
                          key={item.region}
                          type="button"
                          onClick={() =>
                            setSelectedRegion((prev) =>
                              prev === item.region ? "ALL" : item.region
                            )
                          }
                          className={`w-full bento-inner px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors duration-130 focus-ring cursor-pointer ${
                            isSelected
                              ? "border-white/[0.24] bg-[#1F1F27]"
                              : "hover:border-white/[0.14] hover:bg-[#1B1B22]"
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-[#22222B] border border-white/[0.08] flex items-center justify-center text-[11px] font-semibold text-[#D4D4D8] shrink-0">
                              {getActorInitials(item.region)}
                            </span>
                            <span className="text-[13.5px] font-medium text-[#F4F4F5] truncate">
                              {item.region}
                            </span>
                          </span>

                          <span className="flex items-center gap-3 shrink-0 tabular-nums-sans">
                            <span className="text-[13.5px] font-medium text-white">
                              {item.count}{" "}
                              <span className="text-xs text-[#71717A] font-normal">
                                dispatches
                              </span>
                            </span>
                            <span
                              className={`text-xs font-medium min-w-[54px] text-right ${
                                isPos
                                  ? "text-[#34D399]"
                                  : isNeg
                                  ? "text-[#F87171]"
                                  : "text-[#A1A1AA]"
                              }`}
                            >
                              {isPos ? "↗ " : isNeg ? "↘ " : "→ "}
                              {formatSentimentScore(item.avgSentiment)}
                            </span>
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#71717A]">
                <span className="tabular-nums-sans">
                  Viewing {Math.min(4, snapshot.regionalBreakdown.length)} of{" "}
                  {snapshot.regionalBreakdown.length} theaters
                  {selectedRegion !== "ALL" && ` · Filtered: ${selectedRegion}`}
                </span>
                <Link
                  href="/feed"
                  className="inline-flex items-center gap-1 text-[#A1A1AA] hover:text-white focus-ring rounded"
                >
                  <span>All Dispatches</span>
                  <ArrowUpRight size={13} strokeWidth={1.75} />
                </Link>
              </div>
            </section>
          </div>

          {/* Bottom Split: Latest Dispatches ("My day" Cards, 8 cols) + Key Actors & Watchlists (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 8 Cols: Task-Style Dispatch Cards */}
            <section
              aria-label="Daftar analisis berita terbaru"
              className="lg:col-span-8 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[17px] font-semibold tracking-tight text-white">
                    Latest dispatches
                  </h2>
                  {selectedRegion !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setSelectedRegion("ALL")}
                      className="px-2.5 py-0.5 rounded-full bg-white/[0.08] text-xs text-[#D4D4D8] hover:text-white focus-ring"
                    >
                      {selectedRegion} ×
                    </button>
                  )}
                </div>
                <Link href="/feed" className="pill-action">
                  View all
                </Link>
              </div>

              {filteredArticles.length === 0 ? (
                <div className="bento-card p-8 text-center text-sm text-[#A1A1AA]">
                  {snapshot.dbConnected
                    ? "No dispatches match the active theater or risk filter."
                    : "Start local PostgreSQL to load analyzed intelligence dispatches."}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredArticles.slice(0, 6).map((article) => {
                    const sentimentMeta = article.sentimentLabel
                      ? SENTIMENT_PILL_STYLES[article.sentimentLabel]
                      : null;

                    return (
                      <article
                        key={article.id}
                        data-stagger
                        className="bento-card interactive-card p-4 sm:p-5 space-y-3.5"
                      >
                        {/* Top Metadata Pill + Right Counters */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#18181F] border border-white/[0.07] text-xs text-[#A1A1AA] tabular-nums-sans">
                            <Clock
                              size={12}
                              strokeWidth={1.75}
                              className="text-[#71717A]"
                            />
                            <span>{formatShortDate(article.publishedAt)}</span>
                            <span aria-hidden="true" className="text-zinc-600">
                              ·
                            </span>
                            <span className="text-[#D4D4D8] font-medium">
                              {article.sourceName}
                            </span>
                          </span>

                          <div className="flex items-center gap-3 text-xs text-[#71717A] tabular-nums-sans">
                            <span
                              className="inline-flex items-center gap-1"
                              title="Extracted actors"
                            >
                              <Users size={13} strokeWidth={1.75} />
                              <span>{article.actors.length}</span>
                            </span>
                            <span
                              className="inline-flex items-center gap-1"
                              title="Mapped topics"
                            >
                              <Hash size={13} strokeWidth={1.75} />
                              <span>{article.topics.length}</span>
                            </span>
                            <a
                              href={article.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Buka sumber asli: ${article.title}`}
                              className="text-[#71717A] hover:text-white focus-ring rounded"
                            >
                              <ExternalLink size={13} strokeWidth={1.75} />
                            </a>
                          </div>
                        </div>

                        {/* Dispatch Title & Summary */}
                        <div className="space-y-1.5">
                          <h3 className="text-[15.5px] sm:text-[16.5px] font-medium text-[#F4F4F5] leading-snug tracking-tight">
                            <Link
                              href={`/articles/${article.id}`}
                              className="hover:text-white focus-ring rounded"
                            >
                              {article.title}
                            </Link>
                          </h3>

                          {article.executiveSummary && (
                            <p className="text-[13px] text-[#A1A1AA] leading-relaxed line-clamp-2 max-w-[72ch]">
                              {article.executiveSummary}
                            </p>
                          )}
                        </div>

                        {/* Bottom Pill Badges + Overlapping Actor Monograms */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {article.riskLevel && (
                              <span
                                className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${
                                  RISK_PILL_STYLES[article.riskLevel]
                                }`}
                              >
                                {formatRiskLabel(article.riskLevel)}
                              </span>
                            )}

                            {sentimentMeta ? (
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-medium tabular-nums-sans ${sentimentMeta.pill}`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`w-1.5 h-1.5 rounded-full ${sentimentMeta.dot}`}
                                />
                                <span>
                                  {sentimentMeta.label}{" "}
                                  {formatSentimentScore(article.sentimentScore)}
                                </span>
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full border border-white/[0.08] bg-[#1A1A22] text-xs text-[#A1A1AA]">
                                {formatRiskLabel(article.status)}
                              </span>
                            )}

                            {article.primaryRegion && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#18181F] border border-white/[0.07] text-xs text-[#A1A1AA]">
                                {article.primaryRegion}
                              </span>
                            )}
                          </div>

                          {article.actors.length > 0 && (
                            <div className="flex items-center -space-x-1.5">
                              {article.actors.slice(0, 4).map((actor, idx) => (
                                <span
                                  key={`${article.id}-${actor.name}`}
                                  title={`${actor.name} (${actor.role})`}
                                  className={`w-6 h-6 rounded-full border flex items-center justify-center text-[9.5px] font-semibold ring-2 ring-[#121216] ${
                                    AVATAR_TINTS[idx % AVATAR_TINTS.length]
                                  }`}
                                >
                                  {getActorInitials(actor.name)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right 4 Cols: Key Actors (2x2 Asset Bento Grid) + Strategic Watchlists */}
            <aside className="lg:col-span-4 space-y-4">
              {/* Key Actors ("My Assets"-Style 2x2 Bento Tiles with Subtle Watermark) */}
              <section
                aria-label="Frekuensi aktor geopolitik"
                className="bento-card p-5 space-y-3.5"
                data-stagger
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[14px] font-medium text-[#E4E4E7]">
                    <Users
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#71717A]"
                    />
                    <span>Key actors</span>
                  </div>
                  <Link href="/feed" className="pill-action">
                    View all
                  </Link>
                </div>

                {snapshot.topActors.length === 0 ? (
                  <p className="text-xs text-[#71717A]">
                    No actors extracted yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {snapshot.topActors.slice(0, 6).map((actor) => {
                      const watermark = (
                        actor.isoCode ?? getActorInitials(actor.name)
                      ).toUpperCase();
                      return (
                        <Link
                          key={actor.id}
                          href={`/feed?q=${encodeURIComponent(actor.name)}`}
                          className="bento-inner p-3.5 relative overflow-hidden hover:border-white/[0.14] hover:bg-[#1C1C23] transition-colors duration-130 focus-ring block"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-medium text-[#D4D4D8] truncate">
                              {actor.name}
                            </span>
                            <span
                              className={`text-[10px] font-medium shrink-0 ${
                                actor.actorType === "STATE"
                                  ? "text-[#34D399]"
                                  : "text-[#60A5FA]"
                              }`}
                            >
                              {actor.actorType}
                            </span>
                          </div>
                          <p className="text-[22px] font-semibold tabular-nums-sans text-white leading-tight mt-2">
                            {actor.mentionCount}
                            <span className="text-[11px] font-normal text-[#71717A] ml-1">
                              mentions
                            </span>
                          </p>
                          <span
                            aria-hidden="true"
                            className="absolute -right-1 -bottom-2 text-[30px] font-bold tracking-tighter text-white/[0.04] select-none pointer-events-none leading-none"
                          >
                            {watermark}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Strategic Watchlists ("Recent mentions"-Style Stacked List) */}
              <section
                aria-label="Ambang pantauan isu strategis"
                className="bento-card p-5 space-y-3.5"
                data-stagger
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[14px] font-medium text-[#E4E4E7]">
                    <Eye
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#71717A]"
                    />
                    <span>Strategic watchlists</span>
                  </div>
                  <Link href="/sources" className="pill-action">
                    Configure
                  </Link>
                </div>

                {snapshot.watchlists.length === 0 ? (
                  <p className="text-xs text-[#71717A]">
                    No active watchlists configured.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {snapshot.watchlists.map((w, idx) => (
                      <div
                        key={w.id}
                        className="flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-full border flex items-center justify-center text-[10px] font-semibold shrink-0 mt-0.5 ${
                              AVATAR_TINTS[idx % AVATAR_TINTS.length]
                            }`}
                          >
                            {getActorInitials(w.label)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-[#F4F4F5] truncate">
                              {w.label}
                            </p>
                            <p className="text-xs text-[#A1A1AA] truncate mt-0.5">
                              <span className="text-[#A78BFA] font-medium">
                                @{w.keyword}
                              </span>
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full border text-[10.5px] font-medium shrink-0 ${
                            RISK_PILL_STYLES[w.minRiskLevel] ??
                            RISK_PILL_STYLES.MEDIUM
                          }`}
                        >
                          &ge; {formatRiskLabel(w.minRiskLevel)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </aside>
          </div>
        </div>
      )}

      {/* VIEW 2: AGENT & CUSTOM LLM DIAGNOSTICS */}
      {activeTab === "agent" && (
        <div className="space-y-5">
          <section
            aria-label="Diagnostik Custom OpenAI-Compatible Endpoint"
            className="bento-card p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Inference Gateway &amp; RSS Controls
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  OpenAI-compatible endpoint diagnostics and manual ingestion
                  triggers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestLlm}
                  disabled={isTestingLlm}
                  className="btn-secondary text-xs"
                >
                  {isTestingLlm ? (
                    <Loader2
                      size={14}
                      strokeWidth={1.75}
                      className="animate-spin"
                    />
                  ) : (
                    <Zap size={14} strokeWidth={1.75} />
                  )}
                  <span>{isTestingLlm ? "Testing..." : "Ping Endpoint"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerPipeline({ skipAnalyze: true })}
                  disabled={
                    isFetchingOnly || isRunningAgent || !snapshot.dbConnected
                  }
                  className="btn-secondary text-xs"
                >
                  {isFetchingOnly ? (
                    <Loader2
                      size={14}
                      strokeWidth={1.75}
                      className="animate-spin"
                    />
                  ) : (
                    <Download size={14} strokeWidth={1.75} />
                  )}
                  <span>
                    {isFetchingOnly ? "Fetching RSS..." : "Fetch RSS Only"}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bento-inner p-3.5 space-y-1">
                <p className="text-xs text-[#71717A]">Target endpoint</p>
                <p className="font-code text-xs text-[#F4F4F5] break-all">
                  {snapshot.llmConfig.baseUrl}/chat/completions
                </p>
              </div>
              <div className="bento-inner p-3.5 space-y-1">
                <p className="text-xs text-[#71717A]">Configured model</p>
                <p className="font-code text-xs text-[#A78BFA]">
                  {snapshot.llmConfig.model}
                </p>
              </div>
              <div className="bento-inner p-3.5 space-y-1">
                <p className="text-xs text-[#71717A]">Credential status</p>
                <p className="font-code text-xs text-[#34D399]">
                  {snapshot.llmConfig.hasApiKey
                    ? "API key configured"
                    : "No key set"}
                </p>
              </div>
            </div>

            {llmTestResult && (
              <div
                role="status"
                aria-live="polite"
                className={`inset-well p-3.5 text-xs space-y-1 border ${
                  llmTestResult.ok
                    ? "border-[#34D399]/35"
                    : "border-[#F87171]/35"
                }`}
              >
                {llmTestResult.ok ? (
                  <>
                    <p className="font-medium text-[#34D399] tabular-nums-sans">
                      Endpoint online · {llmTestResult.latencyMs}ms ·{" "}
                      {llmTestResult.resolvedModel}
                    </p>
                    <p className="font-code text-[#A1A1AA] break-all">
                      {llmTestResult.sampleReply}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-medium text-[#F87171]">
                      Endpoint connection failed
                    </p>
                    <p className="text-[#A1A1AA] break-words">
                      {llmTestResult.error}
                    </p>
                  </>
                )}
              </div>
            )}
          </section>

          <section
            aria-label="Riwayat eksekusi AI Agent"
            className="bento-card overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">
                Recent pipeline runs
              </h2>
              <Link href="/agent-logs" className="pill-action">
                <span>Full Console</span>
                <ArrowUpRight size={12} strokeWidth={1.75} />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06] text-xs text-[#71717A]">
                    <th className="py-3 px-5 font-medium">Timestamp</th>
                    <th className="py-3 px-5 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium">Trigger</th>
                    <th className="py-3 px-5 font-medium text-right">
                      Fetched
                    </th>
                    <th className="py-3 px-5 font-medium text-right">
                      Analyzed
                    </th>
                    <th className="py-3 px-5 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {snapshot.recentRuns.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 px-5 text-xs text-[#71717A] text-center"
                      >
                        No records in agent_runs yet.
                      </td>
                    </tr>
                  ) : (
                    snapshot.recentRuns.map((run) => (
                      <tr
                        key={run.id}
                        className="hover:bg-white/[0.025] transition-colors"
                      >
                        <td className="py-3 px-5 tabular-nums-sans text-xs text-[#E4E4E7] whitespace-nowrap">
                          {formatShortDate(run.startedAt)}
                        </td>
                        <td className="py-3 px-5 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                              RUN_STATUS_STYLES[run.status] ??
                              RUN_STATUS_STYLES.RUNNING
                            }`}
                          >
                            {formatRiskLabel(run.status)}
                          </span>
                        </td>
                        <td className="py-3 px-5 font-code text-xs text-[#A1A1AA] whitespace-nowrap">
                          {run.triggerType}
                        </td>
                        <td className="py-3 px-5 tabular-nums-sans text-xs text-right text-white">
                          {run.articlesFetched}
                        </td>
                        <td className="py-3 px-5 tabular-nums-sans text-xs text-right text-[#34D399]">
                          {run.articlesAnalyzed}
                        </td>
                        <td className="py-3 px-5 text-xs text-[#A1A1AA] max-w-sm truncate">
                          {run.errorMessage ?? "OK"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* VIEW 3: POSTGRESQL RELATIONAL SCHEMA */}
      {activeTab === "schema" && (
        <section
          aria-label="Inspektor arsitektur tabel PostgreSQL"
          className="bento-card overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Database
                size={16}
                strokeWidth={1.75}
                className="text-[#A78BFA]"
              />
              <div>
                <h2 className="text-[15px] font-semibold text-white">
                  PostgreSQL Relational Schema (9 Tables)
                </h2>
                <p className="text-xs text-[#71717A]">
                  Live row counts and relational cardinality across the database.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-code text-[#71717A]">
              <Terminal size={13} strokeWidth={1.75} />
              prisma/schema.prisma
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-xs text-[#71717A]">
                  <th className="py-3 px-5 font-medium">Table</th>
                  <th className="py-3 px-5 font-medium">Cardinality</th>
                  <th className="py-3 px-5 font-medium">Purpose</th>
                  <th className="py-3 px-5 font-medium text-right">Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {snapshot.schemaSummary.map((row) => (
                  <tr
                    key={row.table}
                    className="hover:bg-white/[0.025] transition-colors"
                  >
                    <td className="py-3 px-5 font-code text-xs font-medium text-white whitespace-nowrap">
                      {row.table}
                    </td>
                    <td className="py-3 px-5 font-code text-xs text-[#A78BFA] whitespace-nowrap">
                      {row.relationType}
                    </td>
                    <td className="py-3 px-5 text-xs text-[#A1A1AA] max-w-md">
                      {row.purpose}
                    </td>
                    <td className="py-3 px-5 tabular-nums-sans text-xs text-right font-semibold text-white whitespace-nowrap">
                      {row.rows !== null ? row.rows : "--"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs text-[#71717A]">
            <span>
              Inspect foreign keys visually:{" "}
              <code className="font-code text-[#D4D4D8]">
                npm run db:studio
              </code>
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("briefing")}
              className="pill-action"
            >
              <span>Back to Overview</span>
              <ArrowUpRight size={12} strokeWidth={1.75} />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
