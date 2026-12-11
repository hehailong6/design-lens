"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookMarked,
  Search,
  Plus,
  Trash2,
  X,
  Check,
  Pencil,
} from "lucide-react";
import { useAppData } from "@/components/AppContext";
import type { GlossaryItem } from "@/lib/types";

const CATEGORIES = [
  "全部",
  "基础概念",
  "布局与层级",
  "交互与状态",
  "无障碍",
  "视觉与动效",
  "设计工程",
];

const EMPTY_FORM = {
  id: "",
  termEn: "",
  termZh: "",
  aliases: "",
  category: "基础概念",
  shortDefZh: "",
  detailZh: "",
  exampleZh: "",
  keepEnglish: false,
};

function GlossaryContent() {
  const searchParams = useSearchParams();
  const { glossary, refreshData } = useAppData();
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState("全部");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return glossary.filter((g) => {
      if (category !== "全部" && g.category !== category) return false;
      if (!q) return true;
      return (
        g.termEn.toLowerCase().includes(q) ||
        g.termZh.toLowerCase().includes(q) ||
        g.aliases.toLowerCase().includes(q) ||
        g.shortDefZh.toLowerCase().includes(q) ||
        g.detailZh.toLowerCase().includes(q)
      );
    });
  }, [glossary, search, category]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item: GlossaryItem) => {
    setForm({
      id: item.id,
      termEn: item.termEn,
      termZh: item.termZh,
      aliases: item.aliases,
      category: item.category,
      shortDefZh: item.shortDefZh,
      detailZh: item.detailZh,
      exampleZh: item.exampleZh,
      keepEnglish: item.keepEnglish,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.termEn.trim() || !form.termZh.trim() || !form.shortDefZh.trim()) return;
    setSaving(true);
    try {
      if (form.id) {
        await fetch(`/api/glossary/${form.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      } else {
        await fetch("/api/glossary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      }
      await refreshData();
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除这条术语吗？")) return;
    await fetch(`/api/glossary/${id}`, { method: "DELETE" });
    await refreshData();
  };

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-7 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--accent)]">
            <BookMarked className="h-4 w-4" />
            <span>UI/UX 专业术语双语库</span>
          </div>
          <h1 className="mt-1 text-[24px] font-bold text-[var(--text-primary)]">
            设计圈黑话与母语级词典 ({glossary.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            这里维护的所有术语都会自动在全站正文中识别高亮（虚线下划线），悬浮即可查看母语释义；抓取新文档时 LLM 也会自动遵循本词表译法。
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-[13px] font-medium text-white shadow-sm hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          <span>新增自定义术语</span>
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="mt-6 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                category === cat
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索英文原词或中文解释..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] py-1.5 pr-3 pl-8.5 text-[12.5px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Glossary Cards Grid */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-4 transition-colors hover:border-[var(--border-strong)]"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[15px] font-bold text-[var(--accent)]">
                      {item.termEn}
                    </span>
                    <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                      {item.termZh}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-muted)]">
                      {item.category}
                    </span>
                    {item.keepEnglish && (
                      <span className="rounded bg-violet-500/12 px-1.5 py-0.5 text-[10.5px] text-violet-400">
                        行业常保留英文
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    title="编辑术语"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-400"
                    title="删除术语"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="mt-2.5 text-[13px] font-medium text-[var(--text-primary)]">
                {item.shortDefZh}
              </p>
              {item.detailZh && (
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                  {item.detailZh}
                </p>
              )}
            </div>

            {item.exampleZh && (
              <div className="mt-3 rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-[12px] leading-relaxed text-[var(--text-muted)]">
                <span className="font-medium text-[var(--text-secondary)]">
                  实际案例：
                </span>
                {item.exampleZh}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                {form.id ? "编辑 UI/UX 术语" : "新增 UI/UX 术语"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
                  英文原词 *
                </label>
                <input
                  required
                  value={form.termEn}
                  onChange={(e) => setForm({ ...form, termEn: e.target.value })}
                  placeholder="如 Affordance"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
                  母语中文译名 *
                </label>
                <input
                  required
                  value={form.termZh}
                  onChange={(e) => setForm({ ...form, termZh: e.target.value })}
                  placeholder="如 示能性 / 可操作提示"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
                  分类
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] outline-none"
                >
                  {CATEGORIES.filter((c) => c !== "全部").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
                  触发高亮的别名（逗号分隔）
                </label>
                <input
                  value={form.aliases}
                  onChange={(e) => setForm({ ...form, aliases: e.target.value })}
                  placeholder="如 示能性,可供性"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
                一句话悬浮释义 *
              </label>
              <input
                required
                value={form.shortDefZh}
                onChange={(e) => setForm({ ...form, shortDefZh: e.target.value })}
                placeholder="悬浮卡片里第一时间看到的简洁解释"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
                详细原理说明
              </label>
              <textarea
                rows={3}
                value={form.detailZh}
                onChange={(e) => setForm({ ...form, detailZh: e.target.value })}
                placeholder="展开解释背后的交互心理学或跨系统差异"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
                实际产品案例
              </label>
              <input
                value={form.exampleZh}
                onChange={(e) => setForm({ ...form, exampleZh: e.target.value })}
                placeholder="举一个日常 App 里的真实例子"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-[13px] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <label className="flex items-center gap-2 text-[12.5px] text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={form.keepEnglish}
                onChange={(e) =>
                  setForm({ ...form, keepEnglish: e.target.checked })
                }
              />
              <span>设计圈日常沟通通常保留英文原词（如 Token / FAB / Toast）</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-1.5 text-[12.5px] text-[var(--text-secondary)]"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-[12.5px] font-medium text-white disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{saving ? "保存中..." : "保存术语"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function GlossaryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-[13px] text-[var(--text-muted)]">
          正在加载术语库...
        </div>
      }
    >
      <GlossaryContent />
    </Suspense>
  );
}
