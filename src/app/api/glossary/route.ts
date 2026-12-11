import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { serializeGlossary } from "@/lib/serializers";

const CreateTermSchema = z.object({
  termEn: z.string().min(1),
  aliases: z.string().default(""),
  termZh: z.string().min(1),
  category: z.string().default("基础概念"),
  shortDefZh: z.string().min(1),
  detailZh: z.string().default(""),
  exampleZh: z.string().default(""),
  keepEnglish: z.boolean().default(false),
});

export async function GET() {
  const terms = await prisma.glossaryTerm.findMany({
    orderBy: { termEn: "asc" },
  });
  return NextResponse.json(terms.map(serializeGlossary));
}

export async function POST(req: Request) {
  try {
    const body = CreateTermSchema.parse(await req.json());
    const created = await prisma.glossaryTerm.upsert({
      where: { termEn: body.termEn.trim() },
      update: {
        aliases: body.aliases,
        termZh: body.termZh,
        category: body.category,
        shortDefZh: body.shortDefZh,
        detailZh: body.detailZh || body.shortDefZh,
        exampleZh: body.exampleZh,
        keepEnglish: body.keepEnglish,
      },
      create: {
        termEn: body.termEn.trim(),
        aliases: body.aliases,
        termZh: body.termZh,
        category: body.category,
        shortDefZh: body.shortDefZh,
        detailZh: body.detailZh || body.shortDefZh,
        exampleZh: body.exampleZh,
        keepEnglish: body.keepEnglish,
      },
    });
    return NextResponse.json(serializeGlossary(created), { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "保存术语失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
