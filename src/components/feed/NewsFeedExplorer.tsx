"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  ExternalLink,
  Hash,
  LayoutList,
  Search,
  Table2,
  Users,
  X,
} from "lucide-react";

export interface FeedArticleItem {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  status: "PENDING" | "ANALYZED" | "FAILED";
  publishedAt: string;
  createdAt: string;
  executiveSummary: string | null;
  sentimentLabel: "POSITIVE" | "NEUTRAL" | "NEGATIVE" | null;
  sentimentScore: number | null;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | null;
  primaryRegion: string | null;
  actors: Array<{ name: string; role: string }>;
  topics: string[];
}

interface NewsFeedExplorerProps {
  articles: FeedArticleItem[];
  totalCount: number;
  allActors: string[];
  initialQuery?: string;
}

const RISK_PILL_STYLES: Record<string, string> = {
  CRITICAL: "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25",
  HIGH: "text-[#FBBF24] bg-[#FBBF24]/14 border-[#FBBF24]/25",
  MEDIUM: "text-[#60A5FA] bg-[#60A5FA]/14 border-[#60A5FA]/25",
  LOW: "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25",
};

const STATUS_PILL_STYLES: Record<string, string> = {
  ANALYZED: "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25",
  PENDING: "text-[#FBBF24] bg-[#FBBF24]/14 border-[#FBBF24]/25",
  FAILED: "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25",
};

const SENTIMENT_PILL_STYLES: Record<
  string,
  { pill: string; dot: string; label: string }
> = {
  POSITIVE: {
    pill: "text-[#34D399] bg-[#34D399]/12 border-[#34D399]/22",
    dot: "bg-[#34D399]",
    label: "Cooperative",
  },
  NEUTRAL: {
    pill: "text-[#D4D4D8] bg-[#1E1E26] border-white/[0.08]",
    dot: "bg-[#A1A1AA]",
    label: "Balanced",
  },
  NEGATIVE: {
    pill: "text-[#F87171] bg-[#F87171]/12 border-[#F87171]/22",
    dot: "bg-[#F87171]",
    label: "Escalatory",
  },
};

const AVATAR_TINTS = [
  "bg-[#251E38] text-[#C4B5FD] border-[#A78BFA]/30",
  "bg-[#142922] text-[#6EE7B7] border-[#34D399]/30",
  "bg-[#172538] text-[#93C5FD] border-[#60A5FA]/30",
  "bg-[#2D2112] text-[#FCD34D] border-[#FBBF24]/30",
  "bg-[#2D161B] text-[#FCA5A5] border-[#F87171]/30",
];

const PAGE_SIZE = 12;

function getActorInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatScore(score: number | null): string {
  if (score === null) return "--";
  return score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2);
}

