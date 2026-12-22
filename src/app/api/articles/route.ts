import { NextResponse } from "next/server";
import { ArticleStatus, Prisma, RiskLevel, SentimentLabel } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const region = searchParams.get("region");
    const risk = searchParams.get("risk");
    const sentiment = searchParams.get("sentiment");
    const status = searchParams.get("status");
    const q = searchParams.get("q")?.trim();
    const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 25), 1), 100);

    const where: Prisma.ArticleWhereInput = {};
    const analysisFilter: Prisma.AnalysisWhereInput = {};

    if (region && region !== "ALL") {
      analysisFilter.primaryRegion = region;
    }
    if (risk && risk !== "ALL" && Object.values(RiskLevel).includes(risk as RiskLevel)) {
      analysisFilter.riskLevel = risk as RiskLevel;
    }
    if (
      sentiment &&
      sentiment !== "ALL" &&
      Object.values(SentimentLabel).includes(sentiment as SentimentLabel)
    ) {
      analysisFilter.sentimentLabel = sentiment as SentimentLabel;
    }
    if (Object.keys(analysisFilter).length > 0) {
      where.analysis = analysisFilter;
    }

    if (
      status &&
      status !== "ALL" &&
      Object.values(ArticleStatus).includes(status as ArticleStatus)
    ) {
      where.status = status as ArticleStatus;
    }

    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { contentSnippet: { contains: q, mode: "insensitive" } },
      ];
    }

    const articles = await prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      take: limit,
      include: {
        source: { select: { id: true, name: true, countryCode: true, credibilityTier: true } },
        analysis: true,
        actors: { include: { actor: true } },
        topics: { include: { topic: true } },
      },
    });

    return NextResponse.json({ count: articles.length, articles });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat daftar artikel";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
