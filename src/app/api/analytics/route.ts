import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface DailyTrendRow {
  day: Date;
  article_count: bigint;
  avg_sentiment: number;
  high_risk_count: bigint;
}

interface TopActorRow {
  id: string;
  name: string;
  actor_type: string;
  iso_code: string | null;
  region: string;
  mention_count: bigint;
}

/**
 * GET /api/analytics
 * Contoh query agregasi PostgreSQL nyata menggunakan DATE_TRUNC, GROUP BY, AVG, dan INNER JOIN.
 */
export async function GET() {
  try {
    const [dailyTrendRaw, topActorsRaw, riskCounts, statusCounts] =
      await Promise.all([
        prisma.$queryRaw<DailyTrendRow[]>`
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
        prisma.$queryRaw<TopActorRow[]>`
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
          LIMIT 10
        `,
        prisma.analysis.groupBy({
          by: ["riskLevel"],
          _count: { _all: true },
        }),
        prisma.article.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
      ]);

    const dailyTrend = dailyTrendRaw.map((row) => ({
      day: new Date(row.day).toISOString().slice(0, 10),
      articleCount: Number(row.article_count),
      avgSentiment: Number(row.avg_sentiment ?? 0),
      highRiskCount: Number(row.high_risk_count),
    }));

    const topActors = topActorsRaw.map((row) => ({
      id: row.id,
      name: row.name,
      actorType: row.actor_type,
      isoCode: row.iso_code,
      region: row.region,
      mentionCount: Number(row.mention_count),
    }));

    return NextResponse.json({
      dailyTrend,
      topActors,
      riskDistribution: riskCounts.map((r) => ({
        riskLevel: r.riskLevel,
        count: r._count._all,
      })),
      articleStatuses: statusCounts.map((s) => ({
        status: s.status,
        count: s._count._all,
      })),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghitung analitik PostgreSQL";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
