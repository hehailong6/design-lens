import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const CreateSystemSchema = z.object({
  name: z.string().min(1),
  nameZh: z.string().min(1),
  vendor: z.string().default("Custom"),
  category: z.enum(["os", "enterprise", "product", "china", "oss"]).default("product"),
  tagline: z.string().default(""),
  platform: z.string().default("Web"),
  language: z.enum(["en", "zh"]).default("en"),
  websiteUrl: z.string().url(),
  accentColor: z.string().default("#4C8DFF"),
});

export async function POST(req: Request) {
  try {
    const body = CreateSystemSchema.parse(await req.json());
    const baseSlug =
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "custom";
    const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const created = await prisma.customDesignSystem.create({
      data: {
        slug,
        name: body.name,
        nameZh: body.nameZh,
        vendor: body.vendor,
        category: body.category,
        tagline: body.tagline || `${body.nameZh} 官方设计系统文档`,
        platform: body.platform,
        language: body.language,
        websiteUrl: body.websiteUrl,
        accentColor: body.accentColor,
      },
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "添加设计系统失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }
  await prisma.customDesignSystem.delete({ where: { slug } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
