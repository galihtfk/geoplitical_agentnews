import { prisma } from "@/lib/prisma";
import {
  getPublicLlmConfig,
  type PublicLlmConfig,
} from "@/lib/ai-agent/llm-client";

import type { DailyTrendPoint } from "@/components/dashboard/SentimentTrendChart";

export interface TopActorSummary {
  id: string;
  name: string;
  actorType: string;
  isoCode: string | null;
  region: string;
  mentionCount: number;
}

export interface DashboardArticleRow {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  status: "PENDING" | "ANALYZED" | "FAILED";
  publishedAt: string;
  executiveSummary: string | null;
  sentimentLabel: "POSITIVE" | "NEUTRAL" | "NEGATIVE" | null;
  sentimentScore: number | null;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | null;
  primaryRegion: string | null;
  actors: Array<{ name: string; role: string }>;
  topics: string[];
}

export interface AgentRunSummary {
  id: string;
  status: "RUNNING" | "SUCCESS" | "PARTIAL" | "FAILED";
  triggerType: string;
  articlesFetched: number;
  articlesAnalyzed: number;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface RegionalBreakdown {
  region: string;
  count: number;
  avgSentiment: number;
  highRiskCount: number;
}

export interface TableCountSummary {
  table: string;
  relationType: string;
  purpose: string;
  rows: number | null;
}

export interface DashboardSnapshot {
  dbConnected: boolean;
  dbError: string | null;
  llmConfig: PublicLlmConfig;
  kpis: {
    totalArticles: number;
    pendingArticles: number;
    avgSentiment: number | null;
    highRiskCount: number;
    activeSources: number;
    lastRunStatus: string | null;
    lastRunAt: string | null;
  };
  regionalBreakdown: RegionalBreakdown[];
  dailyTrend: DailyTrendPoint[];
  topActors: TopActorSummary[];
  recentArticles: DashboardArticleRow[];
  recentRuns: AgentRunSummary[];
  watchlists: Array<{
    id: string;
    label: string;
    keyword: string;
    minRiskLevel: string;
    isActive: boolean;
  }>;
  schemaSummary: TableCountSummary[];
}

const SCHEMA_METADATA: Array<Omit<TableCountSummary, "rows">> = [
  {
    table: "sources",
    relationType: "1:N -> articles",
    purpose: "Media internasional, URL RSS unik, dan tier kredibilitas",
  },
  {
    table: "articles",
    relationType: "N:1 sources, 1:1 analyses",
    purpose: "Berita mentah dengan deduplikasi berbasis constraint UNIQUE(url)",
  },
  {
    table: "analyses",
    relationType: "1:1 extension -> articles",
    purpose: "Ringkasan AI, skor sentimen (-1..+1), risk level, & raw JSONB",
  },
  {
    table: "actors",
    relationType: "M:N <-> articles",
    purpose: "Entitas negara (STATE), IGO (ASEAN/UN/NATO), & aktor non-negara",
  },
  {
    table: "article_actors",
    relationType: "Junction (Composite PK)",
    purpose: "Relasi artikel-aktor beserta peran (PROTAGONIST/TARGET/MEDIATOR)",
  },
  {
    table: "topics",
    relationType: "M:N <-> articles",
    purpose: "Taksonomi isu Hubungan Internasional (maritim, dagang, energi)",
  },
  {
    table: "article_topics",
    relationType: "Junction (Composite PK)",
    purpose: "Penghubung banyak-ke-banyak antara artikel dan kategori isu",
  },
  {
    table: "watchlists",
    relationType: "Standalone config",
    purpose: "Kata kunci pemantauan analis beserta ambang risiko minimum",
  },
  {
    table: "agent_runs",
    relationType: "1:N -> articles (Audit)",
    purpose: "Log eksekusi pipeline AI Agent (jumlah fetch, analisis, error)",
  },
];

export async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  const llmConfig = getPublicLlmConfig();

