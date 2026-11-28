"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";

export const SiteFooter: React.FC = () => {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health-status")
      .then((res) => (res.ok ? res.json() : { status: "offline" }))
      .then((data: { status?: string }) => {
        if (!cancelled) setApiStatus(data.status === "online" ? "online" : "offline");
      })
      .catch(() => {
        if (!cancelled) setApiStatus("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div className="footer-brand">
            <Link href="/" className="footer-logo">
              <span className="brand-mark brand-mark-sm" aria-hidden="true">
                <Play size={10} fill="currentColor" strokeWidth={2} style={{ transform: "translateX(1px)" }} />
              </span>
              <span>YT-RAG</span>
            </Link>
            <p className="footer-tagline">Timestamp-grounded Q&amp;A for YouTube playlists.</p>
          </div>

          <div className="footer-links">
            <Link href="/#overview">Workspace</Link>
            <Link href="/#features">Capabilities</Link>
            <Link href="/#how-it-works">Workflow</Link>
            <Link href="/#faq">FAQ</Link>
            <Link href="/docs">Docs</Link>
            <a href={appUrl} target="_blank" rel="noopener noreferrer" className="footer-studio-link">
              <span>Studio</span>
              <ArrowUpRight size={13} />
            </a>
          </div>

          <div className="footer-meta">
            <span className={`status-dot ${apiStatus}`}>
              {apiStatus === "online"
                ? "API online"
                : apiStatus === "checking"
                  ? "Checking API"
                  : "API offline"}
            </span>
            <span className="footer-copy">© 2026 YT-RAG</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
