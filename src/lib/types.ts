export type TopicLayer = "foundation" | "component" | "pattern";

export interface DiffSummary {
  overview: string;
  keyDifferences: {
    dimension: string;
    insight: string;
  }[];
  pairNotes?: Record<string, string>;
}

export interface EntrySection {
  id: string;
  titleZh: string;
  titleEn: string;
  bodyZh: string;
  bodyEn: string;
  keyPoints?: string[];
}

export interface AnatomyPart {
  index: number;
  labelZh: string;
  labelEn: string;
  descriptionZh: string;
  required?: boolean;
}

export interface SpecItem {
  label: string;
  value: string;
  note?: string;
}

export interface StateSpec {
  state: string;
  labelZh: string;
  behaviorZh: string;
}

export interface GuidelineItem {
  textZh: string;
  textEn?: string;
}

export interface EntryGuidelines {
  dos: GuidelineItem[];
  donts: GuidelineItem[];
  a11yZh: string[];
}

export interface ParsedSystemEntry {
  id: string;
  topicId: string;
  systemId: string;
  nativeName: string;
  nativeNameZh: string;
  status: "published" | "draft";
  officialUrl: string;
  overviewZh: string;
  overviewEn: string;
  sections: EntrySection[];
  anatomy: AnatomyPart[];
  specs: SpecItem[];
  states: StateSpec[];
  guidelines: EntryGuidelines;
  previewType: "builtin" | "sandbox-html" | "image";
  builtinPreviewKey: string | null;
  sandboxHtml: string | null;
  screenshotUrl: string | null;
  chapterGroup: string;
  sortOrder: number;
  isBookmarked: boolean;
  updatedAt: string;
  system?: {
    id: string;
    slug: string;
    name: string;
    nameZh: string;
    vendor: string;
    accentColor: string;
    platform: string;
  };
  topic?: {
    id: string;
    slug: string;
    layer: TopicLayer;
    titleZh: string;
    titleEn: string;
    summaryZh: string;
  };
}

export interface ParsedTopic {
  id: string;
  slug: string;
  layer: TopicLayer;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  diffSummary: DiffSummary;
  iconName: string;
  sortOrder: number;
  isBookmarked: boolean;
  entries: ParsedSystemEntry[];
}

export interface GlossaryItem {
  id: string;
  termEn: string;
  aliases: string;
  termZh: string;
  category: string;
  shortDefZh: string;
  detailZh: string;
  exampleZh: string;
  keepEnglish: boolean;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const LAYER_META: Record<
  TopicLayer,
  { labelZh: string; labelEn: string; descZh: string }
> = {
  foundation: {
    labelZh: "基础规范",
    labelEn: "Foundations",
    descZh: "色彩、字体、间距、圆角与空间层级等视觉语言基石",
  },
  component: {
    labelZh: "核心组件",
    labelEn: "Components",
    descZh: "高频交互控件的结构解剖、状态反馈与无障碍规范",
  },
  pattern: {
    labelZh: "交互模式",
    labelEn: "Patterns",
    descZh: "跨页面与流程级的导航架构、反馈策略与异常处理",
  },
};

export interface LlmConfig {
  provider: "openai" | "gemini" | "anthropic" | "openai-compatible";
  apiKey: string;
  baseUrl: string;
  model: string;
}

export const DEFAULT_LLM_CONFIG: LlmConfig = {
  provider: "openai-compatible",
  apiKey: "",
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
};
