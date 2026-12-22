/**
 * Custom OpenAI-Compatible LLM Client
 * Mendukung berbagai provider & proxy OpenAI-compatible:
 * OpenAI, OpenRouter, DeepSeek, Groq, Together, LiteLLM, Gemini OpenAI-compat,
 * Ollama, LM Studio, vLLM, maupun custom API gateway milik pengguna.
 */

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  isLocalEndpoint: boolean;
  hasApiKey: boolean;
}

export interface PublicLlmConfig {
  baseUrl: string;
  model: string;
  isLocalEndpoint: boolean;
  hasApiKey: boolean;
}

export function getLlmConfig(): LlmConfig {
  const rawBaseUrl = process.env.LLM_BASE_URL?.trim() || "http://localhost:11434/v1";
  const baseUrl = rawBaseUrl.replace(/\/+$/, "");
  const apiKey = process.env.LLM_API_KEY?.trim() || "";
  const model = process.env.LLM_MODEL?.trim() || "qwen2.5:7b";

  const isLocalEndpoint =
    baseUrl.includes("localhost") ||
    baseUrl.includes("127.0.0.1") ||
    baseUrl.includes("0.0.0.0");

  return {
    baseUrl,
    apiKey,
    model,
    isLocalEndpoint,
    hasApiKey: apiKey.length > 0,
  };
}

export function getPublicLlmConfig(): PublicLlmConfig {
  const { baseUrl, model, isLocalEndpoint, hasApiKey } = getLlmConfig();
  return { baseUrl, model, isLocalEndpoint, hasApiKey };
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCompletionOptions {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

export interface ChatCompletionResult {
  content: string;
  model: string;
  latencyMs: number;
  raw: unknown;
}

/**
 * Mengekstrak payload JSON bersih dari output LLM, termasuk jika model
 * membungkus JSON di dalam blok markdown ```json ... ``` atau teks pengantar.
 */
export function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

async function sendCompletionRequest(
  config: LlmConfig,
  options: ChatCompletionOptions,
  includeJsonFormat: boolean
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000);

  try {
    const body: Record<string, unknown> = {
      model: config.model,
      messages: options.messages,
      temperature: options.temperature ?? 0.2,
    };

    if (options.maxTokens) {
      body.max_tokens = options.maxTokens;
    }

    if (includeJsonFormat) {
      body.response_format = { type: "json_object" };
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }

    return await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Mengirim request ke custom endpoint `/chat/completions`.
 * Jika endpoint tidak mendukung `response_format: { type: "json_object" }`
 * (HTTP 400/422), fungsi ini otomatis mencoba ulang tanpa parameter tersebut.
 */
export async function callCustomLlm(
  options: ChatCompletionOptions
): Promise<ChatCompletionResult> {
  const config = getLlmConfig();
  const startedAt = Date.now();

  let response = await sendCompletionRequest(config, options, Boolean(options.jsonMode));

  if (options.jsonMode && (response.status === 400 || response.status === 422)) {
    response = await sendCompletionRequest(config, options, false);
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(
      `LLM endpoint error (${response.status}) di ${config.baseUrl}: ${errorText.slice(0, 300)}`
    );
  }

  const raw = (await response.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string | null } }>;
  };

  const content = raw.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("LLM endpoint mengembalikan konten kosong.");
  }

  return {
    content,
    model: raw.model ?? config.model,
    latencyMs: Date.now() - startedAt,
    raw,
  };
}
