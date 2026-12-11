import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const ToggleBookmarkSchema = z.object({
  url: z.string().url(),
  title: z.string().default("未命名文档"),
  systemSlug: z.string().default(""),
  systemName: z.string().default(""),
  category: z.string().default(""),
});

export async function GET() {
  const rows = await prisma.pageBookmark.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  try {
    const body = ToggleBookmarkSchema.parse(await req.json());
    const existing = await prisma.pageBookmark.findUnique({
      where: { url: body.url },
    });
    if (existing) {
      await prisma.pageBookmark.delete({ where: { id: existing.id } });
      return NextResponse.json({ bookmarked: false });
    }
    const created = await prisma.pageBookmark.create({ data: body });
    return NextResponse.json({ bookmarked: true, bookmark: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "收藏操作失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }
  await prisma.pageBookmark.delete({ where: { id } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
