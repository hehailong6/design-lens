import { NextResponse } from "next/server";
import { z } from "zod";
import { translateFreeSingle } from "@/lib/translator";

const TranslateSchema = z.object({
  texts: z.array(z.string()).max(30),
});

export async function POST(req: Request) {
  try {
    const body = TranslateSchema.parse(await req.json());
    const translations = await Promise.all(
      body.texts.map((t) => translateFreeSingle(t).catch(() => t))
    );
    return NextResponse.json({ translations, engineUsed: "free" });
  } catch {
    return NextResponse.json({ error: "翻译失败" }, { status: 400 });
  }
}