  try {
    const [
      sourcesCount,
      articlesCount,
      pendingArticles,
      analysesCount,
      actorsCount,
      articleActorsCount,
      topicsCount,
      articleTopicsCount,
      watchlistsCount,
      agentRunsCount,
      activeSources,
      sentimentAgg,
      highRiskCount,
      recentRuns,
      articles,
      watchlists,
      allAnalyses,
      dailyTrendRaw,
      topActorsRaw,
    ] = await Promise.all([
      prisma.source.count(),
      prisma.article.count(),
      prisma.article.count({ where: { status: { in: ["PENDING", "FAILED"] } } }),
      prisma.analysis.count(),
      prisma.actor.count(),
      prisma.articleActor.count(),
      prisma.topic.count(),
      prisma.articleTopic.count(),
      prisma.watchlist.count(),
      prisma.agentRun.count(),
      prisma.source.count({ where: { isActive: true } }),
      prisma.analysis.aggregate({ _avg: { sentimentScore: true } }),
      prisma.analysis.count({
        where: { riskLevel: { in: ["HIGH", "CRITICAL"] } },
      }),
      prisma.agentRun.findMany({
        orderBy: { startedAt: "desc" },
        take: 10,
      }),
      prisma.article.findMany({
        take: 12,
        orderBy: { publishedAt: "desc" },
        include: {
          source: { select: { name: true } },
          analysis: true,
          actors: { include: { actor: { select: { name: true } } } },
          topics: { include: { topic: { select: { name: true } } } },
        },
      }),
      prisma.watchlist.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.analysis.findMany({
        select: {
          primaryRegion: true,
          sentimentScore: true,
          riskLevel: true,
        },
      }),
      prisma.$queryRaw<
        Array<{
          day: Date;
          article_count: bigint;
          avg_sentiment: number;
          high_risk_count: bigint;
        }>
      >`
        SELECT
          DATE_TRUNC('day', a.published_at) AS day,
          COUNT(*)::bigint AS article_count,
          ROUND(AVG(an.sentiment_score)::numeric, 2)::float AS avg_sentiment,
          COUNT(*) FILTER (WHERE an.risk_level IN ('HIGH', 'CRITICAL'))::bigint AS high_risk_count
        FROM articles a
        INNER JOIN analyses an ON an.article_id = a.id
        GROUP BY DATE_TRUNC('day', a.published_at)
        ORDER BY day ASC
        LIMIT 30
      `,
      prisma.$queryRaw<
        Array<{
          id: string;
          name: string;
          actor_type: string;
          iso_code: string | null;
          region: string;
          mention_count: bigint;
        }>
      >`
        SELECT
          ac.id,
          ac.name,
          ac.actor_type::text AS actor_type,
          ac.iso_code,
          ac.region,
          COUNT(aa.article_id)::bigint AS mention_count
        FROM actors ac
        INNER JOIN article_actors aa ON aa.actor_id = ac.id
        GROUP BY ac.id, ac.name, ac.actor_type, ac.iso_code, ac.region
        ORDER BY mention_count DESC, ac.name ASC
        LIMIT 8
      `,
    ]);

    const latestRun = recentRuns[0] ?? null;

    const regionMap = new Map<
      string,
      { count: number; totalSentiment: number; highRiskCount: number }
    >();
    for (const row of allAnalyses) {
      const entry = regionMap.get(row.primaryRegion) ?? {
        count: 0,
        totalSentiment: 0,
        highRiskCount: 0,
      };
      entry.count += 1;
      entry.totalSentiment += row.sentimentScore;
      if (row.riskLevel === "HIGH" || row.riskLevel === "CRITICAL") {
        entry.highRiskCount += 1;
      }
      regionMap.set(row.primaryRegion, entry);
    }

    const regionalBreakdown: RegionalBreakdown[] = Array.from(regionMap.entries())
      .map(([region, stats]) => ({
        region,
        count: stats.count,
        avgSentiment: Number((stats.totalSentiment / stats.count).toFixed(2)),
        highRiskCount: stats.highRiskCount,
      }))
      .sort((a, b) => b.count - a.count);

    const countsByTable: Record<string, number> = {
      sources: sourcesCount,
      articles: articlesCount,
      analyses: analysesCount,
      actors: actorsCount,
      article_actors: articleActorsCount,
      topics: topicsCount,
      article_topics: articleTopicsCount,
      watchlists: watchlistsCount,
      agent_runs: agentRunsCount,
    };

    return {
      dbConnected: true,
      dbError: null,
      llmConfig,
      kpis: {
        totalArticles: articlesCount,
        pendingArticles,
        avgSentiment:
          sentimentAgg._avg.sentimentScore !== null
            ? Number(sentimentAgg._avg.sentimentScore.toFixed(2))
            : null,
        highRiskCount,
        activeSources,
        lastRunStatus: latestRun?.status ?? null,
        lastRunAt: latestRun?.startedAt.toISOString() ?? null,
      },
      regionalBreakdown,
      dailyTrend: dailyTrendRaw.map((row) => ({
        day: new Date(row.day).toISOString().slice(0, 10),
        articleCount: Number(row.article_count),
        avgSentiment: Number(row.avg_sentiment ?? 0),
        highRiskCount: Number(row.high_risk_count),
      })),
      topActors: topActorsRaw.map((row) => ({
        id: row.id,
        name: row.name,
        actorType: row.actor_type,
        isoCode: row.iso_code,
        region: row.region,
        mentionCount: Number(row.mention_count),
      })),
      recentArticles: articles.map((a) => ({
        id: a.id,
        title: a.title,
        url: a.url,
        sourceName: a.source.name,
        status: a.status,
        publishedAt: a.publishedAt.toISOString(),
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
      recentRuns: recentRuns.map((run) => ({
        id: run.id,
        status: run.status,
        triggerType: run.triggerType,
        articlesFetched: run.articlesFetched,
        articlesAnalyzed: run.articlesAnalyzed,
        errorMessage: run.errorMessage,
        startedAt: run.startedAt.toISOString(),
        finishedAt: run.finishedAt?.toISOString() ?? null,
      })),
      watchlists: watchlists.map((w) => ({
        id: w.id,
        label: w.label,
        keyword: w.keyword,
        minRiskLevel: w.minRiskLevel,
        isActive: w.isActive,
      })),
      schemaSummary: SCHEMA_METADATA.map((item) => ({
        ...item,
        rows: countsByTable[item.table] ?? 0,
      })),
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Koneksi PostgreSQL tidak tersedia.";

    return {
      dbConnected: false,
      dbError: message,
      llmConfig,
      kpis: {
        totalArticles: 0,
        pendingArticles: 0,
        avgSentiment: null,
        highRiskCount: 0,
        activeSources: 0,
        lastRunStatus: null,
        lastRunAt: null,
      },
      regionalBreakdown: [],
      dailyTrend: [],
      topActors: [],
      recentArticles: [],
      recentRuns: [],
      watchlists: [],
      schemaSummary: SCHEMA_METADATA.map((item) => ({
        ...item,
        rows: null,
      })),
    };
  }
}
