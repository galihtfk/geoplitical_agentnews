"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  Power,
  Rss,
  Trash2,
  XCircle,
} from "lucide-react";

export interface SourceItem {
  id: string;
  name: string;
  rssUrl: string;
  countryCode: string | null;
  credibilityTier: number;
  isActive: boolean;
  articleCount: number;
}

export interface WatchlistItem {
  id: string;
  label: string;
  keyword: string;
  minRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  isActive: boolean;
}

interface SourcesWatchlistManagerProps {
  sources: SourceItem[];
  watchlists: WatchlistItem[];
}

const RISK_PILL_STYLES: Record<string, string> = {
  CRITICAL: "text-[#F87171] bg-[#F87171]/14 border-[#F87171]/25",
  HIGH: "text-[#FBBF24] bg-[#FBBF24]/14 border-[#FBBF24]/25",
  MEDIUM: "text-[#60A5FA] bg-[#60A5FA]/14 border-[#60A5FA]/25",
  LOW: "text-[#34D399] bg-[#34D399]/14 border-[#34D399]/25",
};

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

export function SourcesWatchlistManager({
  sources,
  watchlists,
}: SourcesWatchlistManagerProps) {
  const router = useRouter();
  const srcNameId = useId();
  const srcUrlId = useId();
  const srcCountryId = useId();
  const srcTierId = useId();
  const watchLabelId = useId();
  const watchKeywordId = useId();
  const watchRiskId = useId();

  const [activeTab, setActiveTab] = useState<"sources" | "watchlists">(
    "sources"
  );
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  const [sourceName, setSourceName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceCountry, setSourceCountry] = useState("");
  const [sourceTier, setSourceTier] = useState("2");
  const [savingSource, setSavingSource] = useState(false);

  const [watchLabel, setWatchLabel] = useState("");
  const [watchKeyword, setWatchKeyword] = useState("");
  const [watchRisk, setWatchRisk] = useState<
    "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  >("MEDIUM");
  const [savingWatchlist, setSavingWatchlist] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleAddSource(e: FormEvent) {
    e.preventDefault();
    setSavingSource(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: sourceName.trim(),
          rssUrl: sourceUrl.trim(),
          countryCode: sourceCountry.trim() || undefined,
          credibilityTier: Number(sourceTier),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to add RSS source");

      setSourceName("");
      setSourceUrl("");
      setSourceCountry("");
      setSourceTier("2");
      setFeedback({
        tone: "success",
        message: "New RSS source registered in PostgreSQL `sources`.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Failed to save source.",
      });
    } finally {
      setSavingSource(false);
    }
  }

  async function toggleSource(item: SourceItem) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/sources/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to update source");
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        message:
          err instanceof Error ? err.message : "Failed to update source.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSource(item: SourceItem) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/sources/${item.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to delete source");
      setFeedback({
        tone: "success",
        message: `Source "${item.name}" removed from registry.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        message:
          err instanceof Error ? err.message : "Failed to delete source.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddWatchlist(e: FormEvent) {
    e.preventDefault();
    setSavingWatchlist(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/watchlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: watchLabel.trim(),
          keyword: watchKeyword.trim(),
          minRiskLevel: watchRisk,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to add watchlist");

      setWatchLabel("");
      setWatchKeyword("");
      setWatchRisk("MEDIUM");
      setFeedback({
        tone: "success",
        message: "Strategic keyword added to `watchlists`.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        message:
          err instanceof Error ? err.message : "Failed to save watchlist.",
      });
    } finally {
      setSavingWatchlist(false);
    }
  }

  async function toggleWatchlist(item: WatchlistItem) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/watchlists/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to update watchlist");
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        message:
          err instanceof Error ? err.message : "Failed to update watchlist.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteWatchlist(item: WatchlistItem) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/watchlists/${item.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to delete watchlist");
      setFeedback({
        tone: "success",
        message: `Watchlist "${item.label}" deleted.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        message:
          err instanceof Error ? err.message : "Failed to delete watchlist.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-white leading-tight">
            Sources &amp; Watchlists
          </h1>
          <p className="text-[13.5px] text-[#A1A1AA] mt-0.5">
            Manage international media RSS endpoints (
            <code className="font-code text-xs text-[#E4E4E7]">sources</code>)
            and strategic escalation triggers (
            <code className="font-code text-xs text-[#E4E4E7]">watchlists</code>
            ).
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih tabel konfigurasi"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sources"}
            onClick={() => {
              setActiveTab("sources");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-2 px-3.5 h-8 rounded-full text-[13px] font-medium border transition-colors focus-ring cursor-pointer ${
              activeTab === "sources"
                ? "bg-[#1D1D24] text-white border-white/[0.1]"
                : "text-[#A1A1AA] border-transparent hover:text-white hover:bg-white/[0.04]"
            }`}
          >
            <Rss size={13} strokeWidth={1.75} />
            <span>Media RSS Feeds ({sources.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "watchlists"}
            onClick={() => {
              setActiveTab("watchlists");
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-2 px-3.5 h-8 rounded-full text-[13px] font-medium border transition-colors focus-ring cursor-pointer ${
              activeTab === "watchlists"
                ? "bg-[#1D1D24] text-white border-white/[0.1]"
                : "text-[#A1A1AA] border-transparent hover:text-white hover:bg-white/[0.04]"
            }`}
          >
            <Eye size={13} strokeWidth={1.75} />
            <span>Strategic Watchlists ({watchlists.length})</span>
          </button>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`bento-card px-4 py-3 flex items-center gap-2.5 text-xs ${
            feedback.tone === "success"
              ? "border-[#34D399]/30 bg-[#34D399]/[0.06] text-white"
              : "border-[#F87171]/30 bg-[#F87171]/[0.06] text-white"
          }`}
        >
          {feedback.tone === "success" ? (
            <CheckCircle2
              size={15}
              strokeWidth={1.75}
              className="text-[#34D399] shrink-0"
            />
          ) : (
            <XCircle
              size={15}
              strokeWidth={1.75}
              className="text-[#F87171] shrink-0"
            />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {activeTab === "sources" ? (
        <div className="space-y-5">
          {/* Add RSS Source Form */}
          <form
            onSubmit={handleAddSource}
            className="bento-card p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-[15.5px] font-semibold text-white">
                Register new RSS wire
              </h2>
              <p className="text-xs text-[#71717A] mt-0.5">
                Inserts a new feed record into{" "}
                <code className="font-code text-[#A1A1AA]">sources</code> with
                unique URL constraint.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-3 space-y-1.5">
                <label
                  htmlFor={srcNameId}
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Media outlet
                </label>
                <input
                  id={srcNameId}
                  required
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="e.g. Reuters World"
                  className="w-full ui-input"
                />
              </div>

              <div className="md:col-span-5 space-y-1.5">
                <label
                  htmlFor={srcUrlId}
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  RSS XML endpoint
                </label>
                <input
                  id={srcUrlId}
                  type="url"
                  required
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://example.com/rss.xml"
                  className="w-full ui-input"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label
                  htmlFor={srcCountryId}
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Country ISO
                </label>
                <input
                  id={srcCountryId}
                  maxLength={8}
                  value={sourceCountry}
                  onChange={(e) => setSourceCountry(e.target.value)}
                  placeholder="GB / US / ID"
                  className="w-full ui-input"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label
                  htmlFor={srcTierId}
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Credibility tier
                </label>
                <select
                  id={srcTierId}
                  value={sourceTier}
                  onChange={(e) => setSourceTier(e.target.value)}
                  className="w-full ui-input"
                >
                  <option value="1">Tier 1 (Global Wire)</option>
                  <option value="2">Tier 2 (Regional)</option>
                  <option value="3">Tier 3 (Commentary)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSource}
                className="btn-primary text-xs"
              >
                {savingSource ? (
                  <Loader2
                    size={14}
                    strokeWidth={1.75}
                    className="animate-spin"
                  />
                ) : (
                  <Plus size={14} strokeWidth={2} />
                )}
                <span>Add Source</span>
              </button>
            </div>
          </form>

          {/* Stacked "Accounts"-Style RSS Feed Rows */}
          <section className="bento-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">
                Configured RSS channels
              </h2>
              <span className="text-xs text-[#71717A] tabular-nums-sans">
                {sources.filter((s) => s.isActive).length} active of{" "}
                {sources.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {sources.map((item) => (
                <div
                  key={item.id}
                  className="bento-inner px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#22222B] border border-white/[0.08] flex items-center justify-center text-xs font-semibold text-[#E4E4E7] shrink-0">
                      {item.countryCode ?? getInitials(item.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-medium text-white truncate">
                          {item.name}
                        </p>
                        <span className="px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.07] text-[10.5px] text-[#A1A1AA]">
                          Tier {item.credibilityTier}
                        </span>
                      </div>
                      <p className="font-code text-xs text-[#71717A] truncate mt-0.5">
                        {item.rssUrl}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right tabular-nums-sans mr-1">
                      <span className="text-sm font-medium text-white">
                        {item.articleCount}
                      </span>
                      <span className="text-xs text-[#71717A] ml-1">
                        articles
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                        item.isActive
                          ? "bg-[#34D399]/14 border-[#34D399]/25 text-[#34D399]"
                          : "bg-white/[0.05] border-white/[0.08] text-[#71717A]"
                      }`}
                    >
                      {item.isActive ? "Active" : "Paused"}
                    </span>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => toggleSource(item)}
                        aria-label={`${item.isActive ? "Pause" : "Resume"} ${
                          item.name
                        }`}
                        className="btn-secondary h-8 px-2.5 text-xs"
                      >
                        <Power size={12} strokeWidth={1.75} />
                        <span>{item.isActive ? "Pause" : "Resume"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => deleteSource(item)}
                        aria-label={`Delete ${item.name}`}
                        className="btn-secondary h-8 w-8 p-0 text-[#F87171] hover:border-[#F87171]/40"
                      >
                        <Trash2 size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Add Watchlist Form */}
          <form
            onSubmit={handleAddWatchlist}
            className="bento-card p-5 sm:p-6 space-y-4"
          >
            <div>
              <h2 className="text-[15.5px] font-semibold text-white">
                New watchlist threshold
              </h2>
              <p className="text-xs text-[#71717A] mt-0.5">
                Track strategic geopolitical keywords and flag matching
                dispatches above a target risk level.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 space-y-1.5">
                <label
                  htmlFor={watchLabelId}
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Briefing label
                </label>
                <input
                  id={watchLabelId}
                  required
                  value={watchLabel}
                  onChange={(e) => setWatchLabel(e.target.value)}
                  placeholder="e.g. Archipelagic Sea Lanes"
                  className="w-full ui-input"
                />
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label
                  htmlFor={watchKeywordId}
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Match keyword
                </label>
                <input
                  id={watchKeywordId}
                  required
                  value={watchKeyword}
                  onChange={(e) => setWatchKeyword(e.target.value)}
                  placeholder="e.g. South China Sea"
                  className="w-full ui-input"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label
                  htmlFor={watchRiskId}
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Minimum risk level
                </label>
                <select
                  id={watchRiskId}
                  value={watchRisk}
                  onChange={(e) =>
                    setWatchRisk(
                      e.target.value as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
                    )
                  }
                  className="w-full ui-input"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingWatchlist}
                className="btn-primary text-xs"
              >
                {savingWatchlist ? (
                  <Loader2
                    size={14}
                    strokeWidth={1.75}
                    className="animate-spin"
                  />
                ) : (
                  <Plus size={14} strokeWidth={2} />
                )}
                <span>Save Watchlist</span>
              </button>
            </div>
          </form>

          {/* Stacked Watchlist Rows */}
          <section className="bento-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">
                Active strategic watchlists
              </h2>
              <span className="text-xs text-[#71717A] tabular-nums-sans">
                {watchlists.filter((w) => w.isActive).length} active of{" "}
                {watchlists.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {watchlists.map((item) => (
                <div
                  key={item.id}
                  className="bento-inner px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#22222B] border border-white/[0.08] flex items-center justify-center text-xs font-semibold text-[#C4B5FD] shrink-0">
                      {getInitials(item.label)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-white truncate">
                        {item.label}
                      </p>
                      <p className="text-xs text-[#A78BFA] font-medium truncate mt-0.5">
                        @{item.keyword}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                        RISK_PILL_STYLES[item.minRiskLevel]
                      }`}
                    >
                      &ge; {item.minRiskLevel}
                    </span>

                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                        item.isActive
                          ? "bg-[#34D399]/14 border-[#34D399]/25 text-[#34D399]"
                          : "bg-white/[0.05] border-white/[0.08] text-[#71717A]"
                      }`}
                    >
                      {item.isActive ? "Active" : "Paused"}
                    </span>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => toggleWatchlist(item)}
                        className="btn-secondary h-8 px-2.5 text-xs"
                      >
                        <Power size={12} strokeWidth={1.75} />
                        <span>{item.isActive ? "Pause" : "Resume"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => deleteWatchlist(item)}
                        aria-label={`Delete watchlist ${item.label}`}
                        className="btn-secondary h-8 w-8 p-0 text-[#F87171] hover:border-[#F87171]/40"
                      >
                        <Trash2 size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
