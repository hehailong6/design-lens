"use client";

import React, { useEffect, useState } from "react";
import {
  Settings,
  KeyRound,
  Check,
  Plus,
  Trash2,
  Globe,
  Zap,
} from "lucide-react";
import { useAppData } from "@/components/AppContext";
import { SYSTEM_CATEGORIES, type SystemCategoryId } from "@/data/catalog";
import type { LlmConfig } from "@/lib/types";

const PROVIDER_PRESETS: {
  label: string;
  provider: LlmConfig["provider"];
  baseUrl: string;
  model: string;
}[] = [
  {
    label: "Google Gemini",
    provider: "gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.5-flash",
  },
  {
    label: "DeepSeek（性价比极高）",
    provider: "openai-compatible",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  },
  {
    label: "OpenAI",
    provider: "openai",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  {
    label: "Anthropic Claude",
    provider: "anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    model: "claude-3-5-sonnet-latest",
  },
  {
    label: "本地 Ollama",
    provider: "openai-compatible",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "qwen2.5:14b",
  },
];

export default function SettingsPage() {
  const { systems, refreshData } = useAppData();

  const [llm, setLlm] = useState<LlmConfig>({
    provider: "gemini",
    apiKey: "",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.5-flash",
  });
  const [savingLlm, setSavingLlm] = useState(false);
  const [llmSaved, setLlmSaved] = useState(false);

  const [newSys, setNewSys] = useState({
    name: "",
    nameZh: "",
    vendor: "",
    category: "product" as SystemCategoryId,
    platform: "Web",
    language: "en" as "en" | "zh",
    websiteUrl: "",
    tagline: "",
    accentColor: "#6366F1",
  });
  const [creatingSys, setCreatingSys] = useState(false);
  const [sysNotice, setSysNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setLlm({
            provider: data.provider || "gemini",
            apiKey: data.apiKey || "",
            baseUrl: data.baseUrl || "",
            model: data.model || "",
          });
        }
      });
  }, []);

  const saveLlm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLlm(true);
    setLlmSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(llm),
      });
      if (res.ok) {
        await refreshData();
        setLlmSaved(true);
        setTimeout(() => setLlmSaved(false), 2500);
      }
    } finally {
      setSavingLlm(false);
    }
  };

  const addSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingSys(true);
    setSysNotice(null);
    try {
      const res = await fetch("/api/systems", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSys),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "添加失败");
      await refreshData();
      setNewSys({
        name: "",
        nameZh: "",
        vendor: "",
        category: "product",
        platform: "Web",
        language: "en",
        websiteUrl: "",
        tagline: "",
        accentColor: "#6366F1",
      });
      setSysNotice(`已收录「${data.name}」，现在可在首页分类目录、阅读器和双栏对比中直接打开！`);
    } catch (err) {
      setSysNotice(err instanceof Error ? err.message : "添加失败");
    } finally {
      setCreatingSys(false);
    }
  };

  const deleteCustomSystem = async (slug: string) => {
    await fetch(`/api/systems?slug=${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    await refreshData();
  };

  const customSystems = systems.filter((s) => s.isCustom);

  return (
    <div className="mx-auto max-w-[980px] px-5 py-7 lg:px-8 space-y-7">
      <div>
        <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--accent)]">
          <Settings className="h-4 w-4" />
          <span>翻译引擎与目录扩展</span>
        </div>
        <h1 className="mt-1 text-[24px] font-bold text-[var(--text-primary)]">
          双引擎母语翻译配置 & 收录新官网
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          不填 API Key 时自动启用「免费即时翻译」开箱即读；填入大模型 Key 后自动启用**首屏优先 + 4 路并发 + SSE 流式逐行母语精译**（零磁盘缓存堆积，只在当前页面内存即时复用）。
        </p>
      </div>

      {/* Section 1: LLM Native Translation Engine */}
      <form
        onSubmit={saveLlm}
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[16px] font-semibold">LLM 母语级精译引擎</h2>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            密钥仅存于本地 prisma/dev.db
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PROVIDER_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() =>
                setLlm((prev) => ({
                  ...prev,
                  provider: p.provider,
                  baseUrl: p.baseUrl,
                  model: p.model,
                }))
              }
              className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                llm.provider === p.provider && llm.baseUrl === p.baseUrl
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
              协议类型
            </label>
            <select
              value={llm.provider}
              onChange={(e) =>
                setLlm({
                  ...llm,
                  provider: e.target.value as LlmConfig["provider"],
                })
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] outline-none"
            >
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI 官方</option>
              <option value="anthropic">Anthropic Claude</option>
              <option value="openai-compatible">
                OpenAI 兼容（DeepSeek / OpenRouter / Ollama）
              </option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
              模型 ID
            </label>
            <input
              value={llm.model}
              onChange={(e) => setLlm({ ...llm, model: e.target.value })}
              placeholder="如 gemini-2.5-flash / deepseek-chat / gpt-4o-mini"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[13px] outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
            Base URL
          </label>
          <input
            value={llm.baseUrl}
            onChange={(e) => setLlm({ ...llm, baseUrl: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[12.5px] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] text-[var(--text-secondary)]">
            API Key（留空则使用免费即时翻译兜底）
          </label>
          <input
            type="password"
            value={llm.apiKey}
            onChange={(e) => setLlm({ ...llm, apiKey: e.target.value })}
            placeholder="填入 API Key 立即开启结合 44 条 UI/UX 术语表的母语精译"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[13px] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
            <Zap className="h-4 w-4 text-emerald-400" />
            <span>
              流式加速已开启：动态术语裁剪 + 750 字微批 + 4 路并发 + 无磁盘缓存堆积
            </span>
          </div>

          <div className="flex items-center gap-3">
            {llmSaved && (
              <span className="text-[12.5px] font-medium text-emerald-400">
                ✓ 配置已生效
              </span>
            )}
            <button
              type="submit"
              disabled={savingLlm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>{savingLlm ? "保存中..." : "保存配置"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Section 2: Add Custom Design System Website */}
      <div
        id="add-system"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[16px] font-semibold">
            收录更多设计系统官网（当前已聚合 {systems.length} 套）
          </h2>
        </div>

        <form onSubmit={addSystem} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              value={newSys.name}
              onChange={(e) => setNewSys({ ...newSys, name: e.target.value })}
              placeholder="英文名称（如 Stripe Docs）*"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] outline-none focus:border-[var(--accent)]"
            />
            <input
              required
              value={newSys.nameZh}
              onChange={(e) => setNewSys({ ...newSys, nameZh: e.target.value })}
              placeholder="中文名称 *"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] outline-none focus:border-[var(--accent)]"
            />
            <select
              value={newSys.category}
              onChange={(e) =>
                setNewSys({
                  ...newSys,
                  category: e.target.value as SystemCategoryId,
                })
              }
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] outline-none"
            >
              {SYSTEM_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  分类：{c.labelZh}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              type="url"
              value={newSys.websiteUrl}
              onChange={(e) =>
                setNewSys({ ...newSys, websiteUrl: e.target.value })
              }
              placeholder="官方文档网址 https://... *"
              className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-[12.5px] outline-none focus:border-[var(--accent)]"
            />
            <select
              value={newSys.language}
              onChange={(e) =>
                setNewSys({
                  ...newSys,
                  language: e.target.value as "en" | "zh",
                })
              }
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[13px] outline-none"
            >
              <option value="en">英文官网（自动译中文）</option>
              <option value="zh">原生中文官网</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
            <input
              value={newSys.tagline}
              onChange={(e) =>
                setNewSys({ ...newSys, tagline: e.target.value })
              }
              placeholder="一句话简介（如：专注于复杂表单与金融交易的设计体系）"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[12.5px] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={creatingSys}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-[13px] font-medium text-white hover:brightness-110 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>收录到目录</span>
            </button>
          </div>

          {sysNotice && (
            <p className="text-[12.5px] text-emerald-400">{sysNotice}</p>
          )}
        </form>

        {customSystems.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
            <div className="text-[12px] font-medium text-[var(--text-muted)]">
              你手动收录的官网 ({customSystems.length})
            </div>
            {customSystems.map((cs) => (
              <div
                key={cs.slug}
                className="flex items-center justify-between rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-[12.5px]"
              >
                <div>
                  <span className="font-semibold">{cs.name}</span>
                  <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">
                    {cs.websiteUrl}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCustomSystem(cs.slug)}
                  className="rounded p-1 text-[var(--text-muted)] hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
