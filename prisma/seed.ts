// ============================================================================
// Seed Data Awal — Geopolitical News & Sentiment Monitoring Agent
// ============================================================================
// Jalankan dengan: npx prisma db seed
// Mengisi contoh data relasional lengkap lintas 9 tabel agar kamu bisa langsung
// mempelajari relasi 1:1, 1:N, dan M:N di Prisma Studio / SQL Client.
// ============================================================================

import {
  PrismaClient,
  ActorType,
  ActorRole,
  ArticleStatus,
  SentimentLabel,
  RiskLevel,
  AgentRunStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Memulai seeding database Geopolitical News...");

  // 1. Seed Sources (Media Internasional & Regional)
  const sourcesData = [
    {
      name: "BBC World News",
      rssUrl: "https://feeds.bbci.co.uk/news/world/rss.xml",
      countryCode: "GB",
      credibilityTier: 1,
    },
    {
      name: "Al Jazeera English",
      rssUrl: "https://www.aljazeera.com/xml/rss/all.xml",
      countryCode: "QA",
      credibilityTier: 1,
    },
    {
      name: "The Diplomat",
      rssUrl: "https://thediplomat.com/feed/",
      countryCode: "JP",
      credibilityTier: 2,
    },
    {
      name: "DW World",
      rssUrl: "https://rss.dw.com/rdf/rss-en-world",
      countryCode: "DE",
      credibilityTier: 1,
    },
  ];

  const sources = new Map<string, string>();
  for (const s of sourcesData) {
    const record = await prisma.source.upsert({
      where: { rssUrl: s.rssUrl },
      update: { name: s.name, credibilityTier: s.credibilityTier },
      create: s,
    });
    sources.set(s.name, record.id);
  }

  // 2. Seed Topics (Taksonomi Studi Hubungan Internasional)
  const topicsData = [
    { name: "Maritime & Territorial Security", slug: "maritime-security" },
    { name: "Trade, Tariffs & Sanctions", slug: "trade-sanctions" },
    { name: "Multilateral Diplomacy", slug: "multilateral-diplomacy" },
    { name: "Energy & Critical Minerals", slug: "energy-minerals" },
    { name: "Cyber & Semiconductor Policy", slug: "cyber-semiconductor" },
    { name: "Regional Conflict & Deterrence", slug: "regional-conflict" },
  ];

  const topics = new Map<string, string>();
  for (const t of topicsData) {
    const record = await prisma.topic.upsert({
      where: { slug: t.slug },
      update: { name: t.name },
      create: t,
    });
    topics.set(t.slug, record.id);
  }

  // 3. Seed Actors (Negara & Organisasi Internasional)
  const actorsData = [
    { name: "Indonesia", actorType: ActorType.STATE, isoCode: "IDN", region: "Indo-Pacific" },
    { name: "ASEAN", actorType: ActorType.IGO, isoCode: "ASEAN", region: "Indo-Pacific" },
    { name: "China", actorType: ActorType.STATE, isoCode: "CHN", region: "Indo-Pacific" },
    { name: "United States", actorType: ActorType.STATE, isoCode: "USA", region: "Americas" },
    { name: "European Union", actorType: ActorType.IGO, isoCode: "EU", region: "Europe" },
    { name: "Philippines", actorType: ActorType.STATE, isoCode: "PHL", region: "Indo-Pacific" },
    { name: "United Nations", actorType: ActorType.IGO, isoCode: "UN", region: "Global" },
    { name: "NATO", actorType: ActorType.IGO, isoCode: "NATO", region: "Europe" },
    { name: "Saudi Arabia", actorType: ActorType.STATE, isoCode: "SAU", region: "Middle East" },
  ];

  const actors = new Map<string, string>();
  for (const a of actorsData) {
    const record = await prisma.actor.upsert({
      where: { name: a.name },
      update: { actorType: a.actorType, isoCode: a.isoCode, region: a.region },
      create: a,
    });
    actors.set(a.name, record.id);
  }

  // 4. Seed Watchlists (Daftar Pantauan Analis HI)
  const watchlistsData = [
    { label: "Laut Natuna & LCS", keyword: "South China Sea", minRiskLevel: RiskLevel.HIGH },
    { label: "Sentralitas ASEAN", keyword: "ASEAN", minRiskLevel: RiskLevel.MEDIUM },
    { label: "Rantai Pasok Semikonduktor", keyword: "semiconductor", minRiskLevel: RiskLevel.MEDIUM },
    { label: "Stabilitas Selat Hormuz", keyword: "Strait of Hormuz", minRiskLevel: RiskLevel.HIGH },
  ];

  for (const w of watchlistsData) {
    await prisma.watchlist.upsert({
      where: { keyword: w.keyword },
      update: { label: w.label, minRiskLevel: w.minRiskLevel },
      create: w,
    });
  }

  // 5. Seed Initial Agent Run & Sample Analyzed Articles (untuk demonstrasi relasi)
  const existingArticles = await prisma.article.count();
  if (existingArticles === 0) {
    const initialRun = await prisma.agentRun.create({
      data: {
        status: AgentRunStatus.SUCCESS,
        triggerType: "SEED_INIT",
        articlesFetched: 4,
        articlesAnalyzed: 4,
        startedAt: new Date(Date.now() - 1000 * 60 * 12),
        finishedAt: new Date(Date.now() - 1000 * 60 * 11),
      },
    });

    const sampleArticles = [
      {
        sourceName: "The Diplomat",
        title: "ASEAN Foreign Ministers Push Accelerated Code of Conduct Talks Amid South China Sea Tensions",
        url: "https://thediplomat.com/seed/asean-coc-talks-maritime-security",
        contentSnippet:
          "Southeast Asian diplomats emphasized binding maritime protocols during working group consultations as coastal states balance deterrence with economic ties.",
        author: "Seed Briefing Desk",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 3),
        analysis: {
          executiveSummary:
            "ASEAN berupaya mempercepat negosiasi Code of Conduct (CoC) Laut Cina Selatan untuk menurunkan risiko insiden maritim. Langkah ini mencerminkan strategi hedging negara-negara Asia Tenggara antara menjaga kedaulatan dan stabilitas dagang.",
          sentimentLabel: SentimentLabel.NEUTRAL,
          sentimentScore: -0.18,
          riskLevel: RiskLevel.HIGH,
          primaryRegion: "Indo-Pacific",
          modelUsed: "seed-baseline",
        },
        actors: [
          { name: "ASEAN", role: ActorRole.MEDIATOR, sentiment: SentimentLabel.POSITIVE },
          { name: "China", role: ActorRole.PROTAGONIST, sentiment: SentimentLabel.NEUTRAL },
          { name: "Philippines", role: ActorRole.TARGET, sentiment: SentimentLabel.NEGATIVE },
          { name: "Indonesia", role: ActorRole.MEDIATOR, sentiment: SentimentLabel.POSITIVE },
        ],
        topicSlugs: ["maritime-security", "multilateral-diplomacy"],
      },
      {
        sourceName: "DW World",
        title: "EU Reviews Critical Minerals Partnership Framework With Southeast Asian Producers",
        url: "https://dw.com/seed/eu-critical-minerals-asean-framework",
        contentSnippet:
          "Brussels signaled new financing channels for downstream nickel and rare-earth processing tied to environmental traceability standards.",
        author: "Seed Briefing Desk",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 8),
        analysis: {
          executiveSummary:
            "Uni Eropa membuka skema kemitraan mineral kritis bersama produsen Asia Tenggara guna mendiversifikasi rantai pasok transisi energi. Peluang investasi hilirisasi meningkat meski standar keberlanjutan tetap menjadi titik negosiasi.",
          sentimentLabel: SentimentLabel.POSITIVE,
          sentimentScore: 0.54,
          riskLevel: RiskLevel.LOW,
          primaryRegion: "Europe",
          modelUsed: "seed-baseline",
        },
        actors: [
          { name: "European Union", role: ActorRole.PROTAGONIST, sentiment: SentimentLabel.POSITIVE },
          { name: "Indonesia", role: ActorRole.PROTAGONIST, sentiment: SentimentLabel.POSITIVE },
        ],
        topicSlugs: ["energy-minerals", "trade-sanctions"],
      },
      {
        sourceName: "BBC World News",
        title: "Export Controls Tighten on Advanced AI Lithography Components Across Allied Supply Chains",
        url: "https://bbc.co.uk/seed/export-controls-semiconductor-lithography",
        contentSnippet:
          "Updated licensing thresholds expand oversight over dual-use semiconductor tooling, prompting recalibration among Asian manufacturing hubs.",
        author: "Seed Briefing Desk",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 14),
        analysis: {
          executiveSummary:
            "Pengetatan kontrol ekspor peralatan semikonduktor memperkuat fragmentasi rantai pasok teknologi global. Negara manufaktur di Asia menghadapi tekanan kepatuhan sekaligus peluang relokasi kapasitas perakitan.",
          sentimentLabel: SentimentLabel.NEGATIVE,
          sentimentScore: -0.62,
          riskLevel: RiskLevel.HIGH,
          primaryRegion: "Indo-Pacific",
          modelUsed: "seed-baseline",
        },
        actors: [
          { name: "United States", role: ActorRole.PROTAGONIST, sentiment: SentimentLabel.NEUTRAL },
          { name: "China", role: ActorRole.TARGET, sentiment: SentimentLabel.NEGATIVE },
          { name: "European Union", role: ActorRole.OBSERVER, sentiment: SentimentLabel.NEUTRAL },
        ],
        topicSlugs: ["cyber-semiconductor", "trade-sanctions"],
      },
      {
        sourceName: "Al Jazeera English",
        title: "Gulf Energy Producers Coordinate Maritime Insurance Safeguards Along Key Shipping Lanes",
        url: "https://aljazeera.com/seed/gulf-maritime-insurance-safeguards",
        contentSnippet:
          "Regional energy ministries met with shipping insurers to stabilize freight premiums and safeguard crude transit corridors.",
        author: "Seed Briefing Desk",
        publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 22),
        analysis: {
          executiveSummary:
            "Produsen energi Teluk berkoordinasi dengan penyedia asuransi maritim untuk menahan lonjakan premi angkutan minyak mentah. Langkah preventif ini krusial untuk mencegah transmisi guncangan harga energi ke negara pengimpor Asia.",
          sentimentLabel: SentimentLabel.NEGATIVE,
          sentimentScore: -0.41,
          riskLevel: RiskLevel.CRITICAL,
          primaryRegion: "Middle East",
          modelUsed: "seed-baseline",
        },
        actors: [
          { name: "Saudi Arabia", role: ActorRole.PROTAGONIST, sentiment: SentimentLabel.NEUTRAL },
          { name: "United Nations", role: ActorRole.OBSERVER, sentiment: SentimentLabel.NEUTRAL },
        ],
        topicSlugs: ["energy-minerals", "regional-conflict"],
      },
    ];

    for (const item of sampleArticles) {
      const sourceId = sources.get(item.sourceName);
      if (!sourceId) continue;

      await prisma.article.create({
        data: {
          sourceId,
          agentRunId: initialRun.id,
          title: item.title,
          url: item.url,
          contentSnippet: item.contentSnippet,
          author: item.author,
          status: ArticleStatus.ANALYZED,
          publishedAt: item.publishedAt,
          analysis: {
            create: {
              ...item.analysis,
              rawAiResponse: {
                seed: true,
                note: "Data awal untuk demonstrasi relasi database 1:1 dan JSONB",
              },
            },
          },
          actors: {
            create: item.actors
              .map((a) => {
                const actorId = actors.get(a.name);
                return actorId
                  ? {
                      actorId,
                      role: a.role,
                      actorSentiment: a.sentiment,
                    }
                  : null;
              })
              .filter((x): x is NonNullable<typeof x> => x !== null),
          },
          topics: {
            create: item.topicSlugs
              .map((slug) => {
                const topicId = topics.get(slug);
                return topicId ? { topicId } : null;
              })
              .filter((x): x is NonNullable<typeof x> => x !== null),
          },
        },
      });
    }
  }

  console.log("Seeding selesai! Semua 9 tabel telah terisi contoh data relasional.");
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
