import { NextResponse } from "next/server";
import { z } from "zod";
import { RiskLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const UpdateWatchlistSchema = z.object({
  label: z.string().min(2).max(120).optional(),
  keyword: z.string().min(2).max(120).optional(),
  minRiskLevel: z.nativeEnum(RiskLevel).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "Format UUID watchlist tidak valid" }, { status: 400 });
    }

    const body: unknown = await request.json();
    const parsed = UpdateWatchlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data pembaruan watchlist tidak valid", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const watchlist = await prisma.watchlist.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ watchlist });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui watchlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "Format UUID watchlist tidak valid" }, { status: 400 });
    }

    await prisma.watchlist.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus watchlist";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
