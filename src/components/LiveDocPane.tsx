"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ExternalLink,
  RefreshCw,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useAppData } from "./AppContext";
import {
  QUICK_COMPARE_TOPICS,
  SYSTEM_CATEGORIES,
  type DesignSystemCatalogItem,
} from "@/data/catalog";
import { toMirrorUrl } from "@/lib/mirror-url";

export type TranslateMode = "zh" | "bilingual" | "original";

interface LiveDocPaneProps {
  paneId: string;
  systemSlug: string;
  url: string;
  onChangeSystem: (slug: string) => void;
  onChangeUrl: (url: string) => void;
  translateMode: TranslateMode;
  onChangeTranslateMode?: (mode: TranslateMode) => void;
  preferEngine: "auto" | "llm" | "free";
  compact?: boolean;
  labelBadge?: string;
}

export function LiveDocPane({
  paneId,
  systemSlug,
  url,
  onChangeSystem,
  onChangeUrl,
  translateMode,
  onChangeTranslateMode,
  preferEngine,
  labelBadge,
}: LiveDocPaneProps) {
  const { systems, hasLlmKey, toggleBookmark, isBookmarked } = useAppData();

  const activeSystem: DesignSystemCatalogItem | undefined = useMemo(
    () => systems.find((s) => s.slug === systemSlug) || systems[0],
    [systems, systemSlug]
  );

  const [addressInput, setAddressInput] = useState(url);
  const [liveUrl, setLiveUrl] = useState(url);
  const [history, setHistory] = useState<string[]>([url]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [pageTitle, setPageTitle] = useState(activeSystem?.name || "");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [appOrigin, setAppOrigin] = useState("http://localhost:3000");

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [status, setStatus] = useState<{
    state: "loading" | "translating" | "done";
    count: number;
    engineUsed?: string;
    fallbackReason?: string;
  }>({ state: "loading", count: 0 });

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAppOrigin(window.location.origin);
    }
  }, []);

  // Sync external URL prop updates (e.g. clicking Quick Component Compare pill)
  useEffect(() => {
    setAddressInput(url);
    setLiveUrl(url);
    setStatus({ state: "loading", count: 0 });
    setHistory((prev) => {
      if (prev[prev.length - 1] === url) return prev;
      return [...prev.slice(-19), url];
    });
    setHistoryIdx((prev) => prev + 1);
  }, [url]);

  const navigateTo = useCallback(
    (nextUrl: string) => {
      const cleaned = nextUrl.trim();
      if (!cleaned) return;
      const normalized = /^https?:\/\//i.test(cleaned)
        ? cleaned
        : `https://${cleaned}`;
      setAddressInput(normalized);
      setLiveUrl(normalized);
      onChangeUrl(normalized);
    },
    [onChangeUrl]
  );

  // Receive SPA route & live translation progress from the mirrored official page
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const msg = e.data;
      if (!msg || typeof msg !== "object" || msg.paneId !== paneId) return;
      if (msg.type === "dl:route" && typeof msg.url === "string") {
        setAddressInput(msg.url);
        setLiveUrl(msg.url);
        if (msg.title) setPageTitle(msg.title);
      } else if (msg.type === "dl:status") {
        setStatus({
          state: msg.state || "done",
          count: Number(msg.count || 0),
          engineUsed: msg.engineUsed,
          fallbackReason: msg.fallbackReason,
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [paneId]);

  // Push instant mode switches (纯中文 / 中英双语 / 原文) into the live webpage without reloading
  useEffect(() => {
    if (!iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: "dl:set-mode", mode: translateMode },
      "*"
    );
  }, [translateMode]);

  useEffect(() => {
    if (!iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: "dl:set-engine", engine: preferEngine },
      "*"
    );
  }, [preferEngine]);

  const mirrorSrc = useMemo(() => {
    return toMirrorUrl(url, appOrigin, {
      mode: translateMode,
      engine: preferEngine,
      paneId,
    });
    // Exclude translateMode/preferEngine so toggling mode uses instant postMessage with 0 reload!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, appOrigin, paneId, reloadNonce]);

  const canBack = historyIdx > 0 && history.length > 1;
  const bookmarked = isBookmarked(liveUrl);

  const goBack = () => {
    if (!canBack) return;
    const prevIdx = Math.max(0, historyIdx - 1);
    const prevUrl = history[prevIdx];
    if (prevUrl) {
      setHistoryIdx(prevIdx);
      onChangeUrl(prevUrl);
    }
  };

  const quickEntries = activeSystem
    ? QUICK_COMPARE_TOPICS.filter((t) => Boolean(activeSystem.quickLinks[t.key]))
    : [];

  return (
    <div className="flex h-full min-h-[74vh] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]">
      {/* Row 1: System Selector + Quick Official Page Jump + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {labelBadge && (
            <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              {labelBadge}
            </span>
          )}
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: activeSystem?.accentColor || "#4C8DFF" }}
          />
          <select
            value={systemSlug}
            onChange={(e) => onChangeSystem(e.target.value)}
            className="max-w-[195px] truncate rounded-md border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-1 text-[12.5px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          >
            {SYSTEM_CATEGORIES.map((cat) => {
              const list = systems.filter((s) => s.category === cat.id);
              if (list.length === 0) return null;
              return (
                <optgroup key={cat.id} label={cat.labelZh}>
                  {list.map((sys) => (
                    <option key={sys.slug} value={sys.slug}>
                      {sys.name} {sys.language === "zh" ? "· 中文" : ""}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>

          {quickEntries.length > 1 && (
            <select
              value=""
              onChange={(e) => {
                const target =
                  activeSystem?.quickLinks[
                    e.target.value as keyof typeof activeSystem.quickLinks
                  ];
                if (target) navigateTo(target);
              }}
              className="hidden max-w-[145px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-1 text-[11.5px] text-[var(--text-secondary)] outline-none sm:block"
            >
              <option value="">官网页面直达...</option>
              {quickEntries.map((q) => (
                <option key={q.key} value={q.key}>
                  {q.labelZh} ({q.labelEn})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onChangeTranslateMode && (
            <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-0.5 text-[11px]">
              {(
                [
                  { id: "zh", label: "中文" },
                  { id: "bilingual", label: "双语" },
                  { id: "original", label: "原文" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeTranslateMode(m.id)}
                  className={`rounded px-2 py-0.5 font-medium ${
                    translateMode === m.id
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              toggleBookmark({
                url: liveUrl,
                title: pageTitle || activeSystem?.name || liveUrl,
                systemSlug: activeSystem?.slug,
                systemName: activeSystem?.name,
                category: activeSystem?.category,
              })
            }
            className={`rounded-md p-1.5 transition-colors ${
              bookmarked
                ? "bg-amber-500/15 text-amber-400"
                : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            }`}
            title={bookmarked ? "取消收藏此官网页" : "收藏此官方页面"}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={bookmarked ? "currentColor" : "none"}
            />
          </button>

          <a
            href={liveUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]"
            title="在浏览器新标签页打开原官网"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Row 2: Mini Browser Address Bar & Real-Time Streaming Translation Status */}
      <div className="flex items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5">
        <button
          type="button"
          onClick={goBack}
          disabled={!canBack}
          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] disabled:opacity-30"
          title="返回上一页"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setStatus({ state: "loading", count: 0 });
            setReloadNonce((n) => n + 1);
          }}
          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
          title="刷新当前官网页面"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTo(addressInput);
          }}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 focus-within:border-[var(--accent)]"
        >
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="输入任意设计系统官网 URL 后按回车..."
            className="w-full bg-transparent font-mono text-[11.5px] text-[var(--text-primary)] outline-none"
          />
          <button
            type="submit"
            className="text-[var(--text-muted)] hover:text-[var(--accent)]"
            title="跳转"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="hidden shrink-0 items-center gap-1.5 text-[11px] md:flex">
          {status.state === "loading" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-muted)]">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>加载官网...</span>
            </span>
          ) : status.state === "translating" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent)]">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>流式精译中 ({status.count})</span>
            </span>
          ) : translateMode === "original" ? (
            <span className="rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-muted)]">
              英文原版
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-emerald-400">
              <Sparkles className="h-3 w-3" />
              <span>
                {status.engineUsed === "llm" || (hasLlmKey && preferEngine !== "free")
                  ? `LLM 流式精译${status.count > 0 ? ` (${status.count})` : ""}`
                  : `免费即译${status.count > 0 ? ` (${status.count})` : ""}`}
              </span>
            </span>
          )}
        </div>
      </div>

      {status.fallbackReason && (
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-[11.5px] text-amber-300">
          <span className="truncate">{status.fallbackReason}</span>
          <Link href="/settings" className="shrink-0 underline">
            检查 API 设置
          </Link>
        </div>
      )}

      {/* 100% Real Original Website Mirror Frame */}
      <div className="relative flex-1 bg-white">
        <iframe
          ref={iframeRef}
          key={mirrorSrc}
          src={mirrorSrc}
          onLoad={() =>
            setStatus((prev) =>
              prev.state === "loading" ? { ...prev, state: "done" } : prev
            )
          }
          title={`${activeSystem?.name || "Design System"} Official Site`}
          className="h-full min-h-[70vh] w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
        />
      </div>
    </div>
  );
}
