import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, RiskLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const CreateWatchlistSchema = z.object({
  label: z.string().min(2).max(120),
  keyword: z.string().min(2).max(120),
  minRiskLevel: z.nativeEnum(RiskLevel).default(RiskLevel.MEDIUM),
});

export async function GET() {
  try {
    const watchlists = await prisma.watchlist.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ watchlists });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat daftar watchlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = CreateWatchlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data watchlist tidak valid", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const watchlist = await prisma.watchlist.create({
      data: {
        label: parsed.data.label.trim(),
        keyword: parsed.data.keyword.trim(),
        minRiskLevel: parsed.data.minRiskLevel,
      },
    });

    return NextResponse.json({ watchlist }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Keyword tersebut sudah ada di tabel watchlists (UNIQUE constraint)." },
        { status: 409 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Gagal menambahkan watchlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
