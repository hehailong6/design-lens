import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serializeGlossary } from "@/lib/serializers";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const updated = await prisma.glossaryTerm.update({
      where: { id },
      data: {
        termEn: body.termEn,
        aliases: body.aliases,
        termZh: body.termZh,
        category: body.category,
        shortDefZh: body.shortDefZh,
        detailZh: body.detailZh,
        exampleZh: body.exampleZh,
        keepEnglish: body.keepEnglish,
      },
    });
    return NextResponse.json(serializeGlossary(updated));
  } catch (err) {
    const message = err instanceof Error ? err.message : "更新术语失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await prisma.glossaryTerm.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
