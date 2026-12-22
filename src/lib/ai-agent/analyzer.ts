import { z } from "zod";
import {
  ActorRole,
  ActorType,
  ArticleStatus,
  Prisma,
  RiskLevel,
  SentimentLabel,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { callCustomLlm, extractJsonString } from "@/lib/ai-agent/llm-client";

const ActorOutputSchema = z.object({
  name: z.string().min(2).max(120),
  actor_type: z.enum(["STATE", "IGO", "NON_STATE"]).default("STATE"),
  iso_code: z.string().max(12).nullable().optional(),
  region: z.string().min(2).max(60).default("Global"),
  role: z.enum(["PROTAGONIST", "TARGET", "MEDIATOR", "OBSERVER"]).default("OBSERVER"),
  actor_sentiment: z.enum(["POSITIVE", "NEUTRAL", "NEGATIVE"]).nullable().optional(),
});

const GeopoliticalAnalysisSchema = z.object({
  executive_summary: z.string().min(20).max(1500),
  sentiment_label: z.enum(["POSITIVE", "NEUTRAL", "NEGATIVE"]),
  sentiment_score: z.number().min(-1).max(1),
  risk_level: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  primary_region: z.string().min(2).max(60),
  actors: z.array(ActorOutputSchema).max(8).default([]),
  topics: z.array(z.string().min(2).max(80)).max(5).default([]),
});

export type GeopoliticalAnalysisOutput = z.infer<typeof GeopoliticalAnalysisSchema>;

const SYSTEM_PROMPT = `Anda adalah Analis Senior Hubungan Internasional & Risiko Geopolitik.
Tugas Anda adalah menganalisis judul dan cuplikan berita internasional lalu mengembalikan HANYA satu objek JSON valid (tanpa komentar, tanpa teks di luar JSON) dengan skema berikut:

{
  "executive_summary": "Ringkasan eksekutif 2-3 kalimat dalam Bahasa Indonesia formal dari sudut pandang studi Hubungan Internasional (implikasi diplomasi, keamanan, atau ekonomi politik).",
  "sentiment_label": "POSITIVE" | "NEUTRAL" | "NEGATIVE",
  "sentiment_score": angka desimal antara -1.00 (sangat negatif/eskalatif) sampai 1.00 (sangat positif/kooperatif),
  "risk_level": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "primary_region": pilih satu yang paling relevan dari ["Indo-Pacific", "Europe", "Middle East", "Americas", "Africa", "Global"],
  "actors": [
    {
      "name": "Nama aktor standar dalam bahasa Inggris (misal: Indonesia, China, ASEAN, European Union, United States)",
      "actor_type": "STATE" | "IGO" | "NON_STATE",
      "iso_code": "Kode ISO-3 atau singkatan singkat (opsional, misal IDN, CHN, ASEAN)",
      "region": "Indo-Pacific" | "Europe" | "Middle East" | "Americas" | "Africa" | "Global",
      "role": "PROTAGONIST" | "TARGET" | "MEDIATOR" | "OBSERVER",
      "actor_sentiment": "POSITIVE" | "NEUTRAL" | "NEGATIVE"
    }
  ],
  "topics": [
    "Pilih 1-3 kategori isu paling relevan, misal: Maritime & Territorial Security, Trade, Tariffs & Sanctions, Multilateral Diplomacy, Energy & Critical Minerals, Cyber & Semiconductor Policy, Regional Conflict & Deterrence"
  ]
}

Panduan penilaian risiko:
- CRITICAL: konflik bersenjata aktif, ancaman blokade jalur vital, krisis diplomatik/nuklir akut.
- HIGH: sanksi berat, ketegangan militer/maritim meningkat, perang dagang strategis.
- MEDIUM: friksi diplomatik, negosiasi tegang, perubahan kebijakan strategis berdampak regional.
- LOW: kerja sama bilateral/multilateral rutin, perjanjian dagang konstruktif, diplomasi stabil.`;

function slugifyTopic(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export interface AnalyzeArticleResult {
  articleId: string;
  title: string;
  success: boolean;
  error?: string;
}

export async function analyzeSingleArticle(articleId: string): Promise<AnalyzeArticleResult> {
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    include: { source: { select: { name: true } } },
  });

  if (!article) {
    return { articleId, title: "Unknown", success: false, error: "Artikel tidak ditemukan" };
  }

  try {
    const userPrompt = [
      `Sumber Media: ${article.source.name}`,
      `Tanggal Publikasi: ${article.publishedAt.toISOString()}`,
      `Judul Berita: ${article.title}`,
      `Cuplikan Konten: ${article.contentSnippet ?? "(Tidak ada cuplikan tambahan, analisis berdasarkan judul & konteks sumber)"}`,
    ].join("\n");

    const llmResult = await callCustomLlm({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.15,
      jsonMode: true,
    });

    const jsonString = extractJsonString(llmResult.content);
    const parsedJson: unknown = JSON.parse(jsonString);
    const validated = GeopoliticalAnalysisSchema.parse(parsedJson);

    // Konsep Database: ACID Transaction (`prisma.$transaction`)
    // Memastikan penyimpanan tabel `analyses` (1:1), `actors` + `article_actors` (M:N),
    // `topics` + `article_topics` (M:N), dan status `articles` berhasil semua atau rollback semua.
    await prisma.$transaction(async (tx) => {
      await tx.analysis.upsert({
        where: { articleId: article.id },
        update: {
          executiveSummary: validated.executive_summary,
          sentimentLabel: validated.sentiment_label as SentimentLabel,
          sentimentScore: Number(validated.sentiment_score.toFixed(2)),
          riskLevel: validated.risk_level as RiskLevel,
          primaryRegion: validated.primary_region,
          modelUsed: llmResult.model,
          rawAiResponse: validated as unknown as Prisma.InputJsonValue,
          analyzedAt: new Date(),
        },
        create: {
          articleId: article.id,
          executiveSummary: validated.executive_summary,
          sentimentLabel: validated.sentiment_label as SentimentLabel,
          sentimentScore: Number(validated.sentiment_score.toFixed(2)),
          riskLevel: validated.risk_level as RiskLevel,
          primaryRegion: validated.primary_region,
          modelUsed: llmResult.model,
          rawAiResponse: validated as unknown as Prisma.InputJsonValue,
        },
      });

      // Simpan relasi M:N Actors
      const seenActorIds = new Set<string>();
      for (const actorInput of validated.actors) {
        const normalizedName = actorInput.name.trim();
        if (!normalizedName) continue;

        const actor = await tx.actor.upsert({
          where: { name: normalizedName },
          update: {
            actorType: actorInput.actor_type as ActorType,
            region: actorInput.region,
            ...(actorInput.iso_code ? { isoCode: actorInput.iso_code.slice(0, 12) } : {}),
          },
          create: {
            name: normalizedName,
            actorType: actorInput.actor_type as ActorType,
            isoCode: actorInput.iso_code?.slice(0, 12) ?? null,
            region: actorInput.region,
          },
        });

        if (seenActorIds.has(actor.id)) continue;
        seenActorIds.add(actor.id);

        await tx.articleActor.upsert({
          where: {
            articleId_actorId: {
              articleId: article.id,
              actorId: actor.id,
            },
          },
          update: {
            role: actorInput.role as ActorRole,
            actorSentiment: (actorInput.actor_sentiment ?? null) as SentimentLabel | null,
          },
          create: {
            articleId: article.id,
            actorId: actor.id,
            role: actorInput.role as ActorRole,
            actorSentiment: (actorInput.actor_sentiment ?? null) as SentimentLabel | null,
          },
        });
      }

      // Simpan relasi M:N Topics
      const seenTopicIds = new Set<string>();
      for (const topicNameRaw of validated.topics) {
        const topicName = topicNameRaw.trim();
        const slug = slugifyTopic(topicName);
        if (!topicName || !slug) continue;

        const topic = await tx.topic.upsert({
          where: { slug },
          update: {},
          create: {
            name: topicName,
            slug,
          },
        });

        if (seenTopicIds.has(topic.id)) continue;
        seenTopicIds.add(topic.id);

        await tx.articleTopic.upsert({
          where: {
            articleId_topicId: {
              articleId: article.id,
              topicId: topic.id,
            },
          },
          update: {},
          create: {
            articleId: article.id,
            topicId: topic.id,
          },
        });
      }

      await tx.article.update({
        where: { id: article.id },
        data: { status: ArticleStatus.ANALYZED },
      });
    });

    return { articleId: article.id, title: article.title, success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menganalisis artikel";

    await prisma.article.update({
      where: { id: article.id },
      data: { status: ArticleStatus.FAILED },
    });

    return {
      articleId: article.id,
      title: article.title,
      success: false,
      error: message,
    };
  }
}

export async function analyzePendingArticles(
  maxAnalyze = 5,
  includeFailed = false
): Promise<{
  attempted: number;
  succeeded: number;
  results: AnalyzeArticleResult[];
}> {
  const statuses: ArticleStatus[] = includeFailed
    ? [ArticleStatus.PENDING, ArticleStatus.FAILED]
    : [ArticleStatus.PENDING];

  const queue = await prisma.article.findMany({
    where: { status: { in: statuses } },
    orderBy: { publishedAt: "desc" },
    take: maxAnalyze,
    select: { id: true },
  });

  const results: AnalyzeArticleResult[] = [];
  let succeeded = 0;

  for (const item of queue) {
    const res = await analyzeSingleArticle(item.id);
    results.push(res);
    if (res.success) succeeded += 1;
  }

  return {
    attempted: queue.length,
    succeeded,
    results,
  };
}
