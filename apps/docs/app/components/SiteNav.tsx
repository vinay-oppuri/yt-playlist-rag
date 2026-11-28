"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Play, X } from "lucide-react";

export const CornerDots = () => (
  <>
    <span className="corner-dot tl" />
    <span className="corner-dot tr" />
    <span className="corner-dot bl" />
    <span className="corner-dot br" />
  </>
);

interface SiteNavProps {
  activePage: "landing" | "docs";
}

export const SiteNav: React.FC<SiteNavProps> = ({ activePage }) => {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="nav">
      <div className="container">
        <div className="nav-inner">
          <CornerDots />
          <Link href="/" className="nav-logo">
            <span className="brand-mark" aria-hidden="true">
              <Play size={11} fill="currentColor" strokeWidth={2} style={{ transform: "translateX(1px)" }} />
            </span>
            <span>YT-RAG</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <Link href="/#overview">Workspace</Link>
            <Link href="/#features">Capabilities</Link>
            <Link href="/#how-it-works">Workflow</Link>
            <Link href="/#faq">FAQ</Link>
            <Link
              href="/docs"
              className={activePage === "docs" ? "nav-link-active" : undefined}
            >
              Docs
            </Link>
          </nav>

          <div className="nav-actions">
            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary nav-cta"
            >
              <span>Open Studio</span>
              <ArrowUpRight size={14} strokeWidth={2} />
            </a>
            <button
              type="button"
              className="nav-mobile-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="nav-mobile-drawer">
            <Link href="/#overview" onClick={() => setMobileMenuOpen(false)}>Workspace</Link>
            <Link href="/#features" onClick={() => setMobileMenuOpen(false)}>Capabilities</Link>
            <Link href="/#how-it-works" onClick={() => setMobileMenuOpen(false)}>Workflow</Link>
            <Link href="/#faq" onClick={() => setMobileMenuOpen(false)}>FAQ</Link>
            <Link href="/docs" onClick={() => setMobileMenuOpen(false)}>Documentation</Link>
            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
              style={{ justifyContent: "center", marginTop: "0.35rem" }}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span>Open Studio</span>
              <ArrowUpRight size={14} />
            </a>
          </div>
        )}
      </div>
    </header>
  );
};