function formatLabel(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function NewsFeedExplorer({
  articles,
  totalCount,
  allActors,
  initialQuery = "",
}: NewsFeedExplorerProps) {
  const searchId = useId();
  const statusId = useId();
  const regionId = useId();
  const riskId = useId();
  const actorId = useId();

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [actorFilter, setActorFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [page, setPage] = useState(1);

  const regions = useMemo(() => {
    const set = new Set<string>();
    for (const a of articles) {
      if (a.primaryRegion) set.add(a.primaryRegion);
    }
    return Array.from(set).sort();
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (regionFilter !== "ALL" && item.primaryRegion !== regionFilter)
        return false;
      if (riskFilter !== "ALL" && item.riskLevel !== riskFilter) return false;
      if (
        actorFilter !== "ALL" &&
        !item.actors.some((a) => a.name === actorFilter)
      ) {
        return false;
      }
      if (q) {
        const hay = [
          item.title,
          item.sourceName,
          item.executiveSummary ?? "",
          ...item.actors.map((a) => a.name),
          ...item.topics,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, query, statusFilter, regionFilter, riskFilter, actorFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasFilters =
    query !== "" ||
    statusFilter !== "ALL" ||
    regionFilter !== "ALL" ||
    riskFilter !== "ALL" ||
    actorFilter !== "ALL";

  function resetFilters() {
    setQuery("");
    setStatusFilter("ALL");
    setRegionFilter("ALL");
    setRiskFilter("ALL");
    setActorFilter("ALL");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-white leading-tight">
              Dispatch Feed
            </h1>
            <p className="text-[13.5px] text-[#A1A1AA] mt-0.5">
              Relational news archive joining{" "}
              <code className="font-code text-xs text-[#E4E4E7]">articles</code>
              ,{" "}
              <code className="font-code text-xs text-[#E4E4E7]">analyses</code>
              ,{" "}
              <code className="font-code text-xs text-[#E4E4E7]">sources</code>,
              and{" "}
              <code className="font-code text-xs text-[#E4E4E7]">actors</code>.
            </p>
          </div>

          <div
            role="group"
            aria-label="Mode tampilan arsip"
            className="inline-flex items-center p-1 rounded-xl bg-[#121216] border border-white/[0.07] self-start sm:self-center"
          >
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 px-3 h-7 rounded-lg text-xs font-medium transition-colors focus-ring cursor-pointer ${
                viewMode === "cards"
                  ? "bg-[#1E1E26] text-white border border-white/[0.09]"
                  : "text-[#A1A1AA] hover:text-white border border-transparent"
              }`}
            >
              <LayoutList size={13} strokeWidth={1.75} />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 h-7 rounded-lg text-xs font-medium transition-colors focus-ring cursor-pointer ${
                viewMode === "table"
                  ? "bg-[#1E1E26] text-white border border-white/[0.09]"
                  : "text-[#A1A1AA] hover:text-white border border-transparent"
              }`}
            >
              <Table2 size={13} strokeWidth={1.75} />
              <span>Table</span>
            </button>
          </div>
        </div>

        {/* Unified Query & Filter Control Card */}
        <div className="bento-card p-4 space-y-3">
          <div className="flex flex-col lg:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                size={14}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71717A] pointer-events-none"
              />
              <label htmlFor={searchId} className="sr-only">
                Cari judul, ringkasan, aktor, atau topik
              </label>
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search diplomacy keywords, states, ASEAN, semiconductors..."
                className="w-full ui-input pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={statusId} className="sr-only">
                Filter status pemrosesan
              </label>
              <select
                id={statusId}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="ui-input"
              >
                <option value="ALL">All statuses</option>
                <option value="ANALYZED">Analyzed</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
              </select>

              <label htmlFor={regionId} className="sr-only">
                Filter kawasan
              </label>
              <select
                id={regionId}
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setPage(1);
                }}
                className="ui-input"
              >
                <option value="ALL">All theaters</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <label htmlFor={riskId} className="sr-only">
                Filter risiko
              </label>
              <select
                id={riskId}
                value={riskFilter}
                onChange={(e) => {
                  setRiskFilter(e.target.value);
                  setPage(1);
                }}
                className="ui-input"
              >
                <option value="ALL">All risk levels</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <label htmlFor={actorId} className="sr-only">
                Filter aktor
              </label>
              <select
                id={actorId}
                value={actorFilter}
                onChange={(e) => {
                  setActorFilter(e.target.value);
                  setPage(1);
                }}
                className="ui-input max-w-[168px]"
              >
                <option value="ALL">All actors</option>
                {allActors.map((actor) => (
                  <option key={actor} value={actor}>
                    {actor}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-secondary h-9 px-3 text-xs"
                >
                  <X size={13} strokeWidth={1.75} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#71717A] pt-2.5 border-t border-white/[0.06] tabular-nums-sans">
            <span>
              Showing {paginated.length} of {filtered.length} matching
              dispatches ({totalCount} total rows)
            </span>
            <span>
              Page {safePage} of {totalPages}
            </span>
          </div>
        </div>
      </header>

      {/* Main Archive Output */}
      {paginated.length === 0 ? (
        <div className="bento-card p-10 text-center text-sm text-[#A1A1AA]">
          No rows in <code className="font-code text-white">articles</code>{" "}
          match the current search parameters.
        </div>
      ) : viewMode === "cards" ? (
        <div className="space-y-3">
          {paginated.map((article) => {
            const sentimentMeta = article.sentimentLabel
              ? SENTIMENT_PILL_STYLES[article.sentimentLabel]
              : null;

            return (
              <article
                key={article.id}
                className="bento-card interactive-card p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#18181F] border border-white/[0.07] text-xs text-[#A1A1AA] tabular-nums-sans">
                    <Clock
                      size={12}
                      strokeWidth={1.75}
                      className="text-[#71717A]"
                    />
                    <span>{formatDate(article.publishedAt)}</span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="text-[#D4D4D8] font-medium">
                      {article.sourceName}
                    </span>
                  </span>

                  <div className="flex items-center gap-3 text-xs text-[#71717A] tabular-nums-sans">
                    <span className="inline-flex items-center gap-1">
                      <Users size={13} strokeWidth={1.75} />
                      <span>{article.actors.length}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Hash size={13} strokeWidth={1.75} />
                      <span>{article.topics.length}</span>
                    </span>
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Buka sumber asli ${article.title}`}
                      className="text-[#71717A] hover:text-white focus-ring rounded"
                    >
                      <ExternalLink size={13} strokeWidth={1.75} />
                    </a>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-[16px] sm:text-[17px] font-medium text-[#F4F4F5] leading-snug tracking-tight">
                    <Link
                      href={`/articles/${article.id}`}
                      className="hover:text-white focus-ring rounded"
                    >
                      {article.title}
                    </Link>
                  </h2>

                  {article.executiveSummary && (
                    <p className="text-[13.5px] text-[#A1A1AA] max-w-[74ch] leading-relaxed">
                      {article.executiveSummary}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {article.riskLevel && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${
                          RISK_PILL_STYLES[article.riskLevel]
                        }`}
                      >
                        {formatLabel(article.riskLevel)}
                      </span>
                    )}

                    {sentimentMeta ? (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-medium tabular-nums-sans ${sentimentMeta.pill}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${sentimentMeta.dot}`}
                        />
                        <span>
                          {sentimentMeta.label}{" "}
                          {formatScore(article.sentimentScore)}
                        </span>
                      </span>
                    ) : (
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${
                          STATUS_PILL_STYLES[article.status]
                        }`}
                      >
                        {formatLabel(article.status)}
                      </span>
                    )}

                    {article.primaryRegion && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#18181F] border border-white/[0.07] text-xs text-[#A1A1AA]">
                        {article.primaryRegion}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {article.actors.length > 0 && (
                      <div className="flex items-center -space-x-1.5">
                        {article.actors.slice(0, 5).map((a, idx) => (
                          <span
                            key={`${article.id}-${a.name}`}
                            title={`${a.name} (${a.role})`}
                            className={`w-6 h-6 rounded-full border flex items-center justify-center text-[9.5px] font-semibold ring-2 ring-[#121216] ${
                              AVATAR_TINTS[idx % AVATAR_TINTS.length]
                            }`}
                          >
                            {getActorInitials(a.name)}
                          </span>
                        ))}
                      </div>
                    )}

                    <Link
                      href={`/articles/${article.id}`}
                      className="pill-action"
                    >
                      <span>Dossier</span>
                      <ArrowUpRight size={12} strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section
          aria-label="Tabel arsip artikel PostgreSQL"
          className="bento-card overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-xs text-[#71717A]">
                  <th className="py-3 px-4 font-medium">Published</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">
                    Dispatch headline &amp; entities
                  </th>
                  <th className="py-3 px-4 font-medium">Theater</th>
                  <th className="py-3 px-4 font-medium text-right">Polarity</th>
                  <th className="py-3 px-4 font-medium">Risk</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {paginated.map((article) => (
                  <tr
                    key={article.id}
                    className="hover:bg-white/[0.025] transition-colors"
                  >
                    <td className="py-3.5 px-4 tabular-nums-sans text-xs text-[#A1A1AA] whitespace-nowrap align-top">
                      {formatDate(article.publishedAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                          STATUS_PILL_STYLES[article.status]
                        }`}
                      >
                        {formatLabel(article.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-lg align-top">
                      <Link
                        href={`/articles/${article.id}`}
                        className="text-[14.5px] font-medium text-[#F4F4F5] hover:text-white leading-snug line-clamp-2 focus-ring rounded"
                      >
                        {article.title}
                      </Link>
                      <p className="text-xs text-[#71717A] mt-1">
                        {article.sourceName}
                        {article.actors.length > 0 &&
                          ` · ${article.actors
                            .slice(0, 3)
                            .map((a) => a.name)
                            .join(", ")}`}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#A1A1AA] whitespace-nowrap align-top">
                      {article.primaryRegion ?? "--"}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums-sans text-xs text-right whitespace-nowrap align-top font-medium">
                      <span
                        className={
                          article.sentimentLabel === "POSITIVE"
                            ? "text-[#34D399]"
                            : article.sentimentLabel === "NEGATIVE"
                            ? "text-[#F87171]"
                            : "text-[#A1A1AA]"
                        }
                      >
                        {formatScore(article.sentimentScore)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap align-top">
                      {article.riskLevel ? (
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                            RISK_PILL_STYLES[article.riskLevel]
                          }`}
                        >
                          {formatLabel(article.riskLevel)}
                        </span>
                      ) : (
                        <span className="text-xs text-[#71717A]">--</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap align-top">
                      <div className="inline-flex items-center gap-2.5">
                        <Link
                          href={`/articles/${article.id}`}
                          className="pill-action"
                        >
                          Open
                        </Link>
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Buka sumber asli ${article.title}`}
                          className="text-[#71717A] hover:text-white focus-ring rounded"
                        >
                          <ExternalLink size={13} strokeWidth={1.75} />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <nav
          aria-label="Navigasi halaman arsip"
          className="flex items-center justify-between pt-2"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-secondary text-xs"
          >
            &larr; Previous
          </button>
          <span className="tabular-nums-sans text-xs text-[#A1A1AA]">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="btn-secondary text-xs"
          >
            Next &rarr;
          </button>
        </nav>
      )}
    </div>
  );
}
