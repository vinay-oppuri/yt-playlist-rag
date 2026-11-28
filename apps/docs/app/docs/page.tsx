"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Code2,
  Compass,
  Copy,
  Layers,
  Server,
  SlidersHorizontal,
  Terminal,
} from "lucide-react";
import { ArchitectureFlowDemo } from "../components/stageshow/ArchitectureFlowDemo";
import { SiteFooter } from "../components/SiteFooter";
import { CornerDots, SiteNav } from "../components/SiteNav";
import {
  API_ENDPOINTS,
  ARCHITECTURE_LAYERS,
  CODE_SNIPPETS,
  CONFIG_ENV_FILES,
  HOW_IT_WORKS_STEPS,
} from "../data/docsContent";

const DOC_SECTIONS = [
  { id: "quickstart", label: "Quickstart", icon: Terminal },
  { id: "usage", label: "How to Use", icon: Compass },
  { id: "architecture", label: "Architecture & Auth", icon: Layers },
  { id: "examples", label: "API Examples", icon: Code2 },
  { id: "endpoints", label: "Endpoint Reference", icon: Server },
  { id: "config", label: "Environment Config", icon: SlidersHorizontal },
] as const;

export default function DocsPage() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://127.0.0.1:8000";
  const [activeCode, setActiveCode] = useState<keyof typeof CODE_SNIPPETS>("ingest");
  const [activeEnv, setActiveEnv] = useState<keyof typeof CONFIG_ENV_FILES>("api");
  const [activeSection, setActiveSection] = useState<string>("quickstart");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const elements = DOC_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0.05 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const selectedEnv = CONFIG_ENV_FILES[activeEnv];

  return (
    <div className="page-shell">
      <SiteNav activePage="docs" />

      <div className="container">
        {/* Mobile section jump bar */}
        <nav className="docs-mobile-toc" aria-label="Documentation Sections">
          {DOC_SECTIONS.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className={activeSection === sec.id ? "docs-mobile-pill active" : "docs-mobile-pill"}
            >
              {sec.label}
            </a>
          ))}
        </nav>

        <div className="docs-shell">
          <CornerDots />

          {/* Sticky Sidebar TOC */}
          <aside className="docs-sidebar" aria-label="Documentation Sections">
            <div className="docs-sidebar-title">Documentation</div>
            <nav className="docs-toc">
              {DOC_SECTIONS.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeSection === sec.id;
                return (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className={isActive ? "docs-toc-link active" : "docs-toc-link"}
                  >
                    <Icon size={14} strokeWidth={1.9} />
                    <span>{sec.label}</span>
                  </a>
                );
              })}
            </nav>
          </aside>

          {/* Main Docs Content */}
          <main className="docs-main">
            <section id="quickstart" className="docs-block">
              <span className="section-label-mono">Developer Guide</span>
              <h1 className="docs-h1">YT-RAG Documentation</h1>
              <p className="docs-lead">
                Technical reference for running, authenticating, and integrating YT-RAG across Next.js, Better Auth, Neon Postgres, FastAPI, and Qdrant.
              </p>

              <div className="code-block">
                <div className="code-header">
                  <span className="code-label">Local Setup Commands</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        "quickstart",
                        "npm install\nnpm run db:migrate --workspace=@repo/db\nnpm run dev:web\ncd apps/api && uv sync && uv run uvicorn main:app --reload",
                      )
                    }
                    className={`code-copy-btn ${copiedId === "quickstart" ? "copied" : ""}`}
                  >
                    {copiedId === "quickstart" ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedId === "quickstart" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="code-body">{`# 1. Install JS workspace dependencies & push Neon schema
npm install
npm run db:migrate --workspace=@repo/db

# 2. Start Next.js Study Studio (port 3000)
npm run dev:web

# 3. Start FastAPI RAG backend (port 8000)
cd apps/api
uv sync
uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000`}</pre>
              </div>
            </section>

            <section id="usage" className="docs-block">
              <h2 className="docs-h2">How to Use the Workspace</h2>
              <div className="docs-steps-list">
                {HOW_IT_WORKS_STEPS.map((step) => (
                  <div key={step.n} className="docs-step-row">
                    <span className="step-num-mono">{step.n}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="architecture" className="docs-block">
              <h2 className="docs-h2">System Architecture &amp; Auth</h2>
              <p className="docs-p">
                Relational user state and chat history live in Neon Postgres via Drizzle ORM (<code>packages/db</code>), while Qdrant stores canonical, deduplicated transcript vectors and BM25 text indexes.
              </p>

              <div className="docs-arch-diagram">
                <ArchitectureFlowDemo />
              </div>

              <div className="docs-arch-grid">
                {ARCHITECTURE_LAYERS.map((layer) => (
                  <div key={layer.title} className="arch-card">
                    <span className="arch-tag">{layer.tag}</span>
                    <h3>{layer.title}</h3>
                    <p>{layer.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="examples" className="docs-block">
              <h2 className="docs-h2">API Request Examples</h2>
              <p className="docs-p">
                Every user endpoint requires a Better Auth JWT in the <code>Authorization: Bearer</code> header.
              </p>
              <div className="docs-tab-row">
                {(["ingest", "search", "chat"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveCode(tab)}
                    className={activeCode === tab ? "overview-tab active" : "overview-tab"}
                  >
                    /api/{tab}
                  </button>
                ))}
              </div>
              <div className="code-block">
                <div className="code-header">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span className="code-method post">POST</span>
                    <span className="code-label">/api/{activeCode}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(activeCode, CODE_SNIPPETS[activeCode])}
                    className={`code-copy-btn ${copiedId === activeCode ? "copied" : ""}`}
                  >
                    {copiedId === activeCode ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedId === activeCode ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="code-body">{CODE_SNIPPETS[activeCode]}</pre>
              </div>
            </section>

            <section id="endpoints" className="docs-block">
              <h2 className="docs-h2">Endpoint Reference</h2>
              <p className="docs-p">
                Base URL: <code>{apiBaseUrl}</code> · Interactive OpenAPI UI available at <code>{apiBaseUrl}/docs</code>.
              </p>
              <div className="api-grid">
                {API_ENDPOINTS.map((ep) => (
                  <div key={ep.path} className="api-card">
                    <div className="api-card-header" style={{ justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                        <span className={`method-badge ${ep.method.toLowerCase()}`}>{ep.method}</span>
                        <span className="api-path">{ep.path}</span>
                      </div>
                      <span className="api-auth-label">{ep.auth}</span>
                    </div>
                    <div className="api-card-body">
                      <p>{ep.desc}</p>
                      {ep.params.length > 0 && (
                        <div className="api-params">
                          {ep.params.map((p) => (
                            <div key={p.name} className="api-param">
                              <span className="param-name">{p.name}</span>
                              <span className="param-type">{p.type}</span>
                              <span className="param-desc">— {p.desc}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="config" className="docs-block" style={{ borderBottom: "none", paddingBottom: 0 }}>
              <h2 className="docs-h2">Environment Configuration</h2>
              <p className="docs-p">
                Templates live in root <code>.env.example</code> and each app/package folder. Select a file below:
              </p>
              <div className="docs-tab-row">
                {(["api", "web", "db"] as const).map((envKey) => (
                  <button
                    key={envKey}
                    type="button"
                    onClick={() => setActiveEnv(envKey)}
                    className={activeEnv === envKey ? "overview-tab active" : "overview-tab"}
                  >
                    {CONFIG_ENV_FILES[envKey].filename}
                  </button>
                ))}
              </div>
              <div className="code-block">
                <div className="code-header">
                  <span className="code-label">{selectedEnv.filename}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(`env-${activeEnv}`, selectedEnv.content)}
                    className={`code-copy-btn ${copiedId === `env-${activeEnv}` ? "copied" : ""}`}
                  >
                    {copiedId === `env-${activeEnv}` ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedId === `env-${activeEnv}` ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="code-body">{selectedEnv.content}</pre>
              </div>
            </section>
          </main>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
