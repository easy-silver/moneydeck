import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "머니덱 | 경제를 읽는 힘",
  description: "경제 기사를 읽고 자신만의 관점을 만드는 RPG형 학습 서비스",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-slate-950 text-white min-h-screen">{children}</body>
    </html>
  );
}
