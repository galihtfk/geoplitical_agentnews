import Parser from "rss-parser";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const parser = new Parser({
  timeout: 15_000,
  headers: {
    "User-Agent": "GeoPulseDesk/1.0 (+Geopolitical Research Monitor)",
    Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
  },
});

export interface SourceFetchResult {
  sourceName: string;
  fetchedCount: number;
  insertedCount: number;
  error?: string;
}

export interface FetchSummary {
  totalInserted: number;
  sourceResults: SourceFetchResult[];
}

function cleanSnippet(raw?: string): string | null {
  if (!raw) return null;
  const stripped = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!stripped) return null;
  return stripped.slice(0, 1200);
}

/**
 * Mengambil artikel terbaru dari semua sumber media aktif di tabel `sources`
 * dan menyimpannya ke tabel `articles` dengan deduplikasi di level query + DB constraint.
 */
export async function fetchNewArticles(
  agentRunId: string,
  maxPerSource = 5
): Promise<FetchSummary> {
  const activeSources = await prisma.source.findMany({
    where: { isActive: true },
    orderBy: { credibilityTier: "asc" },
  });

  const sourceResults: SourceFetchResult[] = [];
  let totalInserted = 0;

  for (const source of activeSources) {
    try {
      const feed = await parser.parseURL(source.rssUrl);
      const items = (feed.items ?? []).slice(0, maxPerSource);

      const candidates = items
        .map((item) => {
          const url = item.link?.trim();
          const title = item.title?.trim();
          if (!url || !title) return null;

          const parsedDate = item.isoDate || item.pubDate;
          const publishedAt = parsedDate ? new Date(parsedDate) : new Date();
          const validPublishedAt = Number.isNaN(publishedAt.getTime())
            ? new Date()
            : publishedAt;

          return {
            sourceId: source.id,
            agentRunId,
            title: title.slice(0, 500),
            url,
            contentSnippet: cleanSnippet(item.contentSnippet || item.content),
            author: (item.creator || item.author)?.slice(0, 180) ?? null,
            status: ArticleStatus.PENDING,
            publishedAt: validPublishedAt,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (candidates.length === 0) {
        sourceResults.push({
          sourceName: source.name,
          fetchedCount: 0,
          insertedCount: 0,
        });
        continue;
      }

      // Konsep Database: `skipDuplicates: true` memanfaatkan UNIQUE INDEX pada `articles.url`
      // (setara PostgreSQL `INSERT ... ON CONFLICT (url) DO NOTHING`)
      const created = await prisma.article.createMany({
        data: candidates,
        skipDuplicates: true,
      });

      totalInserted += created.count;
      sourceResults.push({
        sourceName: source.name,
        fetchedCount: candidates.length,
        insertedCount: created.count,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal mengunduh RSS feed";
      sourceResults.push({
        sourceName: source.name,
        fetchedCount: 0,
        insertedCount: 0,
        error: message,
      });
    }
  }

  return {
    totalInserted,
    sourceResults,
  };
}
