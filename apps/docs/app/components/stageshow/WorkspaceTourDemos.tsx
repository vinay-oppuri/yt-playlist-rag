"use client";

import React from "react";
import { Play } from "lucide-react";
import {
  Badge,
  Bar,
  Button,
  Count,
  Field,
  Meter,
  Roll,
  Row,
  Segmented,
  Stage,
  Text,
  Window,
  type Act,
} from "../../kit";
import "./yt-rag-look.css";
import "./WorkspaceTourDemos.css";

export type TourTabId = "studio" | "dashboard" | "explorer" | "threads";

interface TourState {
  step: boolean;
}

const initial: TourState = { step: false };
const poster: TourState = { step: true };

async function tourScript(a: Act<TourState>) {
  await a.wait(420);
  a.mark("settle");
  await a.set({ step: true });
  await a.wait(1200);
}

export const WorkspaceTourDemo: React.FC<{ viewId: TourTabId }> = ({ viewId }) => {
  return (
    <div className="ytr-stage ytr-tour-demo">
      <Stage<TourState>
        key={viewId}
        width={560}
        height={320}
        compact={{ below: 520, width: 358, height: 320 }}
        initial={initial}
        poster={poster}
        script={tourScript}
        play="once"
      >
        {(s) => {
          if (viewId === "studio") {
            return (
              <Window
                title="Study Studio"
                className="ytr-wt-win"
              >
                <div className="ytr-wt-studio">
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div className="ytr-wt-player">
                      <div className="ytr-wt-player-head">
                        <Text className="ytr-wt-player-title">Lecture 07 · DP</Text>
                        <Text className="ytr-wt-player-scope">
                          {s.step ? "Scope: Playlist" : "Scope: Video"}
                        </Text>
                      </div>
                      <div>
                        <div className="ytr-wt-bar">
                          <div
                            className="ytr-wt-bar-fill"
                            style={{ width: s.step ? "62%" : "36%" }}
                          />
                        </div>
                        <div className="ytr-wt-time">
                          <Roll>{s.step ? "14:27" : "08:12"}</Roll>
                          <span>23:18</span>
                        </div>
                      </div>
                    </div>
                    <Bar w="86%" h={7} tone={2} />
                    <Bar w="60%" h={6} tone={1} />
                  </div>

                  <div className="ytr-wt-chat">
                    <Segmented
                      className="ytr-wt-scope"
                      items={["Video", "Playlist"]}
                      value={s.step ? 1 : 0}
                    />
                    <div className="ytr-wt-q">
                      <Text wrap>Where is space optimization covered?</Text>
                    </div>
                    <Text wrap className="ytr-wt-a">
                      The 1D array reduces to two rolling variables once each row only depends on the previous state.
                    </Text>
                    <span className="ytr-wt-cite" data-active={s.step || undefined}>
                      <Play size={10} fill="currentColor" style={{ transform: "translateX(1px)" }} />
                      <span>14:32</span>
                    </span>
                  </div>
                </div>
              </Window>
            );
          }

          if (viewId === "dashboard") {
            const readyCount = s.step ? 15 : 12;
            return (
              <Window title="Playlist Library" className="ytr-wt-win">
                <div className="ytr-wt-stack" data-crop>
                  <div className="ytr-wt-card">
                    <div className="ytr-wt-card-main">
                      <Text className="ytr-wt-card-title">FastAPI Complete Course</Text>
                      <Meter
                        value={s.step ? 15 / 18 : 12 / 18}
                        className="ytr-wt-meter"
                      />
                    </div>
                    <span className="ytr-wt-mono">
                      <Count value={readyCount} /> / 18 ready
                    </span>
                  </div>

                  <Row
                    className="ytr-wt-row"
                    title={<Text>Striver A2Z · Binary Search</Text>}
                    subtitle={<Text>42:18 · Transcript &amp; profile ready</Text>}
                  >
                    <Badge tone="success">Indexed</Badge>
                  </Row>

                  <Row
                    className="ytr-wt-row"
                    title={<Text>Lecture 04 · Request Validation</Text>}
                    subtitle={<Text>28:05 · Pydantic v2 schemas</Text>}
                  >
                    <Button size="small" variant="secondary">
                      Open
                    </Button>
                  </Row>

                  <Row
                    className="ytr-wt-row"
                    title={<Bar w={164} h={8} tone={3} />}
                    subtitle={<Bar w={110} h={6} tone={2} />}
                  >
                    <Bar w={52} h={20} r={999} tone={1} />
                  </Row>
                </div>
              </Window>
            );
          }

          if (viewId === "explorer") {
            return (
              <Window title="Topic Search" className="ytr-wt-win">
                <div className="ytr-wt-stack" data-crop>
                  <Field
                    className="ytr-wt-search"
                    value="binary search on answers"
                    focused={s.step}
                  />

                  <Row
                    className="ytr-wt-row"
                    selected={s.step}
                    title={<Text>Lecture 12 · 09:14</Text>}
                    subtitle={<Text>“Whenever the search space is monotonic we discard half…”</Text>}
                  >
                    <span className="ytr-wt-score">0.84</span>
                    <Button size="small" variant="primary">
                      Jump
                    </Button>
                  </Row>

                  <Row
                    className="ytr-wt-row"
                    title={<Text>Lecture 14 · 21:03</Text>}
                    subtitle={<Text>“Write a feasibility predicate on mid and shrink…”</Text>}
                  >
                    <span className="ytr-wt-score">0.79</span>
                  </Row>

                  <Row
                    className="ytr-wt-row"
                    title={<Bar w={142} h={8} tone={3} />}
                    subtitle={<Bar w={220} h={6} tone={2} />}
                  >
                    <Bar w={36} h={10} tone={1} />
                  </Row>
                </div>
              </Window>
            );
          }

          return (
            <Window title="Saved Threads" className="ytr-wt-win">
              <div className="ytr-wt-stack" data-crop>
                <div className={`ytr-wt-card ${s.step ? "ytr-wt-thread-active" : ""}`}>
                  <div className="ytr-wt-card-main">
                    <Text className="ytr-wt-card-title">Dynamic Programming · Exam Revision</Text>
                    <Text className="ytr-wt-card-sub">Striver A2Z · 8 timestamp citations</Text>
                  </div>
                  <Badge tone={s.step ? "accent" : "neutral"}>Active</Badge>
                </div>

                <Row
                  className="ytr-wt-row"
                  title={<Text>FastAPI Depends() Lifecycle</Text>}
                  subtitle={<Text>Lecture 07 · 4 timestamp citations</Text>}
                  meta={<Text>Yesterday</Text>}
                />

                <Row
                  className="ytr-wt-row"
                  title={<Text>Binary Search Upper &amp; Lower Bound</Text>}
                  subtitle={<Text>Lecture 02 · 3 timestamp citations</Text>}
                  meta={<Text>3d ago</Text>}
                />

                <Row
                  className="ytr-wt-row"
                  title={<Bar w={156} h={8} tone={3} />}
                  subtitle={<Bar w={118} h={6} tone={2} />}
                  meta={<Bar w={40} h={6} tone={1} />}
                />
              </div>
            </Window>
          );
        }}
      </Stage>
    </div>
  );
};
