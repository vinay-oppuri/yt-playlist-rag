"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";

export const SiteFooter: React.FC = () => {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://127.0.0.1:8000";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    let cancelled = false;
    fetch(`${apiBaseUrl}/api/health`)
      .then((res) => {
        if (!cancelled) setApiStatus(res.ok ? "online" : "offline");
      })
      .catch(() => {
        if (!cancelled) setApiStatus("offline");
      });
    return () => {
      cancelled = true;
    };
  }, [apiBaseUrl]);

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div className="footer-brand">
            <Link href="/" className="footer-logo">
              <span className="brand-mark brand-mark-sm" aria-hidden="true">
                <Play size={10} fill="currentColor" strokeWidth={2} />
              </span>
              <span className="grad-text">YT-RAG</span>
            </Link>
            <p className="footer-tagline">Timestamp-grounded Q&amp;A for YouTube playlists.</p>
          </div>

          <div className="footer-links">
            <Link href="/#overview">Workspace</Link>
            <Link href="/#features">Capabilities</Link>
            <Link href="/#how-it-works">How it works</Link>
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
