import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardWorkspace } from "@/components/dashboard/DashboardWorkspace";
import { getDashboardSnapshot } from "@/lib/dashboard-data";

async function DashboardContent() {
  await connection();
  const snapshot = await getDashboardSnapshot();

  return (
    <AppShell
      dbConnected={snapshot.dbConnected}
      llmModel={snapshot.llmConfig.model}
      isLocalLlm={snapshot.llmConfig.isLocalEndpoint}
      pendingCount={snapshot.kpis.pendingArticles}
    >
      <DashboardWorkspace snapshot={snapshot} />
    </AppShell>
  );
}

function DashboardFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#09090B]">
      <div className="bento-card px-5 py-3.5 flex items-center gap-3 text-xs text-[#A1A1AA]">
        <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
        <span>Loading intelligence workspace...</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContent />
    </Suspense>
  );
}
