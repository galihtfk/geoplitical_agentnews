import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const UpdateSourceSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  rssUrl: z.string().url().optional(),
  countryCode: z.string().max(8).nullable().optional(),
  credibilityTier: z.number().int().min(1).max(3).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: "Format UUID sumber tidak valid" }, { status: 400 });
    }

    const body: unknown = await request.json();
    const parsed = UpdateSourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data pembaruan sumber tidak valid", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.source.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.countryCode !== undefined
          ? { countryCode: parsed.data.countryCode?.toUpperCase() ?? null }
          : {}),
      },
    });

    return NextResponse.json({ source: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui sumber media";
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
      return NextResponse.json({ error: "Format UUID sumber tidak valid" }, { status: 400 });
    }

    await prisma.source.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    // Konsep Database: Foreign Key onDelete: Restrict mencegah hapus sumber yg masih punya artikel
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return NextResponse.json(
        {
          error:
            "Sumber tidak dapat dihapus karena masih memiliki artikel terkait di tabel `articles` (Foreign Key Restrict). Nonaktifkan saja sumber ini.",
        },
        { status: 409 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Gagal menghapus sumber media";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
