import type { Metadata } from "next";
import { ThemeSync } from "@/modules/workspace/ui/components/theme-toggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "YT-RAG Studio | Timestamp-Grounded YouTube Learning",
  description:
    "Ask questions across long YouTube videos and entire playlists with verified transcript citations and instant timestamp playback.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
