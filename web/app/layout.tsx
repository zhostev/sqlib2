import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "SQLib Console",
  description: "AI-driven quant trading & capital-pool management on qlib",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="sq-root">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
