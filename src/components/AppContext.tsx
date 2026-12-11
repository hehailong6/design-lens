"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { GlossaryItem } from "@/lib/types";
import type { DesignSystemCatalogItem } from "@/data/catalog";

export interface PageBookmarkItem {
  id: string;
  url: string;
  title: string;
  systemSlug: string;
  systemName: string;
  category: string;
  createdAt: string;
}

interface AppContextValue {
  systems: DesignSystemCatalogItem[];
  glossary: GlossaryItem[];
  bookmarks: PageBookmarkItem[];
  hasLlmKey: boolean;
  llmModel: string;
  llmProvider: string;
  loading: boolean;
  theme: "dark" | "light";
  toggleTheme: () => void;
  refreshData: () => Promise<void>;
  toggleBookmark: (payload: {
    url: string;
    title: string;
    systemSlug?: string;
    systemName?: string;
    category?: string;
  }) => Promise<boolean>;
  isBookmarked: (url: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [systems, setSystems] = useState<DesignSystemCatalogItem[]>([]);
  const [glossary, setGlossary] = useState<GlossaryItem[]>([]);
  const [bookmarks, setBookmarks] = useState<PageBookmarkItem[]>([]);
  const [hasLlmKey, setHasLlmKey] = useState(false);
  const [llmModel, setLlmModel] = useState("");
  const [llmProvider, setLlmProvider] = useState("");
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("designlens-theme");
    const nextTheme = saved === "light" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("designlens-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setSystems(data.systems || []);
      setGlossary(data.glossary || []);
      setBookmarks(data.bookmarks || []);
      setHasLlmKey(Boolean(data.hasLlmKey));
      setLlmModel(data.llmModel || "");
      setLlmProvider(data.llmProvider || "");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const toggleBookmark = useCallback(
    async (payload: {
      url: string;
      title: string;
      systemSlug?: string;
      systemName?: string;
      category?: string;
    }) => {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      await refreshData();
      return Boolean(data.bookmarked);
    },
    [refreshData]
  );

  const isBookmarked = useCallback(
    (url: string) => bookmarks.some((b) => b.url === url),
    [bookmarks]
  );

  return (
    <AppContext.Provider
      value={{
        systems,
        glossary,
        bookmarks,
        hasLlmKey,
        llmModel,
        llmProvider,
        loading,
        theme,
        toggleTheme,
        refreshData,
        toggleBookmark,
        isBookmarked,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppData must be used inside AppProvider");
  return ctx;
}
