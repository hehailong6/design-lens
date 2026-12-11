import { prisma } from "./db";
import { DEFAULT_LLM_CONFIG, type LlmConfig } from "./types";

export type TranslationEngine = "llm" | "free";

// Lightweight in-memory cache for settings & glossary (refreshed every 15s, zero disk bloat)
let cachedGlossary: { termEn: string; termZh: string }[] = [];
let glossaryLoadedAt = 0;

export async function loadLlmConfig(): Promise<LlmConfig> {
  const rows = await prisma.appSetting.findMany({
    where: {
      key: { in: ["llm_provider", "llm_api_key", "llm_base_url", "llm_model"] },
    },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    provider:
      (map.get("llm_provider") as LlmConfig["provider"]) ||
      DEFAULT_LLM_CONFIG.provider,
    apiKey: map.get("llm_api_key") || "",
    baseUrl: map.get("llm_base_url") || DEFAULT_LLM_CONFIG.baseUrl,
    model: map.get("llm_model") || DEFAULT_LLM_CONFIG.model,
  };
}

async function getRelevantGlossaryHints(texts: string[]): Promise<string> {
  const now = Date.now();
  if (now - glossaryLoadedAt > 15000 || cachedGlossary.length === 0) {
    cachedGlossary = await prisma.glossaryTerm.findMany({
      select: { termEn: true, termZh: true },
    });
    glossaryLoadedAt = now;
  }

  const combined = texts.join(" ").toLowerCase();
  const matched = cachedGlossary.filter((g) =>
    combined.includes(g.termEn.toLowerCase())
  );
  if (matched.length === 0) return "";
  return (
    "\n术语参考：" +
    matched
      .slice(0, 12)
      .map((g) => `${g.termEn}=${g.termZh}`)
      .join("；")
  );
}

export async function translateFreeSingle(text: string): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=${encodeURIComponent(
    text.slice(0, 4000)
  )}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) throw new Error(`Free HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data?.[0])) return text;
  return data[0].map((seg: unknown[]) => String(seg?.[0] ?? "")).join("");
}

/**
 * Compact ultra-fast streaming line prompt:
 * Cuts prompt tokens by ~80% vs full-glossary JSON prompts for minimal TTFT,
 * and allows line-by-line streaming output `[0] ...` as soon as each line completes.
 */
function buildFastStreamSystemPrompt(relevantGlossary: string): string {
  return `你是资深中文 UI/UX 设计专家。把输入里每条 [序号] 后的英文设计系统文档忠实译为地道、自然、接近中文母语的表达。
规则：
1. 严格按 [序号] 译文 逐行输出，不要合并、不要省略、不要任何多余前后缀或解释。
2. 保留代码名与设计圈通用词（如 Token/FAB/Toast/Hover/Focus），消除生硬机翻腔。${relevantGlossary}`;
}

function buildIndexedUserPrompt(texts: string[]): string {
  return texts
    .map((t, i) => `[${i}] ${t.replace(/\r?\n/g, " ").trim()}`)
    .join("\n");
}

function parseIndexedLine(line: string): { i: number; zh: string } | null {
  const m = line.trim().match(/^\[(\d+)\]\s*(.+)$/);
  if (!m) return null;
  const idx = Number(m[1]);
  const zh = m[2].trim();
  if (!Number.isInteger(idx) || !zh) return null;
  return { i: idx, zh };
}

/**
 * Streams token deltas from OpenAI / DeepSeek / Ollama / Gemini / Anthropic
 * and invokes `onLine({ i, zh })` the millisecond each translated line finishes.
 */
export async function streamLlmTranslations(params: {
  config: LlmConfig;
  texts: string[];
  signal?: AbortSignal;
  onLine: (item: { i: number; zh: string }) => void;
}): Promise<number> {
  const { config, texts, signal, onLine } = params;
  const relevantGlossary = await getRelevantGlossaryHints(texts);
  const systemPrompt = buildFastStreamSystemPrompt(relevantGlossary);
  const userPrompt = buildIndexedUserPrompt(texts);

  let res: Response;
  let sseMode: "openai" | "gemini" | "anthropic" = "openai";

  if (config.provider === "gemini") {
    sseMode = "gemini";
    const base = (
      config.baseUrl || "https://generativelanguage.googleapis.com/v1beta"
    ).replace(/\/+$/, "");
    const model = config.model || "gemini-2.5-flash";
    res = await fetch(
      `${base}/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
        config.apiKey
      )}`,
      {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.2 },
        }),
      }
    );
  } else if (config.provider === "anthropic") {
    sseMode = "anthropic";
    const base = (config.baseUrl || "https://api.anthropic.com/v1").replace(
      /\/+$/,
      ""
    );
    res = await fetch(`${base}/messages`, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: config.model || "claude-3-5-sonnet-latest",
        max_tokens: 2048,
        temperature: 0.2,
        stream: true,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });
  } else {
    sseMode = "openai";
    const base = (config.baseUrl || "https://api.openai.com/v1").replace(
      /\/+$/,
      ""
    );
    res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model || "gpt-4o-mini",
        temperature: 0.2,
        stream: true,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
  }

  if (!res.ok || !res.body) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`LLM ${res.status}: ${errBody.slice(0, 180)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = "";
  let lineBuffer = "";
  let emittedCount = 0;

  const flushLines = (forceAll = false) => {
    const parts = lineBuffer.split("\n");
    if (!forceAll) {
      lineBuffer = parts.pop() || "";
    } else {
      lineBuffer = "";
    }
    for (const part of parts) {
      const parsed = parseIndexedLine(part);
      if (parsed && parsed.i >= 0 && parsed.i < texts.length) {
        onLine(parsed);
        emittedCount++;
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    sseBuffer += decoder.decode(value, { stream: true });
    const events = sseBuffer.split("\n");
    sseBuffer = events.pop() || "";

    for (const rawLine of events) {
      const trimmed = rawLine.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload);
        let delta = "";
        if (sseMode === "openai") {
          delta = json.choices?.[0]?.delta?.content || "";
        } else if (sseMode === "gemini") {
          delta = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
        } else if (sseMode === "anthropic") {
          if (json.type === "content_block_delta") {
            delta = json.delta?.text || "";
          }
        }
        if (delta) {
          lineBuffer += delta;
          if (lineBuffer.includes("\n")) {
            flushLines(false);
          }
        }
      } catch {
        // ignore partial SSE JSON frames
      }
    }
  }

  if (lineBuffer.trim()) {
    flushLines(true);
  }
  return emittedCount;
}
