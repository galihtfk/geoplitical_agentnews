import { NextResponse } from "next/server";
import { callCustomLlm, getPublicLlmConfig } from "@/lib/ai-agent/llm-client";

export async function GET() {
  return NextResponse.json({ config: getPublicLlmConfig() });
}

export async function POST() {
  const config = getPublicLlmConfig();

  try {
    const result = await callCustomLlm({
      messages: [
        {
          role: "system",
          content: "Balas singkat dalam 1 kalimat JSON valid: {\"status\":\"ok\",\"message\":\"...\"}",
        },
        {
          role: "user",
          content: "Ping koneksi untuk GeoPulse Desk.",
        },
      ],
      temperature: 0,
      maxTokens: 80,
      jsonMode: true,
      timeoutMs: 25_000,
    });

    return NextResponse.json({
      ok: true,
      config,
      resolvedModel: result.model,
      latencyMs: result.latencyMs,
      sampleReply: result.content.slice(0, 240),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghubungi endpoint LLM";
    return NextResponse.json(
      {
        ok: false,
        config,
        error: message,
      },
      { status: 502 }
    );
  }
}
