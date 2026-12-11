"use client";

import React, { Suspense, useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Globe,
  Columns2,
  Search,
  ExternalLink,
  Sparkles,
  Plus,
  ArrowRight,
  Languages,
} from "lucide-react";
import { useAppData } from "@/components/AppContext";
import {
  QUICK_COMPARE_TOPICS,
  SYSTEM_CATEGORIES,
  type QuickTopicKey,
  type SystemCategoryId,
} from "@/data/catalog";

function DirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { systems, hasLlmKey, loading } = useAppData();

  const initialCat = (searchParams.get("cat") as SystemCategoryId | null) || "all";
  const [category, setCategory] = useState<"all" | SystemCategoryId>(initialCat);
  const [langFilter, setLangFilter] = useState<"all" | "en" | "zh">("all");
  const [search, setSearch] = useState("");

  // Quick Side-by-Side Compare Launcher
  const [cmpLeft, setCmpLeft] = useState("apple-hig");
  const [cmpRight, setCmpRight] = useState("material-3");
  const [cmpTopic, setCmpTopic] = useState<QuickTopicKey>("button");

  useEffect(() => {
    const c = searchParams.get("cat") as SystemCategoryId | null;
    if (c && SYSTEM_CATEGORIES.some((x) => x.id === c)) {
      setCategory(c);
    } else if (!c) {
      setCategory("all");
    }
  }, [searchParams]);

  const filteredSystems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return systems.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (langFilter !== "all" && s.language !== langFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nameZh.toLowerCase().includes(q) ||
        s.vendor.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q) ||
        s.platform.toLowerCase().includes(q)
      );
    });
  }, [systems, category, langFilter, search]);

  const grouped = useMemo(() => {
    return SYSTEM_CATEGORIES.map((cat) => ({
      cat,
      items: filteredSystems.filter((s) => s.category === cat.id),
    })).filter((g) => g.items.length > 0);
  }, [filteredSystems]);

  const launchCompare = () => {
    router.push(`/compare?left=${cmpLeft}&right=${cmpRight}&topic=${cmpTopic}`);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[13px] text-[var(--text-muted)]">
        正在加载主流设计系统聚合目录...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1380px] px-5 py-7 lg:px-8">
      {/* Hero + Instant Official Dual-Compare Launcher */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-6">
        <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                已聚合 {systems.length} 套主流设计系统官网 · 5 大分类
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]">
                <Sparkles className="h-3 w-3" />
                {hasLlmKey
                  ? "LLM 流式母语精译已就绪（4路并发 · 原站原地翻译）"
                  : "开箱免费即译已就绪（配置 Key 升级 LLM 流式母语精译）"}
              </span>
            </div>
            <h1 className="text-[24px] font-bold tracking-tight text-[var(--text-primary)] lg:text-[28px]">
              主流设计系统官网聚合 · 沉浸式中文阅读台
            </h1>
            <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              不做二手总结与改写，直接打开各大设计系统**真实官方网站**进行母语级中文阅读（支持纯中文 / 中英双语 / 英文原文一键切换，并自动缓存到本地），或任意挑两套官网同屏双栏对比同一组件。
            </p>
          </div>

          {/* Quick Side-by-Side Official Compare Box */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 xl:min-w-[440px]">
            <div className="mb-2.5 flex items-center justify-between text-[11.5px] font-semibold text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <Columns2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                快速发起两套官网双栏对比
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                同步打开对应组件官网页
              </span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <select
                value={cmpLeft}
                onChange={(e) => setCmpLeft(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-[12.5px] font-medium outline-none focus:border-[var(--accent)]"
              >
                {systems.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
              <span className="font-mono text-[11px] font-bold text-[var(--text-muted)]">
                VS
              </span>
              <select
                value={cmpRight}
                onChange={(e) => setCmpRight(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-[12.5px] font-medium outline-none focus:border-[var(--accent)]"
              >
                {systems.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <select
                value={cmpTopic}
                onChange={(e) => setCmpTopic(e.target.value as QuickTopicKey)}
                className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-[12px] text-[var(--text-secondary)] outline-none focus:border-[var(--accent)]"
              >
                {QUICK_COMPARE_TOPICS.map((t) => (
                  <option key={t.key} value={t.key}>
                    对比页面：{t.labelZh} ({t.labelEn})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={launchCompare}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-[12.5px] font-semibold text-white shadow-sm hover:brightness-110"
              >
                <span>开始双栏对比</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Category & Filter Bar */}
      <div className="mt-6 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
              category === "all"
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            全部分类 ({systems.length})
          </button>
          {SYSTEM_CATEGORIES.map((cat) => {
            const cnt = systems.filter((s) => s.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                  category === cat.id
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                }`}
              >
                {cat.labelZh} ({cnt})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-0.5 text-[11.5px]">
            {(
              [
                { id: "all", label: "全部语言" },
                { id: "en", label: "英文官网" },
                { id: "zh", label: "原生中文" },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLangFilter(l.id)}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  langFilter === l.id
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜品牌、厂商或平台..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] py-1.5 pr-3 pl-8.5 text-[12.5px] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <Link
            href="/settings#add-system"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>收录新官网</span>
          </Link>
        </div>
      </div>

      {/* Categorized Design Systems Grid */}
      <div className="mt-7 space-y-9">
        {grouped.map(({ cat, items }) => (
          <section key={cat.id}>
            <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
                  {cat.labelZh}
                </h2>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {cat.labelEn} · {items.length} 套
                </span>
              </div>
              <span className="text-[12px] text-[var(--text-muted)]">
                {cat.descZh}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
              {items.map((sys) => {
                const featuredLinks = QUICK_COMPARE_TOPICS.filter(
                  (t) => t.key !== "home" && Boolean(sys.quickLinks[t.key])
                ).slice(0, 5);

                return (
                  <div
                    key={sys.slug}
                    className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-4 transition-all hover:border-[var(--border-strong)] hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: sys.accentColor }}
                            />
                            <h3 className="truncate text-[15.5px] font-semibold text-[var(--text-primary)]">
                              {sys.name}
                            </h3>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
                            <span>{sys.nameZh}</span>
                            <span>·</span>
                            <span className="font-mono text-[10.5px]">
                              {sys.platform}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            sys.language === "zh"
                              ? "bg-emerald-500/12 text-emerald-400"
                              : "bg-blue-500/12 text-blue-400"
                          }`}
                        >
                          <Languages className="h-2.5 w-2.5" />
                          {sys.language === "zh" ? "原生中文" : "英文·自动译"}
                        </span>
                      </div>

                      <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                        {sys.tagline}
                      </p>

                      {/* Official Component Quick Jump Chips */}
                      {featuredLinks.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {featuredLinks.map((lnk) => (
                            <Link
                              key={lnk.key}
                              href={`/read?system=${sys.slug}&url=${encodeURIComponent(
                                sys.quickLinks[lnk.key]!
                              )}`}
                              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              {lnk.labelZh}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Card Footer Actions */}
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <Link
                        href={`/read?system=${sys.slug}&url=${encodeURIComponent(
                          sys.websiteUrl
                        )}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white transition-all hover:brightness-110"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>
                          {sys.language === "zh"
                            ? "进入官网阅读"
                            : "中文打开官网"}
                        </span>
                      </Link>

                      <Link
                        href={`/compare?left=${sys.slug}&right=${
                          sys.slug === "material-3" ? "apple-hig" : "material-3"
                        }&topic=button`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        title="以此设计系统开启双栏对比"
                      >
                        <Columns2 className="h-3.5 w-3.5" />
                        <span>对比</span>
                      </Link>

                      <a
                        href={sys.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        title="在浏览器新窗口打开原官网"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-[13px] text-[var(--text-muted)]">
          正在加载设计系统目录...
        </div>
      }
    >
      <DirectoryContent />
    </Suspense>
  );
}
