import { AgentRunStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fetchNewArticles, type SourceFetchResult } from "@/lib/ai-agent/fetcher";
import {
  analyzePendingArticles,
  type AnalyzeArticleResult,
} from "@/lib/ai-agent/analyzer";

export interface PipelineOptions {
  triggerType?: string;
  maxPerSource?: number;
  maxAnalyze?: number;
  skipFetch?: boolean;
  skipAnalyze?: boolean;
  retryFailed?: boolean;
}

export interface PipelineExecutionReport {
  runId: string;
  status: AgentRunStatus;
  articlesFetched: number;
  articlesAnalyzed: number;
  attemptedAnalyze: number;
  durationMs: number;
  sourceResults: SourceFetchResult[];
  analysisResults: AnalyzeArticleResult[];
  errorMessage: string | null;
}

/**
 * Orkestrator penuh AI Agent:
 * 1. Membuka audit record di tabel `agent_runs` (status = RUNNING)
 * 2. Menarik berita RSS baru + deduplikasi ke `articles`
 * 3. Menganalisis antrean `PENDING` via Custom OpenAI-Compatible LLM
 * 4. Menutup audit record di `agent_runs` dengan status akhir (SUCCESS / PARTIAL / FAILED)
 */
export async function runGeopoliticalAgentPipeline(
  options: PipelineOptions = {}
): Promise<PipelineExecutionReport> {
  const startedAt = Date.now();
  const maxPerSource = Math.min(Math.max(options.maxPerSource ?? 4, 1), 15);
  const maxAnalyze = Math.min(Math.max(options.maxAnalyze ?? 5, 1), 20);

  const run = await prisma.agentRun.create({
    data: {
      status: AgentRunStatus.RUNNING,
      triggerType: options.triggerType ?? "MANUAL",
    },
  });

  const errors: string[] = [];
  let articlesFetched = 0;
  let sourceResults: SourceFetchResult[] = [];
  let articlesAnalyzed = 0;
  let attemptedAnalyze = 0;
  let analysisResults: AnalyzeArticleResult[] = [];

  try {
    // Tahap 1: RSS News Ingestion
    if (!options.skipFetch) {
      const fetchSummary = await fetchNewArticles(run.id, maxPerSource);
      articlesFetched = fetchSummary.totalInserted;
      sourceResults = fetchSummary.sourceResults;

      for (const sr of sourceResults) {
        if (sr.error) {
          errors.push(`[Fetch ${sr.sourceName}] ${sr.error}`);
        }
      }
    }

    // Tahap 2: Custom LLM Analysis
    if (!options.skipAnalyze) {
      const analyzeSummary = await analyzePendingArticles(
        maxAnalyze,
        Boolean(options.retryFailed)
      );
      attemptedAnalyze = analyzeSummary.attempted;
      articlesAnalyzed = analyzeSummary.succeeded;
      analysisResults = analyzeSummary.results;

      for (const ar of analysisResults) {
        if (!ar.success && ar.error) {
          errors.push(`[Analyze] ${ar.error}`);
        }
      }
    }

    // Tentukan status akhir run secara akurat
    let finalStatus: AgentRunStatus = AgentRunStatus.SUCCESS;
    if (errors.length > 0) {
      const allAnalysisFailed = attemptedAnalyze > 0 && articlesAnalyzed === 0;
      const allFetchFailed =
        sourceResults.length > 0 && sourceResults.every((s) => Boolean(s.error));

      finalStatus =
        allAnalysisFailed || allFetchFailed
          ? AgentRunStatus.FAILED
          : AgentRunStatus.PARTIAL;
    }

    const errorMessage = errors.length > 0 ? errors.slice(0, 5).join(" | ") : null;

    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: finalStatus,
        articlesFetched,
        articlesAnalyzed,
        errorMessage,
        finishedAt: new Date(),
      },
    });

    return {
      runId: run.id,
      status: finalStatus,
      articlesFetched,
      articlesAnalyzed,
      attemptedAnalyze,
      durationMs: Date.now() - startedAt,
      sourceResults,
      analysisResults,
      errorMessage,
    };
  } catch (error) {
    const fatalMessage =
      error instanceof Error ? error.message : "Pipeline mengalami kesalahan fatal";

    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: AgentRunStatus.FAILED,
        articlesFetched,
        articlesAnalyzed,
        errorMessage: fatalMessage,
        finishedAt: new Date(),
      },
    });

    return {
      runId: run.id,
      status: AgentRunStatus.FAILED,
      articlesFetched,
      articlesAnalyzed,
      attemptedAnalyze,
      durationMs: Date.now() - startedAt,
      sourceResults,
      analysisResults,
      errorMessage: fatalMessage,
    };
  }
}
