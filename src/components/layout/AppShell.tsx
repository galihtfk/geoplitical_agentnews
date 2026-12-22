"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Compass,
  Cpu,
  Database,
  Layers,
  LayoutGrid,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";

interface AppShellProps {
  children: ReactNode;
  dbConnected: boolean;
  llmModel: string;
  isLocalLlm: boolean;
  pendingCount?: number;
}

const PRIMARY_NAV = [
  {
    label: "Dashboard",
    description: "Overview, KPIs & trajectory",
    href: "/",
    icon: LayoutGrid,
  },
  {
    label: "Dispatch Feed",
    description: "Relational news archive",
    href: "/feed",
    icon: Layers,
  },
];

const SECONDARY_NAV = [
  {
    label: "Sources & Watchlist",
    description: "RSS feeds & risk thresholds",
    href: "/sources",
    icon: Compass,
  },
  {
    label: "Agent Console",
    description: "LLM pipeline & audit logs",
    href: "/agent-logs",
    icon: Cpu,
  },
];

const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV];

function PulseBrandMark() {
  return (
    <div
      aria-hidden="true"
      className="w-7 h-7 rounded-lg bg-[#18181F] border border-white/[0.1] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
        <path
          d="M9.2 1.5L3.5 9.1H7.6L6.8 14.5L12.5 6.9H8.4L9.2 1.5Z"
          fill="#F4F4F5"
        />
      </svg>
    </div>
  );
}

function SignalBars({
  level,
  colorClass,
}: {
  level: 1 | 2 | 3;
  colorClass: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-end gap-[2px] h-3 shrink-0"
    >
      <span
        className={`w-[2.5px] h-1.5 rounded-full ${
          level >= 1 ? colorClass : "bg-zinc-800"
        }`}
      />
      <span
        className={`w-[2.5px] h-2.25 rounded-full ${
          level >= 2 ? colorClass : "bg-zinc-800"
        }`}
      />
      <span
        className={`w-[2.5px] h-3 rounded-full ${
          level >= 3 ? colorClass : "bg-zinc-800"
        }`}
      />
    </span>
  );
}

