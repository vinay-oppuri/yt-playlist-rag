"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";
import { CornerDots } from "./SiteNav";

const DEMO_MOMENTS = [
  {
    index: 1,
    timestamp: "18:42",
    seek: "18:37",
    progress: 44,
    chapter: "07 · Bottom-up table setup",
    caption: "“Instead of recursing top-down, we fill dp[0..n] iteratively from the base case...”",
  },
  {
    index: 2,
    timestamp: "22:15",
    seek: "22:10",
    progress: 68,
    chapter: "07 · Space optimization",
    caption: "“Notice each state only reads prev and curr, so we drop the 1D array to two variables.”",
  },
];

export const HeroStudioPreview: React.FC = () => {
  const [activeMoment, setActiveMoment] = useState(DEMO_MOMENTS[0]!);

  return (
    <div className="hero-preview">
      <CornerDots />
      <div className="preview-surface">
        {/* Video Player Area */}
        <div className="player-stage">
          <div className="player-topbar">
            <span className="player-chapter">{activeMoment.chapter}</span>
            <span className="player-timecode">{activeMoment.seek} / 32:40</span>
          </div>

          <div className="player-caption-box">
            <span className="player-caption-label">Caption @ {activeMoment.seek} (-5s lead-in)</span>
            <p className="player-caption-text">{activeMoment.caption}</p>
          </div>

          <div className="player-timeline" aria-hidden="true">
            <div className="player-timeline-fill" style={{ width: `${activeMoment.progress}%` }} />
            <div className="player-timeline-thumb" style={{ left: `${activeMoment.progress}%` }} />
          </div>
        </div>

        {/* Grounded Q&A Exchange */}
        <div className="preview-thread">
          <div className="preview-q-row">
            <span className="preview-role">You</span>
            <p className="preview-q-text">
              How does tabulation improve on memoization in this lecture?
            </p>
          </div>

          <div className="preview-a-row">
            <span className="preview-role preview-role-accent">Answer</span>
            <div className="preview-a-body">
              <p>
                Tabulation builds solutions iteratively from the base case{" "}
                <button
                  type="button"
                  onClick={() => setActiveMoment(DEMO_MOMENTS[0]!)}
                  className={`inline-cite ${activeMoment.index === 1 ? "active" : ""}`}
                >
                  <Play size={9} fill="currentColor" />
                  <span>18:42</span>
                </button>{" "}
                so you can compress the table into two rolling variables{" "}
                <button
                  type="button"
                  onClick={() => setActiveMoment(DEMO_MOMENTS[1]!)}
                  className={`inline-cite ${activeMoment.index === 2 ? "active" : ""}`}
                >
                  <Play size={9} fill="currentColor" />
                  <span>22:15</span>
                </button>
                .
              </p>
              <span className="preview-hint">Click a timestamp above to scrub the player</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
