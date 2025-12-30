import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shadowverse Tracker",
  description: "Track your Shadowverse match results",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