export function AppShell({
  children,
  dbConnected,
  llmModel,
  isLocalLlm,
  pendingCount = 0,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchInputId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Close transient overlays when Next.js 16 <Activity> hides this route
  useLayoutEffect(() => {
    return () => {
      setMobileOpen(false);
      setSearchOpen(false);
    };
  }, []);

  // Global Cmd/Ctrl + K instant shortcut (0ms response per high-frequency rule)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const activeNav =
    ALL_NAV.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ??
    (pathname.startsWith("/articles")
      ? {
          label: "Dispatch Dossier",
          description: "Relational article analysis",
          href: "/feed",
          icon: Layers,
        }
      : PRIMARY_NAV[0]);

  const ActiveHeaderIcon = activeNav.icon;

  const matchingNavItems = ALL_NAV.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    if (trimmed) {
      router.push(`/feed?q=${encodeURIComponent(trimmed)}`);
      setSearchQuery("");
    } else if (matchingNavItems[0]) {
      router.push(matchingNavItems[0].href);
    }
  }

  function renderNavLink(item: (typeof ALL_NAV)[number]) {
    const Icon = item.icon;
    const isActive =
      item.href === "/"
        ? pathname === "/"
        : pathname.startsWith(item.href) ||
          (item.href === "/feed" && pathname.startsWith("/articles"));
    const showBadge = item.href === "/agent-logs" && pendingCount > 0;

    return (
      <Link
        key={item.href}
        href={item.href}
        onNavigate={() => setMobileOpen(false)}
        aria-current={isActive ? "page" : undefined}
        title={collapsed ? item.label : undefined}
        className={`relative group flex items-center ${
          collapsed ? "justify-center px-0" : "justify-between px-3"
        } h-9 rounded-xl text-[13.5px] font-medium transition-colors duration-140 focus-ring ${
          isActive
            ? "bg-gradient-to-r from-white/[0.09] via-white/[0.05] to-white/[0.02] text-white border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
            : "text-[#A1A1AA] border border-transparent hover:text-[#F4F4F5] hover:bg-white/[0.04]"
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            size={16}
            strokeWidth={1.75}
            className={
              isActive
                ? "shrink-0 text-white"
                : "shrink-0 text-[#71717A] group-hover:text-[#D4D4D8]"
            }
          />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </span>

        {!collapsed && showBadge && (
          <span className="tabular-nums-sans inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#F87171]/20 border border-[#F87171]/35 text-[11px] font-semibold text-[#F87171]">
            {pendingCount}
          </span>
        )}

        {isActive && (
          <span
            aria-hidden="true"
            className="hidden lg:block absolute -right-[13px] top-2 bottom-2 w-[2px] rounded-full bg-white/80 shadow-[0_0_8px_rgba(255,255,255,0.6)]"
          />
        )}
      </Link>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#09090B]">
      {/* Mobile Top Header (44x44px ergonomic touch targets) */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-[#09090B]/95 backdrop-blur-md border-b border-white/[0.07]">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[#F4F4F5] focus-ring rounded-lg"
        >
          <PulseBrandMark />
          <span className="text-[15px] font-semibold tracking-tight">
            GeoPulse
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Cari berita atau navigasi"
            className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-white/[0.07] bg-[#121216] text-[#A1A1AA] hover:text-white active:scale-[0.97] focus-ring"
          >
            <Search size={17} strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-white/[0.07] bg-[#121216] text-[#F4F4F5] hover:border-white/[0.14] active:scale-[0.97] focus-ring"
          >
            {mobileOpen ? (
              <X size={18} strokeWidth={1.75} />
            ) : (
              <Menu size={18} strokeWidth={1.75} />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/75 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Precision Obsidian Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen ${
          collapsed ? "lg:w-[72px]" : "lg:w-[248px]"
        } w-[256px] shrink-0 flex flex-col bg-[#0C0C0F] border-r border-white/[0.07] transition-[width,transform] duration-150 ease-out lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Brand & Collapse Row */}
        <div
          className={`h-14 px-3.5 flex items-center ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            href="/"
            onNavigate={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 focus-ring rounded-lg min-w-0"
          >
            <PulseBrandMark />
            {!collapsed && (
              <span className="text-[15px] font-semibold tracking-tight text-[#F4F4F5] truncate">
                GeoPulse
              </span>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Ciutkan sidebar"
              className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#71717A] hover:text-[#F4F4F5] hover:bg-white/[0.05] focus-ring"
            >
              <PanelLeftClose size={15} strokeWidth={1.75} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup panel navigasi"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#A1A1AA] hover:text-white focus-ring"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        {collapsed && (
          <div className="hidden lg:flex justify-center pb-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Perluas sidebar"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#71717A] hover:text-[#F4F4F5] hover:bg-white/[0.05] focus-ring"
            >
              <PanelLeftOpen size={15} strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* Search Trigger (Cmd/Ctrl + K) */}
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Buka pencarian cepat (Ctrl+K)"
            className={`w-full h-9 rounded-xl bg-[#131318] border border-white/[0.07] hover:border-white/[0.14] hover:bg-[#17171D] text-[#71717A] hover:text-[#A1A1AA] flex items-center ${
              collapsed ? "justify-center px-0" : "justify-between px-3"
            } text-[13px] transition-colors duration-130 focus-ring cursor-pointer`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search size={14} strokeWidth={1.75} className="shrink-0" />
              {!collapsed && <span className="truncate">Search...</span>}
            </span>
            {!collapsed && (
              <span className="inline-flex items-center gap-1 shrink-0">
                <kbd className="font-code text-[10px] px-1.5 py-0.5 rounded-md bg-[#1C1C23] border border-white/[0.08] text-[#A1A1AA] leading-none">
                  ⌘
                </kbd>
                <kbd className="font-code text-[10px] px-1.5 py-0.5 rounded-md bg-[#1C1C23] border border-white/[0.08] text-[#A1A1AA] leading-none">
                  K
                </kbd>
              </span>
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Navigasi utama"
          className="flex-1 px-3 overflow-y-auto space-y-4"
        >
          <div className="space-y-1">{PRIMARY_NAV.map(renderNavLink)}</div>

          <div className="pt-3 border-t border-white/[0.06] space-y-1">
            {SECONDARY_NAV.map(renderNavLink)}
          </div>

          {/* Live System Nodes (Compact Telemetry List) */}
          {!collapsed && (
            <div className="pt-3 border-t border-white/[0.06] space-y-2">
              <div className="px-2 flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-[#71717A]">
                  System nodes
                </span>
                <Link
                  href="/agent-logs"
                  onNavigate={() => setMobileOpen(false)}
                  className="text-[11px] text-[#71717A] hover:text-[#F4F4F5] focus-ring rounded"
                >
                  Inspect
                </Link>
              </div>

              <div className="space-y-1">
                <div className="px-2 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#17171E] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <Database
                        size={12}
                        strokeWidth={1.75}
                        className={
                          dbConnected ? "text-[#34D399]" : "text-[#FBBF24]"
                        }
                      />
                    </span>
                    <span className="text-[#D4D4D8] truncate">
                      PostgreSQL DB
                    </span>
                  </span>
                  <SignalBars
                    level={dbConnected ? 3 : 1}
                    colorClass={dbConnected ? "bg-[#34D399]" : "bg-[#FBBF24]"}
                  />
                </div>

                <div className="px-2 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#17171E] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <Sparkles
                        size={12}
                        strokeWidth={1.75}
                        className="text-[#A78BFA]"
                      />
                    </span>
                    <span className="text-[#D4D4D8] truncate">
                      {isLocalLlm ? "Local LLM API" : "Custom LLM API"}
                    </span>
                  </span>
                  <SignalBars level={3} colorClass="bg-[#A78BFA]" />
                </div>
              </div>
            </div>
          )}
        </nav>

        {/* Bottom Workspace / Active Model Card */}
        <div className="p-3 border-t border-white/[0.06]">
          <Link
            href="/agent-logs"
            onNavigate={() => setMobileOpen(false)}
            title={`Model aktif: ${llmModel}`}
            className={`flex items-center ${
              collapsed ? "justify-center" : "gap-2.5"
            } p-2 rounded-xl hover:bg-white/[0.04] transition-colors duration-130 focus-ring`}
          >
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#23232D] to-[#141419] border border-white/[0.1] flex items-center justify-center text-[11px] font-semibold text-[#F4F4F5]">
                GP
              </div>
              <span
                aria-hidden="true"
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0C0C0F] ${
                  dbConnected ? "bg-[#34D399]" : "bg-[#FBBF24]"
                }`}
              />
            </div>

            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium text-[#F4F4F5] truncate leading-tight">
                  Intelligence Desk
                </p>
                <p className="text-[11px] text-[#71717A] truncate leading-tight mt-0.5">
                  {llmModel}
                </p>
              </div>
            )}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Context Strip (Desktop) */}
        <div className="hidden lg:flex items-center justify-between px-8 h-12 border-b border-white/[0.06] text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-2">
            <ActiveHeaderIcon
              size={14}
              strokeWidth={1.75}
              className="text-[#71717A]"
            />
            <span className="font-medium text-[#D4D4D8]">
              {activeNav.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[12px] text-[#71717A]">
            <RefreshCw size={12} strokeWidth={1.75} />
            <span>
              {dbConnected
                ? "PostgreSQL synchronized"
                : "PostgreSQL offline"}
            </span>
            <span aria-hidden="true" className="text-zinc-700">
              ·
            </span>
            <span className="text-[#A1A1AA]">{llmModel}</span>
          </div>
        </div>

        <main className="flex-1">
          <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-7">
            {children}
          </div>
        </main>
      </div>

      {/* Instant Quick Search / Command Dialog (0ms trigger) */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian cepat GeoPulse"
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/70 backdrop-blur-[2px]"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#121216] border border-white/[0.1] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-3 px-4 h-12 border-b border-white/[0.07]"
            >
              <Search
                size={16}
                strokeWidth={1.75}
                className="text-[#71717A] shrink-0"
              />
              <label htmlFor={searchInputId} className="sr-only">
                Cari berita geopolitik, negara, atau halaman
              </label>
              <input
                id={searchInputId}
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dispatches, actors (ASEAN, China), or jump to page..."
                className="flex-1 bg-transparent text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="font-code text-[10px] px-1.5 py-0.5 rounded-md bg-[#1B1B22] border border-white/[0.08] text-[#A1A1AA] hover:text-white focus-ring"
              >
                ESC
              </button>
            </form>

            <div className="p-2 max-h-72 overflow-y-auto space-y-1">
              {searchQuery.trim() !== "" && (
                <button
                  type="button"
                  onClick={() => {
                    const q = searchQuery.trim();
                    setSearchOpen(false);
                    setSearchQuery("");
                    router.push(`/feed?q=${encodeURIComponent(q)}`);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#18181F] hover:bg-[#202029] text-left text-xs text-[#F4F4F5] focus-ring"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Search
                      size={14}
                      strokeWidth={1.75}
                      className="text-[#A78BFA] shrink-0"
                    />
                    <span className="truncate">
                      Search archive for{" "}
                      <strong className="font-semibold">
                        &ldquo;{searchQuery.trim()}&rdquo;
                      </strong>
                    </span>
                  </span>
                  <ArrowRight
                    size={13}
                    strokeWidth={1.75}
                    className="text-[#A1A1AA] shrink-0"
                  />
                </button>
              )}

              <p className="px-3 pt-1.5 pb-1 text-[11px] font-medium text-[#71717A]">
                Workspace navigation
              </p>

              {matchingNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onNavigate={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/[0.05] text-[13px] text-[#E4E4E7] focus-ring"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        size={15}
                        strokeWidth={1.75}
                        className="text-[#A1A1AA]"
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-xs text-[#71717A]">
                      {item.description}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
