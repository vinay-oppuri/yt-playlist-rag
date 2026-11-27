"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Play, Search } from "lucide-react";
import { WORKSPACE_VIEWS } from "../data/docsContent";
import { FeatureIcon } from "./FeatureIcon";
import { CornerDots } from "./SiteNav";

export const WorkspaceOverview: React.FC = () => {
  const [activeView, setActiveView] = useState<(typeof WORKSPACE_VIEWS)[number]["id"]>("studio");
  const selected = WORKSPACE_VIEWS.find((v) => v.id === activeView) || WORKSPACE_VIEWS[0]!;

  return (
    <section className="overview-section" id="overview">
      <div className="container">
        <div className="overview-inner">
          <CornerDots />

          <div className="overview-top">
            <div>
              <span className="section-label-mono">Workspace</span>
              <h2 className="section-heading">Built around how you actually watch lectures</h2>
            </div>

            <div className="overview-tabs" role="tablist" aria-label="Workspace Views">
              {WORKSPACE_VIEWS.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  role="tab"
                  aria-selected={activeView === view.id}
                  onClick={() => setActiveView(view.id)}
                  className={activeView === view.id ? "overview-tab active" : "overview-tab"}
                >
                  <FeatureIcon name={view.icon} size={14} strokeWidth={1.9} />
                  <span>{view.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="overview-grid">
            <div className="overview-copy">
              <h3 className="overview-title">{selected.title}</h3>
              <p className="overview-summary">{selected.summary}</p>
              <ul className="overview-list">
                {selected.highlights.map((item) => (
                  <li key={item}>
                    <Check size={15} className="overview-check" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mock-window">
              <div className="mock-window-bar">
                <span className="mock-window-title">{selected.mockHeader}</span>
                <span className="mock-window-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>

              {activeView === "dashboard" && (
                <div className="mock-content">
                  <div className="mock-table-row mock-table-head">
                    <span>Playlist / Video</span>
                    <span>Status</span>
                  </div>
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">FastAPI Complete Course (18 videos)</div>
                      <div className="mock-progress-track">
                        <div className="mock-progress-fill" style={{ width: "68%" }} />
                      </div>
                    </div>
                    <span className="mock-status-mono">12 / 18 ready</span>
                  </div>
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">Striver A2Z DSA · Binary Search</div>
                      <div className="mock-row-meta">42:18 · Indexed</div>
                    </div>
                    <span className="mock-action-link">
                      Open <ArrowUpRight size={12} />
                    </span>
                  </div>
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">Lecture 04 · Request Validation</div>
                      <div className="mock-row-meta">28:05 · Indexed</div>
                    </div>
                    <span className="mock-action-link">
                      Open <ArrowUpRight size={12} />
                    </span>
                  </div>
                </div>
              )}

              {activeView === "studio" && (
                <div className="mock-content">
                  <div className="mock-studio-split">
                    <div className="mock-player-pane">
                      <span className="mock-time-chip">
                        <Play size={9} fill="currentColor" />
                        <span>14:27</span>
                      </span>
                      <div className="mock-player-meta">
                        <strong>Lecture 07</strong>
                        <span>Scope: Entire Playlist</span>
                      </div>
                    </div>
                    <div className="mock-chat-pane">
                      <div className="mock-q">Where is space optimization covered?</div>
                      <div className="mock-a">
                        At 14:32, the 1D DP array is reduced to two variables{" "}
                        <span className="mock-cite-link">▶ 14:32</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeView === "explorer" && (
                <div className="mock-content">
                  <div className="mock-search-input">
                    <Search size={14} />
                    <span>binary search on answers</span>
                    <span className="mock-kbd">Enter ↵</span>
                  </div>
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">Lecture 12 · 09:14</div>
                      <div className="mock-row-meta">“Whenever the search space is monotonic we can discard half...”</div>
                    </div>
                    <span className="mock-action-link">Jump</span>
                  </div>
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">Lecture 14 · 21:03</div>
                      <div className="mock-row-meta">“Write a feasibility predicate O(N) on mid and shrink...”</div>
                    </div>
                    <span className="mock-action-link">Jump</span>
                  </div>
                </div>
              )}

              {activeView === "threads" && (
                <div className="mock-content">
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">Dynamic Programming · Exam Revision</div>
                      <div className="mock-row-meta">Striver A2Z Playlist · 8 citations</div>
                    </div>
                    <span className="mock-status-mono">2h ago</span>
                  </div>
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">FastAPI Depends() Lifecycle</div>
                      <div className="mock-row-meta">Lecture 07 · 4 citations</div>
                    </div>
                    <span className="mock-status-mono">Yesterday</span>
                  </div>
                  <div className="mock-table-row">
                    <div>
                      <div className="mock-row-title">Binary Search Upper/Lower Bound</div>
                      <div className="mock-row-meta">Lecture 02 · 3 citations</div>
                    </div>
                    <span className="mock-status-mono">3d ago</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
