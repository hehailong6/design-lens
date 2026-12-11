"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Columns2,
  Globe,
  BookMarked,
  Bookmark,
  Settings,
  Search,
  Sun,
  Moon,
  Layers,
  X,
  ArrowRight,
  Menu,
  Sparkles,
} from "lucide-react";
import { useAppData } from "./AppContext";
import { SYSTEM_CATEGORIES } from "@/data/catalog";

export function WorkbenchShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    systems,
    glossary,
    bookmarks,
    hasLlmKey,
    theme,
    toggleTheme,
  } = useAppData();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return { systems: systems.slice(0, 6), terms: glossary.slice(0, 4) };
    }
    const matchedSys = systems.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.nameZh.toLowerCase().includes(q) ||
        s.vendor.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q) ||
        s.platform.toLowerCase().includes(q)
    );
    const matchedTerms = glossary.filter(
      (g) =>
        g.termEn.toLowerCase().includes(q) ||
        g.termZh.toLowerCase().includes(q) ||
        g.aliases.toLowerCase().includes(q) ||
        g.shortDefZh.toLowerCase().includes(q)
    );
    return {
      systems: matchedSys.slice(0, 8),
      terms: matchedTerms.slice(0, 6),
    };
  }, [query, systems, glossary]);

  const navItems = [
    {
      href: "/",
      label: "设计系统大全",
      icon: LayoutGrid,
      badge: String(systems.length || 29),
      active: pathname === "/",
    },
    {
      href: "/compare",
      label: "官网双栏对比",
      icon: Columns2,
      active: pathname.startsWith("/compare"),
    },
    {
      href: "/read",
      label: "官网中文阅读器",
      icon: Globe,
      active: pathname.startsWith("/read"),
    },
    {
      href: "/glossary",
      label: "UI/UX 术语词典",
      icon: BookMarked,
      badge: glossary.length > 0 ? String(glossary.length) : undefined,
      active: pathname === "/glossary",
    },
    {
      href: "/bookmarks",
      label: "收藏的官网页",
      icon: Bookmark,
      badge: bookmarks.length > 0 ? String(bookmarks.length) : undefined,
      active: pathname === "/bookmarks",
    },
    {
      href: "/settings",
      label: "翻译引擎与扩展",
      icon: Settings,
      active: pathname === "/settings",
    },
  ];

  // Compact sidebar on /compare and /read so users get maximum screen width for official docs!
  const isWideWorkspace =
    pathname.startsWith("/compare") || pathname.startsWith("/read");

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-13 items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
        <Link
          href="/"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-sm">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[14px] font-bold tracking-tight text-[var(--text-primary)]">
              DesignLens
            </div>
            <div className="font-mono text-[10px] leading-none text-[var(--text-muted)]">
              官网聚合 · 母语译读
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded p-1 text-[var(--text-muted)] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Search */}
      <div className="p-2.5">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>搜索 29+ 官网或术语...</span>
          </span>
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-1.5 py-0.5 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 pb-4">
        <div className="space-y-0.5">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                item.active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge && (
                <span className="rounded-full bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </div>

        {/* Quick Category Jump */}
        <div className="space-y-0.5">
          <div className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            按分类浏览官网
          </div>
          {SYSTEM_CATEGORIES.map((cat) => {
            const count = systems.filter((s) => s.category === cat.id).length;
            return (
              <Link
                key={cat.id}
                href={`/?cat=${cat.id}`}
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <span className="truncate">{cat.labelZh}</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {count}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Translation Engine Status Card */}
        <Link
          href="/settings"
          onClick={() => setMobileNavOpen(false)}
          className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 transition-colors hover:border-[var(--accent)]"
        >
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--text-primary)]">
            <Sparkles
              className={`h-3.5 w-3.5 ${
                hasLlmKey ? "text-emerald-400" : "text-amber-400"
              }`}
            />
            <span>{hasLlmKey ? "LLM 母语精译已就绪" : "当前：免费即译模式"}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
            {hasLlmKey
              ? "已接通大模型与术语表，译文自动缓存到本地。"
              : "已可开箱中文读官网；填入 LLM Key 可升级母语专家级精译 →"}
          </p>
        </Link>
      </nav>

      {/* Theme Toggle */}
      <div className="border-t border-[var(--border-subtle)] p-2.5">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <span className="flex items-center gap-2">
            {theme === "dark" ? (
              <Moon className="h-3.5 w-3.5 text-blue-400" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-500" />
            )}
            <span>{theme === "dark" ? "暗色工作台" : "浅色模式"}</span>
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">切换</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] lg:block ${
          isWideWorkspace ? "w-[218px]" : "w-[244px]"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-[256px] border-r border-[var(--border-subtle)] bg-[var(--bg-panel)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="rounded-lg p-1.5 text-[var(--text-secondary)]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-[14px] font-bold">DesignLens</span>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="rounded-lg p-1.5 text-[var(--text-secondary)]"
          >
            <Search className="h-4 w-4" />
          </button>
        </header>

        <main className="flex-1">{children}</main>
      </div>

      {/* Cmd+K Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-panel)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜设计系统（Apple、Material、Polaris、Carbon、Arco）或 UI/UX 术语..."
                className="w-full bg-transparent text-[14px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {searchResults.systems.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    设计系统官网 · 点击直接中文阅读
                  </div>
                  <div className="space-y-1">
                    {searchResults.systems.map((s) => (
                      <button
                        key={s.slug}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                          router.push(
                            `/read?system=${s.slug}&url=${encodeURIComponent(
                              s.websiteUrl
                            )}`
                          );
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-hover)]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: s.accentColor }}
                            />
                            <span className="text-[13px] font-semibold">
                              {s.name}
                            </span>
                            <span className="text-[12px] text-[var(--text-muted)]">
                              {s.nameZh}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[11.5px] text-[var(--text-secondary)]">
                            {s.tagline}
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchResults.terms.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                    UI/UX 术语释义
                  </div>
                  <div className="space-y-1">
                    {searchResults.terms.map((term) => (
                      <button
                        key={term.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                          router.push(
                            `/glossary?q=${encodeURIComponent(term.termEn)}`
                          );
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-hover)]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[12.5px] font-semibold text-[var(--accent)]">
                            {term.termEn}
                          </span>
                          <span className="ml-2 text-[12.5px] font-medium">
                            {term.termZh}
                          </span>
                          <p className="mt-0.5 truncate text-[11.5px] text-[var(--text-secondary)]">
                            {term.shortDefZh}
                          </p>
                        </div>
                        <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                          {term.category}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
