import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { serializeGlossary } from "@/lib/serializers";
import {
  BUILTIN_DESIGN_SYSTEMS,
  type DesignSystemCatalogItem,
  type SystemCategoryId,
} from "@/data/catalog";
import { loadLlmConfig } from "@/lib/translator";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [customSystems, glossary, bookmarks, llmConfig] = await Promise.all([
      prisma.customDesignSystem.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.glossaryTerm.findMany({ orderBy: { termEn: "asc" } }),
      prisma.pageBookmark.findMany({ orderBy: { createdAt: "desc" } }),
      loadLlmConfig(),
    ]);

    const mappedCustom: DesignSystemCatalogItem[] = customSystems.map((c) => ({
      slug: c.slug,
      name: c.name,
      nameZh: c.nameZh,
      vendor: c.vendor,
      category: (c.category as SystemCategoryId) || "product",
      tagline: c.tagline,
      platform: c.platform,
      language: c.language === "zh" ? "zh" : "en",
      websiteUrl: c.websiteUrl,
      accentColor: c.accentColor,
      defaultViewMode: "proxy",
      quickLinks: { home: c.websiteUrl },
      isCustom: true,
    }));

    return NextResponse.json({
      systems: [...BUILTIN_DESIGN_SYSTEMS, ...mappedCustom],
      glossary: glossary.map(serializeGlossary),
      bookmarks,
      hasLlmKey: Boolean(llmConfig.apiKey),
      llmModel: llmConfig.model,
      llmProvider: llmConfig.provider,
    });
  } catch (err) {
    console.error("Bootstrap error:", err);
    return NextResponse.json({ error: "加载应用数据失败" }, { status: 500 });
  }
}
