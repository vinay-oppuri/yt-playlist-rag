"use client";

import React, { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { WORKSPACE_VIEWS } from "../data/docsContent";
import { FeatureIcon } from "./FeatureIcon";
import { CornerDots } from "./SiteNav";
import { WorkspaceTourDemo, type TourTabId } from "./stageshow/WorkspaceTourDemos";

export const WorkspaceOverview: React.FC = () => {
  const [activeView, setActiveView] = useState<TourTabId>("studio");
  const [replayCount, setReplayCount] = useState(0);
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
              <button
                type="button"
                className="overview-replay"
                onClick={() => setReplayCount((n) => n + 1)}
              >
                <RotateCcw size={13} strokeWidth={2} />
                <span>Replay scene</span>
              </button>
            </div>

            <div className="overview-stage-slot">
              <WorkspaceTourDemo key={`${activeView}-${replayCount}`} viewId={activeView} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
