"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeftRight, Sparkles, Compass } from "lucide-react";
import { useAppData } from "@/components/AppContext";
import { LiveDocPane, type TranslateMode } from "@/components/LiveDocPane";
import { QUICK_COMPARE_TOPICS, type QuickTopicKey } from "@/data/catalog";

function CompareWorkbenchContent() {
  const searchParams = useSearchParams();
  const { systems, hasLlmKey } = useAppData();

  const [leftSlug, setLeftSlug] = useState(
    searchParams.get("left") || "apple-hig"
  );
  const [rightSlug, setRightSlug] = useState(
    searchParams.get("right") || "material-3"
  );
  const [activeTopic, setActiveTopic] = useState<QuickTopicKey>(
    (searchParams.get("topic") as QuickTopicKey) || "button"
  );

  const [leftUrl, setLeftUrl] = useState(
    searchParams.get("leftUrl") ||
      "https://developer.apple.com/design/human-interface-guidelines/buttons"
  );
  const [rightUrl, setRightUrl] = useState(
    searchParams.get("rightUrl") ||
      "https://m3.material.io/components/buttons/overview"
  );

  const [translateMode, setTranslateMode] = useState<TranslateMode>("zh");
  const [preferEngine, setPreferEngine] = useState<"auto" | "llm" | "free">("auto");

  // Resolve initial URLs once catalog loads
  useEffect(() => {
    if (systems.length === 0) return;
    const qLeft = searchParams.get("left");
    const qRight = searchParams.get("right");
    const qTopic = (searchParams.get("topic") as QuickTopicKey) || "button";
    const qLeftUrl = searchParams.get("leftUrl");
    const qRightUrl = searchParams.get("rightUrl");

    const lSys = systems.find((s) => s.slug === (qLeft || leftSlug)) || systems[0];
    const rSys = systems.find((s) => s.slug === (qRight || rightSlug)) || systems[1];

    if (qLeft) setLeftSlug(lSys.slug);
    if (qRight) setRightSlug(rSys.slug);
    if (searchParams.get("topic")) setActiveTopic(qTopic);

    if (qLeftUrl) {
      setLeftUrl(qLeftUrl);
    } else {
      setLeftUrl(lSys.quickLinks[qTopic] || lSys.websiteUrl);
    }

    if (qRightUrl) {
      setRightUrl(qRightUrl);
    } else {
      setRightUrl(rSys.quickLinks[qTopic] || rSys.websiteUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [systems.length]);

  const handleSelectTopic = (topicKey: QuickTopicKey) => {
    setActiveTopic(topicKey);
    const lSys = systems.find((s) => s.slug === leftSlug);
    const rSys = systems.find((s) => s.slug === rightSlug);
    if (lSys) {
      setLeftUrl(lSys.quickLinks[topicKey] || lSys.websiteUrl);
    }
    if (rSys) {
      setRightUrl(rSys.quickLinks[topicKey] || rSys.websiteUrl);
    }
  };

  const handleChangeLeftSystem = (slug: string) => {
    setLeftSlug(slug);
    const sys = systems.find((s) => s.slug === slug);
    if (sys) {
      setLeftUrl(sys.quickLinks[activeTopic] || sys.websiteUrl);
    }
  };

  const handleChangeRightSystem = (slug: string) => {
    setRightSlug(slug);
    const sys = systems.find((s) => s.slug === slug);
    if (sys) {
      setRightUrl(sys.quickLinks[activeTopic] || sys.websiteUrl);
    }
  };

  const swapSides = () => {
    const tmpSlug = leftSlug;
    const tmpUrl = leftUrl;
    setLeftSlug(rightSlug);
    setLeftUrl(rightUrl);
    setRightSlug(tmpSlug);
    setRightUrl(tmpUrl);
  };

  return (
    <div className="flex min-h-screen flex-col p-3 lg:h-screen lg:p-3.5">
      {/* Top Synchronized Official Comparison Control Bar */}
      <div className="mb-3 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Global Translation Mode + Swap */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12.5px] font-bold text-[var(--text-primary)]">
              真实官网双栏对比
            </span>
            <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11.5px]">
              {(
                [
                  { id: "zh", label: "两边纯中文" },
                  { id: "bilingual", label: "两边双语对照" },
                  { id: "original", label: "两边英文原版" },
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
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11.5px] text-[var(--text-secondary)] outline-none"
            >
              <option value="auto">
                译文引擎：{hasLlmKey ? "LLM 母语精译" : "免费即译"}
              </option>
              <option value="llm" disabled={!hasLlmKey}>
                强制 LLM 母语精译{!hasLlmKey ? "（未配Key）" : ""}
              </option>
              <option value="free">免费即时翻译</option>
            </select>

            <button
              type="button"
              onClick={swapSides}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>左右互换</span>
            </button>
          </div>

          {!hasLlmKey && (
            <Link
              href="/settings"
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-medium text-amber-400 hover:bg-amber-500/20"
            >
              <Sparkles className="h-3 w-3" />
              <span>填入 LLM Key 升级母语级 UI/UX 精译 →</span>
            </Link>
          )}
        </div>

        {/* Row 2: One-Click Sync Component Jump Across Both Official Websites */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
            <Compass className="h-3 w-3" />
            <span>同步直达官网组件：</span>
          </span>
          {QUICK_COMPARE_TOPICS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => handleSelectTopic(t.key)}
              className={`shrink-0 rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                activeTopic === t.key
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent)]/40"
                  : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.labelZh}
            </button>
          ))}
        </div>
      </div>

      {/* Fixed 50 / 50 Dual-Pane Real Official Websites */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
        <LiveDocPane
          paneId="compare-left"
          labelBadge="左 A"
          systemSlug={leftSlug}
          url={leftUrl}
          onChangeSystem={handleChangeLeftSystem}
          onChangeUrl={setLeftUrl}
          translateMode={translateMode}
          preferEngine={preferEngine}
          compact
        />
        <LiveDocPane
          paneId="compare-right"
          labelBadge="右 B"
          systemSlug={rightSlug}
          url={rightUrl}
          onChangeSystem={handleChangeRightSystem}
          onChangeUrl={setRightUrl}
          translateMode={translateMode}
          preferEngine={preferEngine}
          compact
        />
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-[13px] text-[var(--text-muted)]">
          正在载入官网双栏对比视图...
        </div>
      }
    >
      <CompareWorkbenchContent />
    </Suspense>
  );
}
