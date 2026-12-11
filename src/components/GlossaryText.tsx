"use client";

import React, { useMemo, useState } from "react";
import type { GlossaryItem } from "@/lib/types";

interface GlossaryTextProps {
  text: string;
  glossary: GlossaryItem[];
  className?: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function GlossaryText({ text, glossary, className = "" }: GlossaryTextProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const { regex, lookup } = useMemo(() => {
    const map = new Map<string, GlossaryItem>();
    const tokens: string[] = [];

    for (const item of glossary) {
      const en = item.termEn.trim();
      if (en.length >= 3) {
        map.set(en.toLowerCase(), item);
        tokens.push(en);
      }
      if (item.aliases) {
        for (const rawAlias of item.aliases.split(",")) {
          const alias = rawAlias.trim();
          if (alias.length >= 2) {
            map.set(alias.toLowerCase(), item);
            tokens.push(alias);
          }
        }
      }
    }

    // Longest match first to prevent partial overlaps
    tokens.sort((a, b) => b.length - a.length);
    if (tokens.length === 0) {
      return { regex: null, lookup: map };
    }
    const pattern = tokens.map(escapeRegExp).join("|");
    return {
      regex: new RegExp(`(${pattern})`, "gi"),
      lookup: map,
    };
  }, [glossary]);

  if (!text || !regex) {
    return <span className={className}>{text}</span>;
  }

  const parts = text.split(regex);
  const seenInParagraph = new Set<string>();

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        const matched = lookup.get(part.toLowerCase());
        if (!matched) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        // Only highlight the first occurrence of each term in a paragraph to keep reading calm
        if (seenInParagraph.has(matched.id)) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        seenInParagraph.add(matched.id);
        const key = `${matched.id}-${idx}`;
        const isOpen = activeKey === key;

        return (
          <span
            key={key}
            className="relative inline-block"
            onMouseEnter={() => setActiveKey(key)}
            onMouseLeave={() => setActiveKey(null)}
          >
            <button
              type="button"
              onClick={() => setActiveKey(isOpen ? null : key)}
              className="glossary-term inline font-inherit text-inherit"
            >
              {part}
            </button>
            {isOpen && (
              <span
                role="tooltip"
                className="absolute bottom-full left-1/2 z-50 mb-2 w-72 -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel)] p-3.5 text-left shadow-2xl"
              >
                <span className="flex items-start justify-between gap-2">
                  <span>
                    <span className="block text-[13px] font-semibold text-[var(--text-primary)]">
                      {matched.termZh}
                    </span>
                    <span className="block font-mono text-[11px] text-[var(--accent)]">
                      {matched.termEn}
                    </span>
                  </span>
                  <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                    {matched.category}
                  </span>
                </span>
                <span className="mt-2 block text-[12px] leading-relaxed text-[var(--text-secondary)]">
                  {matched.shortDefZh}
                </span>
                {matched.exampleZh && (
                  <span className="mt-2 block rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    <span className="font-medium text-[var(--text-secondary)]">案例：</span>
                    {matched.exampleZh}
                  </span>
                )}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
