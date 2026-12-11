# DesignLens — 主流设计系统官网聚合 · 沉浸式中文阅读与双栏对比台

聚合 **29 套主流设计系统真实官网**（按五大维度分类），不做二手总结和二次创作：直接打开对应设计系统官方文档进行**沉浸式中文阅读（纯母语中文 / 中英双语 / 英文原文一键切换）**，并支持**两套真实官网同屏双栏对比**。

## 核心能力

- **29+ 主流设计系统五大分类聚合**：
  - 操作系统与原生终端：Apple HIG、Google Material 3、Microsoft Fluent 2、HarmonyOS Design、Samsung One UI
  - 全球科技与企业级标杆：Shopify Polaris、IBM Carbon、Atlassian、Adobe Spectrum、GitHub Primer、Salesforce Lightning、GOV.UK、Uber Base、SAP Fiori
  - 现代数字产品与品牌典范：Vercel Geist、Wise、Pinterest Gestalt、Kiwi Orbit、Nordhealth、NewsKit
  - 国内大厂体系（中文原生）：Ant Design 5、Arco Design、TDesign、Semi Design、Element Plus
  - 现代开源与无头组件库：Radix UI、shadcn/ui、Chakra UI、MUI
- **双模官网无损中文阅读**：
  - **原站视图（Proxy）**：本地代理直连官网原页面，保留官方真实排版、图片与交互，自动注入沉浸式翻译层并拦截站内跳转保持连续中文阅读。
  - **全文译读（Reader）**：针对 Apple HIG 等强客户端渲染官网，直连官方 DocC 完整原文接口（零总结、零删减、完整保留官方段落与高清原图及站内目录）并逐段精译，叠加 44 条 UI/UX 术语悬浮卡。
- **开箱即译 + LLM 母语精译双引擎**：
  - 不填 Key 也能立刻中文阅读任意英文官网；在「翻译引擎与扩展」填入 Gemini / DeepSeek / OpenAI / Claude Key 后自动升级为结合 UI/UX 术语表的母语专家级精译，所有译文永久缓存在本地 SQLite（`prisma/dev.db`）。
- **真实官网双栏对比视图**：左右双栏自由切换任意两套官网，顶部支持一键同步跳转两家对应的 Button / Dialog / Sheet / Tabs / Color / Typography 等真实官方页面。

## 启动方式

```bash
cd ~/Documents/design-lens
npm install
npm run db:push
npm run db:seed
npm run dev
```

访问 `http://localhost:3000`。
