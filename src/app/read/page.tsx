"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Columns2, Sparkles, Settings } from "lucide-react";
import { useAppData } from "@/components/AppContext";
import { LiveDocPane, type TranslateMode } from "@/components/LiveDocPane";

function ReaderPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { systems, hasLlmKey } = useAppData();

  const initialSys = searchParams.get("system") || "apple-hig";
  const [systemSlug, setSystemSlug] = useState(initialSys);
  const [url, setUrl] = useState(
    searchParams.get("url") ||
      "https://developer.apple.com/design/human-interface-guidelines/buttons"
  );
  const [translateMode, setTranslateMode] = useState<TranslateMode>("zh");
  const [preferEngine, setPreferEngine] = useState<"auto" | "llm" | "free">("auto");

  useEffect(() => {
    const qSys = searchParams.get("system");
    const qUrl = searchParams.get("url");
    if (qSys) setSystemSlug(qSys);
    if (qUrl) {
      setUrl(qUrl);
    } else if (qSys && systems.length > 0) {
      const found = systems.find((s) => s.slug === qSys);
      if (found) setUrl(found.websiteUrl);
    }
  }, [searchParams, systems]);

  const handleChangeSystem = (nextSlug: string) => {
    setSystemSlug(nextSlug);
    const found = systems.find((s) => s.slug === nextSlug);
    if (found) {
      setUrl(found.websiteUrl);
      router.replace(
        `/read?system=${nextSlug}&url=${encodeURIComponent(found.websiteUrl)}`
      );
    }
  };

  return (
    <div className="flex h-[calc(100vh-0px)] flex-col p-3 lg:p-4">
      {/* Compact Global Reading Controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
            译文展示：
          </span>
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11.5px]">
            {(
              [
                { id: "zh", label: "纯母语中文" },
                { id: "bilingual", label: "中英双语对照" },
                { id: "original", label: "英文原文" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTranslateMode(m.id)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  translateMode === m.id
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <select
            value={preferEngine}
            onChange={(e) =>
              setPreferEngine(e.target.value as "auto" | "llm" | "free")
            }
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11.5px] text-[var(--text-secondary)] outline-none"
          >
            <option value="auto">
              引擎：自动（{hasLlmKey ? "优先 LLM 母语精译" : "免费即译"}）
            </option>
            <option value="llm" disabled={!hasLlmKey}>
              引擎：强制 LLM 母语精译{!hasLlmKey ? "（需配置Key）" : ""}
            </option>
            <option value="free">引擎：免费即时翻译</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {!hasLlmKey && (
            <Link
              href="/settings"
              className="hidden items-center gap-1 rounded-lg bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-medium text-amber-400 hover:bg-amber-500/20 md:inline-flex"
            >
              <Sparkles className="h-3 w-3" />
              <span>配 LLM Key 升级母语级精译</span>
            </Link>
          )}
          <Link
            href={`/compare?left=${systemSlug}&leftUrl=${encodeURIComponent(url)}&right=${
              systemSlug === "material-3" ? "apple-hig" : "material-3"
            }`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-white hover:brightness-110"
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>开启右侧双栏对比</span>
          </Link>
          <Link
            href="/settings"
            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            title="翻译引擎设置"
          >
            <Settings className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Fullscreen Live Official Reader Pane */}
      <div className="min-h-0 flex-1">
        <LiveDocPane
          paneId="single-reader"
          systemSlug={systemSlug}
          url={url}
          onChangeSystem={handleChangeSystem}
          onChangeUrl={setUrl}
          translateMode={translateMode}
          preferEngine={preferEngine}
        />
      </div>
    </div>
  );
}

export default function ReadPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-[13px] text-[var(--text-muted)]">
          正在加载官网中文阅读器...
        </div>
      }
    >
      <ReaderPageContent />
    </Suspense>
  );
}
