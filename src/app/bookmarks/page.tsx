"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Globe, Columns2, ExternalLink, Trash2 } from "lucide-react";
import { useAppData } from "@/components/AppContext";

export default function BookmarksPage() {
  const { bookmarks, refreshData } = useAppData();

  const removeBookmark = async (id: string) => {
    await fetch(`/api/bookmarks?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await refreshData();
  };

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-7 lg:px-8">
      <div className="flex items-center gap-2 text-[12px] font-medium text-amber-400">
        <Bookmark className="h-4 w-4" fill="currentColor" />
        <span>收藏的官方文档页</span>
      </div>
      <h1 className="mt-1 text-[24px] font-bold text-[var(--text-primary)]">
        我的收藏 ({bookmarks.length})
      </h1>
      <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
        在阅读或双栏对比任意设计系统官网时点击书签即可收藏，下次一键重新打开中文阅读（已翻译段落秒开）。
      </p>

      {bookmarks.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-panel)] py-16 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-[var(--text-muted)] opacity-50" />
          <p className="mt-3 text-[14px] font-medium text-[var(--text-secondary)]">
            还没有收藏任何设计系统官网页面
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white"
          >
            <Globe className="h-4 w-4" />
            <span>去浏览 29+ 设计系统大全</span>
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-2.5">
          {bookmarks.map((bm) => (
            <div
              key={bm.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {bm.systemName && (
                    <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                      {bm.systemName}
                    </span>
                  )}
                  <h3 className="truncate text-[14.5px] font-semibold text-[var(--text-primary)]">
                    {bm.title}
                  </h3>
                </div>
                <div className="mt-1 truncate font-mono text-[11.5px] text-[var(--text-muted)]">
                  {bm.url}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/read?system=${bm.systemSlug || "apple-hig"}&url=${encodeURIComponent(
                    bm.url
                  )}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>中文阅读</span>
                </Link>
                <Link
                  href={`/compare?left=${bm.systemSlug || "apple-hig"}&leftUrl=${encodeURIComponent(
                    bm.url
                  )}&right=material-3`}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  <span>对比</span>
                </Link>
                <a
                  href={bm.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  title="新标签页打开"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => removeBookmark(bm.id)}
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:border-rose-500/40 hover:text-rose-400"
                  title="移除收藏"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
