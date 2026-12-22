import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPublicLlmConfig } from "@/lib/ai-agent/llm-client";
import { AppShell } from "@/components/layout/AppShell";
import { AgentLogsConsole } from "@/components/agent/AgentLogsConsole";
import type { AgentRunSummary } from "@/lib/dashboard-data";

async function loadAgentLogsData(): Promise<{
  dbConnected: boolean;
  runs: AgentRunSummary[];
  queueCounts: { analyzed: number; pending: number; failed: number };
}> {
  try {
    const [runs, analyzed, pending, failed] = await Promise.all([
      prisma.agentRun.findMany({
        orderBy: { startedAt: "desc" },
        take: 30,
      }),
      prisma.article.count({ where: { status: "ANALYZED" } }),
      prisma.article.count({ where: { status: "PENDING" } }),
      prisma.article.count({ where: { status: "FAILED" } }),
    ]);

    return {
      dbConnected: true,
      runs: runs.map((r) => ({
        id: r.id,
        status: r.status,
        triggerType: r.triggerType,
        articlesFetched: r.articlesFetched,
        articlesAnalyzed: r.articlesAnalyzed,
        errorMessage: r.errorMessage,
        startedAt: r.startedAt.toISOString(),
        finishedAt: r.finishedAt?.toISOString() ?? null,
      })),
      queueCounts: { analyzed, pending, failed },
    };
  } catch {
    return {
      dbConnected: false,
      runs: [],
      queueCounts: { analyzed: 0, pending: 0, failed: 0 },
    };
  }
}

async function AgentLogsContent() {
  await connection();
  const llmConfig = getPublicLlmConfig();
  const data = await loadAgentLogsData();

  return (
    <AppShell
      dbConnected={data.dbConnected}
      llmModel={llmConfig.model}
      isLocalLlm={llmConfig.isLocalEndpoint}
      pendingCount={data.queueCounts.pending + data.queueCounts.failed}
    >
      {data.dbConnected ? (
        <AgentLogsConsole
          llmConfig={llmConfig}
          runs={data.runs}
          queueCounts={data.queueCounts}
        />
      ) : (
        <div className="bento-card border-[#FBBF24]/30 p-6 text-sm text-[#A1A1AA]">
          Local PostgreSQL is not connected. Run{" "}
          <code className="font-code text-white">
            npx prisma dev -n geopolitical_news
          </code>{" "}
          first.
        </div>
      )}
    </AppShell>
  );
}

export default function AgentLogsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#09090B]">
          <div className="bento-card px-5 py-3.5 text-xs text-[#A1A1AA]">
            Loading agent execution console...
          </div>
        </div>
      }
    >
      <AgentLogsContent />
    </Suspense>
  );
}
