"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Minus, Plus } from "lucide-react";
import { CapabilitiesBento } from "./components/stageshow/CapabilitiesBento";
import { HeroStudioDemo } from "./components/stageshow/HeroStudioDemo";
import { SiteFooter } from "./components/SiteFooter";
import { CornerDots, SiteNav } from "./components/SiteNav";
import { WorkspaceOverview } from "./components/WorkspaceOverview";
import { HOW_IT_WORKS_STEPS, LANDING_FAQS } from "./data/docsContent";

export default function Home() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <div className="page-shell">
      <SiteNav activePage="landing" />

      {/* ── 1. Hero ───────────────────────────────────────────────── */}
      <section className="hero-section" id="home">
        <div className="container">
          <div className="hero-inner">
            <CornerDots />

            <div className="hero-copy">
              <span className="hero-eyebrow">Playlist-scoped RAG · English &amp; Hinglish</span>
              <h1 className="hero-h1">
                Ask any YouTube playlist.{" "}
                <span className="hero-highlight">
                  <span className="hatch" />
                  <span className="hero-highlight-text">Jump straight</span>
                  <CornerDots />
                </span>{" "}
                to the answer.
              </h1>

              <p className="hero-sub">
                Paste a lecture or full course playlist, ask questions in your own words, and click inline timestamps to seek straight to the explanation.
              </p>

              <div className="hero-ctas">
                <a
                  href={appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <span>Open Studio</span>
                  <ArrowUpRight size={15} strokeWidth={2} />
                </a>
                <Link href="/docs" className="btn-outline">
                  <span>Documentation</span>
                  <ArrowRight size={14} strokeWidth={2} />
                </Link>
              </div>

              <p className="hero-footnote">
                Transcript-grounded citations · -5s player lead-in · Refuses unsupported queries
              </p>
            </div>

            <div className="hero-stage-slot">
              <HeroStudioDemo />
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Workspace Tour ─────────────────────────────────────── */}
      <WorkspaceOverview />

      {/* ── 3. Capabilities Bento ─────────────────────────────────── */}
      <section className="bento-section" id="features">
        <div className="container">
          <div className="bento-inner">
            <CornerDots />
            <div className="bento-header">
              <div>
                <span className="section-label-mono">Capabilities</span>
                <h2 className="section-heading">Designed for focused revision</h2>
              </div>
              <p className="bento-lead">
                Every answer is verified against lecture captions so you spend less time scrubbing and never guess whether a claim came from the video.
              </p>
            </div>

            <CapabilitiesBento />
          </div>
        </div>
      </section>

      {/* ── 4. How It Works (4-Column Architectural Strip) ────────── */}
      <section className="steps-section" id="how-it-works">
        <div className="container">
          <div className="steps-inner">
            <CornerDots />
            <div className="steps-header">
              <span className="section-label-mono">Workflow</span>
              <h2 className="section-heading">Four steps from URL to timestamp</h2>
            </div>

            <div className="steps-strip">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <div key={step.n} className="step-cell">
                  <span className="step-num-mono">{step.n}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. FAQ (2-Column Editorial Split) ─────────────────────── */}
      <section className="faq-section" id="faq">
        <div className="container">
          <div className="faq-inner">
            <CornerDots />

            <div className="faq-left">
              <span className="section-label-mono">FAQ</span>
              <h2 className="section-heading">Questions &amp; answers</h2>
              <p className="cap-lead">
                Need API details or self-hosting configuration? Check the developer documentation.
              </p>
              <Link href="/docs" className="btn-ghost" style={{ paddingLeft: 0 }}>
                <span>Read API reference</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="faq-list">
              {LANDING_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question} className="faq-row">
                    <button
                      type="button"
                      className="faq-trigger"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                    >
                      <span>{item.question}</span>
                      <span className="faq-icon" aria-hidden="true">
                        {isOpen ? <Minus size={16} strokeWidth={1.8} /> : <Plus size={16} strokeWidth={1.8} />}
                      </span>
                    </button>
                    {isOpen && <div className="faq-answer">{item.answer}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. Final CTA ──────────────────────────────────────────── */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-inner">
            <CornerDots />
            <div>
              <h2 className="cta-title">Ready to study without scrubbing?</h2>
              <p className="cta-sub">
                Open YT-RAG Studio, paste a YouTube playlist URL, and ask your first question.
              </p>
            </div>
            <div className="cta-actions">
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <span>Open Studio</span>
                <ArrowUpRight size={15} strokeWidth={2} />
              </a>
              <Link href="/docs" className="btn-outline">
                <span>View Docs</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
