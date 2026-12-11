import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { loadLlmConfig } from "@/lib/translator";

export const dynamic = "force-dynamic";

const UpdateSettingsSchema = z.object({
  provider: z.enum(["openai", "gemini", "anthropic", "openai-compatible"]),
  apiKey: z.string(),
  baseUrl: z.string(),
  model: z.string(),
});

export async function GET() {
  const config = await loadLlmConfig();
  return NextResponse.json({
    ...config,
    hasApiKey: Boolean(config.apiKey),
  });
}

export async function PUT(req: Request) {
  try {
    const body = UpdateSettingsSchema.parse(await req.json());
    const pairs: [string, string][] = [
      ["llm_provider", body.provider],
      ["llm_api_key", body.apiKey.trim()],
      ["llm_base_url", body.baseUrl.trim()],
      ["llm_model", body.model.trim()],
    ];

    await Promise.all(
      pairs.map(([key, value]) =>
        prisma.appSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "保存设置失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
