import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const CreateSourceSchema = z.object({
  name: z.string().min(2).max(120),
  rssUrl: z.string().url(),
  countryCode: z.string().max(8).optional(),
  credibilityTier: z.number().int().min(1).max(3).default(2),
});

export async function GET() {
  try {
    const sources = await prisma.source.findMany({
      orderBy: [{ credibilityTier: "asc" }, { name: "asc" }],
      include: { _count: { select: { articles: true } } },
    });
    return NextResponse.json({ sources });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat sumber media";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = CreateSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data sumber RSS tidak valid", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const source = await prisma.source.create({
      data: {
        name: parsed.data.name,
        rssUrl: parsed.data.rssUrl,
        countryCode: parsed.data.countryCode?.toUpperCase() ?? null,
        credibilityTier: parsed.data.credibilityTier,
      },
    });

    return NextResponse.json({ source }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambahkan sumber media";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
