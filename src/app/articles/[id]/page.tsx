import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  Clock,
  Code2,
  ExternalLink,
  Globe2,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPublicLlmConfig } from "@/lib/ai-agent/llm-client";
import { AppShell } from "@/components/layout/AppShell";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RISK_PILL_STYLES: Record<string, string> = {
  CRITICAL: "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25",
  HIGH: "text-[#FBBF24] bg-[#FBBF24]/14 border-[#FBBF24]/25",
  MEDIUM: "text-[#60A5FA] bg-[#60A5FA]/14 border-[#60A5FA]/25",
  LOW: "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25",
};

const AVATAR_TINTS = [
  "bg-[#251E38] text-[#C4B5FD] border-[#A78BFA]/30",
  "bg-[#142922] text-[#6EE7B7] border-[#34D399]/30",
  "bg-[#172538] text-[#93C5FD] border-[#60A5FA]/30",
  "bg-[#2D2112] text-[#FCD34D] border-[#FBBF24]/30",
  "bg-[#2D161B] text-[#FCA5A5] border-[#F87171]/30",
];

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatLabel(val: string): string {
  return val.charAt(0) + val.slice(1).toLowerCase();
}

async function ArticleDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const llmConfig = getPublicLlmConfig();

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const [article, pendingCount] = await Promise.all([
    prisma.article.findUnique({
      where: { id },
      include: {
        source: true,
        analysis: true,
        actors: { include: { actor: true } },
        topics: { include: { topic: true } },
      },
    }),
    prisma.article.count({
      where: { status: { in: ["PENDING", "FAILED"] } },
    }),
  ]);

  if (!article) {
    notFound();
  }

  return (
    <AppShell
      dbConnected={true}
      llmModel={llmConfig.model}
      isLocalLlm={llmConfig.isLocalEndpoint}
      pendingCount={pendingCount}
    >
      <div className="space-y-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/feed" className="btn-secondary text-xs">
            <ArrowLeft size={14} strokeWidth={1.75} />
            <span>Back to Dispatch Feed</span>
          </Link>

          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary text-xs"
          >
            <span>Open Original Wire</span>
            <ExternalLink size={13} strokeWidth={1.75} />
          </a>
        </div>

        {/* Hero Dossier Bento Card */}
        <header className="bento-card p-6 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#18181F] border border-white/[0.07] text-xs text-[#A1A1AA] tabular-nums-sans">
                <Clock
                  size={12}
                  strokeWidth={1.75}
                  className="text-[#71717A]"
                />
                <span>{formatDateTime(article.publishedAt)}</span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="text-[#E4E4E7] font-medium">
                  {article.source.name}
                </span>
              </span>

              {article.analysis?.primaryRegion && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#18181F] border border-white/[0.07] text-xs text-[#D4D4D8]">
                  <Globe2
                    size={12}
                    strokeWidth={1.75}
                    className="text-[#71717A]"
                  />
                  <span>{article.analysis.primaryRegion}</span>
                </span>
              )}
            </div>

            {article.analysis && (
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-xs font-medium tabular-nums-sans ${
                    article.analysis.sentimentLabel === "POSITIVE"
                      ? "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25"
                      : article.analysis.sentimentLabel === "NEGATIVE"
                      ? "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25"
                      : "text-[#D4D4D8] bg-[#1E1E26] border-white/[0.09]"
                  }`}
                >
                  {formatLabel(article.analysis.sentimentLabel)}{" "}
                  {article.analysis.sentimentScore > 0 ? "+" : ""}
                  {article.analysis.sentimentScore.toFixed(2)}
                </span>

                <span
                  className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${
                    RISK_PILL_STYLES[article.analysis.riskLevel] ??
                    RISK_PILL_STYLES.MEDIUM
                  }`}
                >
                  {formatLabel(article.analysis.riskLevel)} risk
                </span>
              </div>
            )}
          </div>

          <h1 className="text-xl sm:text-[26px] font-semibold tracking-tight text-white leading-[1.28] max-w-[54ch]">
            {article.title}
          </h1>

          {article.topics.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {article.topics.map((t) => (
                <span
                  key={t.topicId}
                  className="text-xs px-2.5 py-0.5 rounded-full bg-[#18181F] border border-white/[0.07] text-[#A1A1AA]"
                >
                  #{t.topic.slug}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* Two-Column Assessment + Actor Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-7 bento-card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
              <h2 className="text-[15px] font-semibold text-white">
                Executive assessment
              </h2>
              <span className="font-code text-xs text-[#71717A]">
                1:1 analyses · {article.status}
              </span>
            </div>

            {article.analysis ? (
              <div className="space-y-4">
                <p className="text-[14.5px] text-[#E4E4E7] max-w-[68ch] leading-[1.72]">
                  {article.analysis.executiveSummary}
                </p>

                <div className="pt-3.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-[#71717A]">
                  <span>
                    Model:{" "}
                    <strong className="font-code text-[#A78BFA] font-normal">
                      {article.analysis.modelUsed}
                    </strong>
                  </span>
                  <span className="tabular-nums-sans">
                    Analyzed {formatDateTime(article.analysis.analyzedAt)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#A1A1AA]">
                This dispatch is currently{" "}
                <code className="font-code text-white">{article.status}</code>{" "}
                and awaits AI analysis.
              </p>
            )}

            {article.contentSnippet && (
              <div className="pt-4 border-t border-white/[0.06] space-y-2">
                <span className="text-xs font-medium text-[#71717A] block">
                  Original wire excerpt
                </span>
                <blockquote className="bento-inner p-3.5 text-xs text-[#A1A1AA] max-w-[68ch] leading-relaxed">
                  {article.contentSnippet}
                </blockquote>
              </div>
            )}
          </section>

          {/* M:N Actor Junction Matrix */}
          <section className="lg:col-span-5 bento-card p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
              <div className="flex items-center gap-2">
                <Users
                  size={15}
                  strokeWidth={1.75}
                  className="text-[#71717A]"
                />
                <h2 className="text-[15px] font-semibold text-white">
                  Extracted actors
                </h2>
              </div>
              <span className="text-xs text-[#71717A] tabular-nums-sans">
                {article.actors.length} entities
              </span>
            </div>

            {article.actors.length === 0 ? (
              <p className="text-xs text-[#71717A]">
                No state or international actors extracted for this dispatch.
              </p>
            ) : (
              <div className="space-y-2.5">
                {article.actors.map((entry, idx) => (
                  <Link
                    key={entry.actorId}
                    href={`/feed?q=${encodeURIComponent(entry.actor.name)}`}
                    className="bento-inner px-3.5 py-3 flex items-center justify-between gap-3 hover:border-white/[0.14] hover:bg-[#1C1C23] transition-colors focus-ring"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full border flex items-center justify-center text-[10.5px] font-semibold shrink-0 ${
                          AVATAR_TINTS[idx % AVATAR_TINTS.length]
                        }`}
                      >
                        {entry.actor.isoCode ?? getInitials(entry.actor.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-white truncate">
                          {entry.actor.name}
                        </p>
                        <p className="text-xs text-[#71717A] truncate">
                          {entry.actor.actorType} · {entry.actor.region}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[11px] font-medium text-[#E4E4E7]">
                        {formatLabel(entry.role)}
                      </span>
                      {entry.actorSentiment && (
                        <p
                          className={`text-[11px] mt-1 font-medium ${
                            entry.actorSentiment === "POSITIVE"
                              ? "text-[#34D399]"
                              : entry.actorSentiment === "NEGATIVE"
                              ? "text-[#F87171]"
                              : "text-[#71717A]"
                          }`}
                        >
                          {formatLabel(entry.actorSentiment)}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* PostgreSQL JSONB Raw Inspector */}
        {article.analysis?.rawAiResponse && (
          <details className="bento-card p-5">
            <summary className="cursor-pointer list-none flex items-center justify-between text-xs font-medium text-[#E4E4E7] focus-ring rounded-lg">
              <span className="flex items-center gap-2 font-code">
                <Code2
                  size={14}
                  strokeWidth={1.75}
                  className="text-[#A78BFA]"
                />
                analyses.raw_ai_response (PostgreSQL JSONB)
              </span>
              <span className="pill-action h-6 px-2.5 text-[11px]">
                Toggle payload
              </span>
            </summary>
            <pre className="mt-3.5 inset-well p-4 font-code text-xs text-[#A1A1AA] overflow-x-auto leading-relaxed">
              {JSON.stringify(article.analysis.rawAiResponse, null, 2)}
            </pre>
          </details>
        )}
      </div>
    </AppShell>
  );
}

export default function ArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#09090B]">
          <div className="bento-card px-5 py-3.5 text-xs text-[#A1A1AA]">
            Opening dispatch dossier...
          </div>
        </div>
      }
    >
      <ArticleDetailContent params={params} />
    </Suspense>
  );
}
