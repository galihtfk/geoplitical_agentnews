import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPublicLlmConfig } from "@/lib/ai-agent/llm-client";
import { AppShell } from "@/components/layout/AppShell";
import {
  SourcesWatchlistManager,
  type SourceItem,
  type WatchlistItem,
} from "@/components/sources/SourcesWatchlistManager";

async function loadSourcesAndWatchlists(): Promise<{
  dbConnected: boolean;
  pendingCount: number;
  sources: SourceItem[];
  watchlists: WatchlistItem[];
}> {
  try {
    const [sources, watchlists, pendingCount] = await Promise.all([
      prisma.source.findMany({
        orderBy: [{ credibilityTier: "asc" }, { name: "asc" }],
        include: { _count: { select: { articles: true } } },
      }),
      prisma.watchlist.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.article.count({
        where: { status: { in: ["PENDING", "FAILED"] } },
      }),
    ]);

    return {
      dbConnected: true,
      pendingCount,
      sources: sources.map((s) => ({
        id: s.id,
        name: s.name,
        rssUrl: s.rssUrl,
        countryCode: s.countryCode,
        credibilityTier: s.credibilityTier,
        isActive: s.isActive,
        articleCount: s._count.articles,
      })),
      watchlists: watchlists.map((w) => ({
        id: w.id,
        label: w.label,
        keyword: w.keyword,
        minRiskLevel: w.minRiskLevel,
        isActive: w.isActive,
      })),
    };
  } catch {
    return {
      dbConnected: false,
      pendingCount: 0,
      sources: [],
      watchlists: [],
    };
  }
}

async function SourcesContent() {
  await connection();
  const llmConfig = getPublicLlmConfig();
  const data = await loadSourcesAndWatchlists();

  return (
    <AppShell
      dbConnected={data.dbConnected}
      llmModel={llmConfig.model}
      isLocalLlm={llmConfig.isLocalEndpoint}
      pendingCount={data.pendingCount}
    >
      {data.dbConnected ? (
        <SourcesWatchlistManager
          sources={data.sources}
          watchlists={data.watchlists}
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

export default function SourcesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#09090B]">
          <div className="bento-card px-5 py-3.5 text-xs text-[#A1A1AA]">
            Loading sources &amp; watchlists...
          </div>
        </div>
      }
    >
      <SourcesContent />
    </Suspense>
  );
}
