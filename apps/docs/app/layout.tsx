import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YT-RAG Docs — Grounded YouTube Playlist RAG Workspace & API",
  description:
    "Documentation, architecture, workspace overview, and API reference for YT-RAG — timestamp-grounded Q&A over YouTube playlists with Better Auth, Neon Postgres, FastAPI, and Qdrant.",
  openGraph: {
    title: "YT-RAG Docs — Grounded YouTube Playlist RAG",
    description:
      "Ingest YouTube playlists, ask English or Hinglish questions, and jump straight to verified timestamps.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
