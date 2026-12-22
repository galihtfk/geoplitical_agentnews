import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPublicLlmConfig } from "@/lib/ai-agent/llm-client";
import { AppShell } from "@/components/layout/AppShell";
import {
  NewsFeedExplorer,
  type FeedArticleItem,
} from "@/components/feed/NewsFeedExplorer";

async function loadFeedData(): Promise<{
  dbConnected: boolean;
  items: FeedArticleItem[];
  totalCount: number;
  pendingCount: number;
  allActors: string[];
}> {
  try {
    const [articles, totalCount, pendingCount, actors] = await Promise.all([
      prisma.article.findMany({
        orderBy: { publishedAt: "desc" },
        take: 150,
        include: {
          source: { select: { name: true } },
          analysis: true,
          actors: { include: { actor: { select: { name: true } } } },
          topics: { include: { topic: { select: { name: true } } } },
        },
      }),
      prisma.article.count(),
      prisma.article.count({
        where: { status: { in: ["PENDING", "FAILED"] } },
      }),
      prisma.actor.findMany({
        orderBy: { name: "asc" },
        select: { name: true },
      }),
    ]);

    return {
      dbConnected: true,
      items: articles.map((a) => ({
        id: a.id,
        title: a.title,
        url: a.url,
        sourceName: a.source.name,
        status: a.status,
        publishedAt: a.publishedAt.toISOString(),
        createdAt: a.createdAt.toISOString(),
        executiveSummary: a.analysis?.executiveSummary ?? null,
        sentimentLabel: a.analysis?.sentimentLabel ?? null,
        sentimentScore: a.analysis?.sentimentScore ?? null,
        riskLevel: a.analysis?.riskLevel ?? null,
        primaryRegion: a.analysis?.primaryRegion ?? null,
        actors: a.actors.map((aa) => ({
          name: aa.actor.name,
          role: aa.role,
        })),
        topics: a.topics.map((at) => at.topic.name),
      })),
      totalCount,
      pendingCount,
      allActors: actors.map((a) => a.name),
    };
  } catch {
    return {
      dbConnected: false,
      items: [],
      totalCount: 0,
      pendingCount: 0,
      allActors: [],
    };
  }
}

async function FeedContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [sp, data] = await Promise.all([searchParams, loadFeedData()]);
  const llmConfig = getPublicLlmConfig();
  const initialQuery = typeof sp.q === "string" ? sp.q : "";

  return (
    <AppShell
      dbConnected={data.dbConnected}
      llmModel={llmConfig.model}
      isLocalLlm={llmConfig.isLocalEndpoint}
      pendingCount={data.pendingCount}
    >
      {data.dbConnected ? (
        <NewsFeedExplorer
          key={initialQuery}
          articles={data.items}
          totalCount={data.totalCount}
          allActors={data.allActors}
          initialQuery={initialQuery}
        />
      ) : (
        <div className="bento-card border-[#FBBF24]/30 p-6 text-sm text-[#A1A1AA]">
          Local PostgreSQL is not connected. Run{" "}
          <code className="font-code text-white">
            npx prisma dev -n geopolitical_news
          </code>{" "}
          and reload this page.
        </div>
      )}
    </AppShell>
  );
}

export default function FeedPage(props: PageProps<"/feed">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#09090B]">
          <div className="bento-card px-5 py-3.5 text-xs text-[#A1A1AA]">
            Loading dispatch archive...
          </div>
        </div>
      }
    >
      <FeedContent searchParams={props.searchParams} />
    </Suspense>
  );
}
