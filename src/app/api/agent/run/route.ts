import { NextResponse } from "next/server";
import { z } from "zod";
import { runGeopoliticalAgentPipeline } from "@/lib/ai-agent/pipeline";

const RunAgentBodySchema = z
  .object({
    maxPerSource: z.number().int().min(1).max(15).optional(),
    maxAnalyze: z.number().int().min(1).max(20).optional(),
    skipFetch: z.boolean().optional(),
    skipAnalyze: z.boolean().optional(),
    retryFailed: z.boolean().optional(),
  })
  .optional();

export async function POST(request: Request) {
  try {
    let rawBody: unknown = undefined;
    const text = await request.text();
    if (text.trim().length > 0) {
      rawBody = JSON.parse(text);
    }

    const parsed = RunAgentBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Parameter request tidak valid",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const report = await runGeopoliticalAgentPipeline({
      triggerType: "MANUAL",
      ...parsed.data,
    });

    const httpStatus = report.status === "FAILED" ? 207 : 200;
    return NextResponse.json(report, { status: httpStatus });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menjalankan AI Agent pipeline";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
