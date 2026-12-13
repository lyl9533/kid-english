import { basePath } from "@/lib/site";
import "@fontsource-variable/fredoka/index.css";
import type { Metadata } from "next";
import "./globals.css";

export const viewport = { width: "device-width", initialScale: 1 };

export const metadata: Metadata = {
  title: "七七趣味英语｜守护家园大冒险",
  description: "和守护伙伴一起探索五座岛屿，听单词、说英语，用英语魔法赶跑糊涂怪，守护多彩的家园。",
  icons: {
    icon: basePath + "/favicon.svg",
    shortcut: basePath + "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
