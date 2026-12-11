import { NextResponse } from "next/server";
import { z } from "zod";
import {
  loadLlmConfig,
  streamLlmTranslations,
  translateFreeSingle,
} from "@/lib/translator";

export const dynamic = "force-dynamic";

const StreamTranslateSchema = z.object({
  texts: z.array(z.string()).min(1).max(30),
  preferEngine: z.enum(["auto", "llm", "free"]).default("auto"),
});

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
  let body: z.infer<typeof StreamTranslateSchema>;
  try {
    body = StreamTranslateSchema.parse(await req.json());
  } catch {
    return NextResponse.json(
      { error: "Invalid translation request" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const config = await loadLlmConfig();
  const useLlm =
    body.preferEngine !== "free" && Boolean(config.apiKey && config.apiKey.trim());

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: Record<string, unknown>) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
        } catch {
          // client closed connection
        }
      };

      const emitted = new Set<number>();

      if (useLlm) {
        try {
          await streamLlmTranslations({
            config,
            texts: body.texts,
            signal: req.signal,
            onLine: ({ i, zh }) => {
              if (!emitted.has(i)) {
                emitted.add(i);
                send({ i, zh, engine: "llm" });
              }
            },
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "LLM 调用失败";
          send({
            meta: "fallback",
            reason: `LLM 精译失败（${msg}），已自动切换免费引擎兜底`,
          });
        }
      }

      // Fill any remaining untranslated indices via fast parallel free engine
      const remaining = body.texts
        .map((text, i) => ({ text, i }))
        .filter((x) => !emitted.has(x.i));

      if (remaining.length > 0) {
        await Promise.all(
          remaining.map(async ({ text, i }) => {
            try {
              const zh = await translateFreeSingle(text);
              send({ i, zh, engine: "free" });
            } catch {
              send({ i, zh: text, engine: "free" });
            }
          })
        );
      }

      send({ done: true });
      try {
        controller.close();
      } catch {}
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
