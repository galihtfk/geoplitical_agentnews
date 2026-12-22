"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Loader2,
  Play,
  RotateCw,
  XCircle,
  Zap,
} from "lucide-react";
import type { PublicLlmConfig } from "@/lib/ai-agent/llm-client";
import type { AgentRunSummary } from "@/lib/dashboard-data";

interface AgentLogsConsoleProps {
  llmConfig: PublicLlmConfig;
  runs: AgentRunSummary[];
  queueCounts: {
    analyzed: number;
    pending: number;
    failed: number;
  };
}

const RUN_STATUS_STYLES: Record<string, string> = {
  SUCCESS: "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25",
  PARTIAL: "text-[#FBBF24] bg-[#FBBF24]/14 border-[#FBBF24]/25",
  FAILED: "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25",
  RUNNING: "text-[#A78BFA] bg-[#A78BFA]/14 border-[#A78BFA]/25",
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(iso));
}

function formatDuration(startIso: string, endIso: string | null): string {
  if (!endIso) return "--";
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (ms < 0) return "--";
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatStatusLabel(status: string): string {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function AgentLogsConsole({
  llmConfig,
  runs,
  queueCounts,
}: AgentLogsConsoleProps) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  async function runAction(label: string, payload: Record<string, unknown>) {
    setBusyAction(label);
    setNotice(null);

    try {
      const res = await fetch("/api/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        status?: string;
        articlesFetched?: number;
        articlesAnalyzed?: number;
        errorMessage?: string | null;
        error?: string;
      };

      if (!res.ok && res.status !== 207) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      setNotice({
        tone: data.status === "FAILED" ? "error" : "success",
        text: `Cycle ${data.status}: ${data.articlesFetched ?? 0} fetched, ${
          data.articlesAnalyzed ?? 0
        } analyzed.${data.errorMessage ? ` Note: ${data.errorMessage}` : ""}`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Agent execution failed.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function testLlm() {
    setBusyAction("test");
    setNotice(null);
    try {
      const res = await fetch("/api/llm/test", { method: "POST" });
      const data = (await res.json()) as {
        ok?: boolean;
        resolvedModel?: string;
        latencyMs?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "LLM endpoint did not respond");
      }
      setNotice({
        tone: "success",
        text: `Endpoint online (${data.latencyMs}ms) — active model: ${data.resolvedModel}`,
      });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to ping LLM.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Action Toolbar (1 Primary + 3 Secondary Controls) */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-white leading-tight">
            Agent Console
          </h1>
          <p className="text-[13.5px] text-[#A1A1AA] mt-0.5">
            Orchestrate RSS ingestion, retry queued LLM analyses, and audit{" "}
            <code className="font-code text-xs text-[#E4E4E7]">agent_runs</code>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction("full", { maxPerSource: 4, maxAnalyze: 5 })}
            className="btn-primary text-xs"
          >
            {busyAction === "full" ? (
              <Loader2 size={14} strokeWidth={2} className="animate-spin" />
            ) : (
              <Play size={13} strokeWidth={2.25} />
            )}
            <span>Run Full Dispatch</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runAction("retry", {
                skipFetch: true,
                retryFailed: true,
                maxAnalyze: 6,
              })
            }
            className="btn-secondary text-xs"
          >
            {busyAction === "retry" ? (
              <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />
            ) : (
              <RotateCw size={13} strokeWidth={1.75} />
            )}
            <span>Process Queue</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runAction("fetch", { skipAnalyze: true, maxPerSource: 5 })
            }
            className="btn-secondary text-xs"
          >
            {busyAction === "fetch" ? (
              <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />
            ) : (
              <Download size={13} strokeWidth={1.75} />
            )}
            <span>Fetch RSS</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={testLlm}
            className="btn-secondary text-xs"
          >
            {busyAction === "test" ? (
              <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />
            ) : (
              <Zap size={13} strokeWidth={1.75} />
            )}
            <span>Ping LLM</span>
          </button>
        </div>
      </header>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`bento-card px-4 py-3 flex items-center gap-2.5 text-xs ${
            notice.tone === "success"
              ? "border-[#34D399]/30 bg-[#34D399]/[0.06] text-white"
              : "border-[#F87171]/30 bg-[#F87171]/[0.06] text-white"
          }`}
        >
          {notice.tone === "success" ? (
            <CheckCircle2
              size={15}
              strokeWidth={1.75}
              className="text-[#34D399] shrink-0"
            />
          ) : (
            <XCircle
              size={15}
              strokeWidth={1.75}
              className="text-[#F87171] shrink-0"
            />
          )}
          <span className="break-words">{notice.text}</span>
        </div>
      )}

      {/* 4 Bento KPI Cards */}
      <section
        aria-label="Status antrean pemrosesan artikel"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
      >
        <div className="bento-card p-4.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Analyzed corpus
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#34D399]/14 border border-[#34D399]/25 text-[11px] font-medium text-[#34D399]">
              Committed
            </span>
          </div>
          <p className="text-[32px] font-semibold tracking-tight tabular-nums-sans text-white leading-none">
            {queueCounts.analyzed}
          </p>
        </div>

        <div className="bento-card p-4.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Pending queue
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FBBF24]/14 border border-[#FBBF24]/25 text-[11px] font-medium text-[#FBBF24]">
              Awaiting LLM
            </span>
          </div>
          <p className="text-[32px] font-semibold tracking-tight tabular-nums-sans text-white leading-none">
            {queueCounts.pending}
          </p>
        </div>

        <div className="bento-card p-4.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Failed dispatches
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F87171]/14 border border-[#F87171]/25 text-[11px] font-medium text-[#F87171]">
              Retryable
            </span>
          </div>
          <p className="text-[32px] font-semibold tracking-tight tabular-nums-sans text-white leading-none">
            {queueCounts.failed}
          </p>
        </div>

        <div className="bento-card p-4.5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#A1A1AA]">
              Active model
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#A78BFA]/14 border border-[#A78BFA]/25 text-[11px] font-medium text-[#A78BFA]">
              {llmConfig.isLocalEndpoint ? "Local" : "Custom"}
            </span>
          </div>
          <div className="min-w-0">
            <p
              className="font-code text-sm font-medium text-white truncate"
              title={llmConfig.model}
            >
              {llmConfig.model}
            </p>
            <p
              className="font-code text-[11px] text-[#71717A] truncate mt-0.5"
              title={llmConfig.baseUrl}
            >
              {llmConfig.baseUrl}
            </p>
          </div>
        </div>
      </section>

      {/* Audit Log Bento Card */}
      <section className="bento-card overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <div>
            <h2 className="text-[15.5px] font-semibold text-white">
              Execution audit history
            </h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              PostgreSQL <code className="font-code text-[#A1A1AA]">agent_runs</code>{" "}
              session log
            </p>
          </div>
          <span className="text-xs text-[#71717A] tabular-nums-sans">
            {runs.length} sessions
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-xs text-[#71717A]">
                <th className="py-3 px-5 font-medium">Started at</th>
                <th className="py-3 px-5 font-medium">Status</th>
                <th className="py-3 px-5 font-medium">Trigger</th>
                <th className="py-3 px-5 font-medium text-right">Duration</th>
                <th className="py-3 px-5 font-medium text-right">Fetched</th>
                <th className="py-3 px-5 font-medium text-right">Analyzed</th>
                <th className="py-3 px-5 font-medium">Diagnostic note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {runs.map((run) => (
                <tr
                  key={run.id}
                  className="hover:bg-white/[0.025] transition-colors"
                >
                  <td className="py-3.5 px-5 tabular-nums-sans text-xs text-[#F4F4F5] whitespace-nowrap">
                    {formatDate(run.startedAt)}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                        RUN_STATUS_STYLES[run.status] ??
                        RUN_STATUS_STYLES.RUNNING
                      }`}
                    >
                      {formatStatusLabel(run.status)}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 font-code text-xs text-[#A1A1AA]">
                    {run.triggerType}
                  </td>
                  <td className="py-3.5 px-5 tabular-nums-sans text-xs text-right text-[#A1A1AA]">
                    {formatDuration(run.startedAt, run.finishedAt)}
                  </td>
                  <td className="py-3.5 px-5 tabular-nums-sans text-xs text-right text-white">
                    {run.articlesFetched}
                  </td>
                  <td className="py-3.5 px-5 tabular-nums-sans text-xs text-right text-[#34D399]">
                    {run.articlesAnalyzed}
                  </td>
                  <td className="py-3.5 px-5 text-xs text-[#A1A1AA] max-w-md truncate">
                    {run.errorMessage ?? "OK"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
