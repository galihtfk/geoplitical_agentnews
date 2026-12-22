import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "Format UUID artikel tidak valid" }, { status: 400 });
    }

    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        source: true,
        agentRun: true,
        analysis: true,
        actors: { include: { actor: true } },
        topics: { include: { topic: true } },
      },
    });

    if (!article) {
      return NextResponse.json({ error: "Artikel tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ article });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat detail artikel";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
