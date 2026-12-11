import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppContext";
import { WorkbenchShell } from "@/components/WorkbenchShell";

export const metadata: Metadata = {
  title: "DesignLens — 设计系统母语精读与双列对比工作台",
  description:
    "聚合 Apple HIG、Google Material 3、Ant Design 等各大设计系统，提供母语级中文精译、UI/UX 术语悬浮解析、交互式高保真画布预览与双列深度对比视图。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark" suppressHydrationWarning>
      <body>
        <AppProvider>
          <WorkbenchShell>{children}</WorkbenchShell>
        </AppProvider>
      </body>
    </html>
  );
}
