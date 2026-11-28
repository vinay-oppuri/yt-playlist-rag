"use client";

import React from "react";
import { Play } from "lucide-react";
import {
  Bar,
  Button,
  Collapse,
  Field,
  Roll,
  Spinner,
  Stage,
  States,
  Stream,
  Text,
  Window,
  type Act,
} from "../../kit";
import "./yt-rag-look.css";
import "./HeroStudioDemo.css";

const QUESTION = "How does tabulation save space?";
const ANSWER =
  "Tabulation fills states from the base case, so each step only keeps the previous row.";
const WORDS = ANSWER.split(" ").length;

interface HeroState {
  draft: string;
  sent: boolean;
  phase: "idle" | "thinking" | "answer";
  words: number;
  cites: boolean;
  jumped: boolean;
}

const initial: HeroState = {
  draft: "",
  sent: false,
  phase: "idle",
  words: 0,
  cites: false,
  jumped: false,
};

const poster: HeroState = {
  draft: "",
  sent: true,
  phase: "answer",
  words: WORDS,
  cites: true,
  jumped: true,
};

const REST = {
  wide: { at: "rest", x: 0.5, y: 0.5 },
  compact: { at: "rest", x: 0.5, y: 0.5 },
};

async function script(a: Act<HeroState>) {
  await a.wait(650);

  // 1. Type question into composer and submit
  a.mark("type");
  await a.move({ at: "composer", x: 0.72, y: 0.5 });
  await a.type("draft", QUESTION, { interval: 32 });
  await a.wait(300);

  a.mark("send");
  await a.key("enter");
  a.put({ sent: true, draft: "" });
  await a.wait(340);

  // 2. Brief search phase -> stream grounded answer
  a.put({ phase: "thinking" });
  await a.wait(820);

  a.mark("stream");
  a.put({ phase: "answer" });
  for (let i = 1; i <= WORDS; i++) {
    a.put({ words: i });
    await a.wait(34);
  }
  await a.wait(220);

  a.mark("cites");
  a.put({ cites: true });
  await a.wait(480);

  // 3. Click the inline timestamp citation -> player seeks -5s early
  a.mark("click-cite");
  await a.move({ at: "cite", x: 0.78, y: 0.55 });
  await a.wait(220);
  await a.click();
  a.put({ jumped: true });
  await a.move({ at: "rest", x: 0.5, y: 0.5 });
  await a.wait(2300);

  // 4. Caused reset via "New thread" (on wide) or clean reset (on compact)
  a.mark("reset");
  if (a.layout === "wide") {
    await a.move({ at: "reset", x: 0.65, y: 0.55 });
    await a.wait(200);
    await a.click();
  }
  await a.set(initial);
  await a.move({ at: "rest", x: 0.5, y: 0.5 });
  await a.wait(500);
}

export const HeroStudioDemo: React.FC = () => {
  return (
    <div className="ytr-stage ytr-hero-demo">
      <Stage<HeroState>
        width={636}
        height={380}
        compact={{ below: 500, width: 358, height: 320 }}
        initial={initial}
        poster={poster}
        script={script}
        cursor={{ at: REST, style: "arrow", ripple: true }}
        keys={{ wide: "bottom-right", compact: "top" }}
        className="ytr-hd-stage"
      >
        {(s, _rect, layout) => {
          const progress = s.jumped ? 68 : 42;
          const timeLabel = s.jumped ? "22:10" : "18:37";
          const captionTime = s.jumped ? "22:10 (-5s)" : "18:37";

          return (
            <>
              <Window
                url="studio.yt-rag.dev"
                urlShape="pill"
                className="ytr-hd-window"
              >
                <div className="ytr-hd-grid">
                  {/* Left: Light Lecture Player + Live Caption */}
                  <div className="ytr-hd-player-col">
                    <div className="ytr-hd-video">
                      <div className="ytr-hd-video-top">
                        <States
                          value={s.jumped ? "opt" : "tab"}
                          align="start"
                          states={{
                            tab: <Text className="ytr-hd-video-title">07 · Tabulation</Text>,
                            opt: <Text className="ytr-hd-video-title">07 · Space opt.</Text>,
                          }}
                        />
                        <span
                          className="ytr-hd-lead-pill"
                          data-on={s.jumped || undefined}
                        >
                          -5s lead
                        </span>
                      </div>

                      <div className="ytr-hd-slide" aria-hidden="true">
                        <span className="ytr-hd-cell" data-active={!s.jumped || undefined}>
                          dp[n]
                        </span>
                        <span className="ytr-hd-arrow">→</span>
                        <span className="ytr-hd-cell" data-active={s.jumped || undefined}>
                          prev, curr
                        </span>
                      </div>

                      <div className="ytr-hd-video-foot">
                        <div className="ytr-hd-scrub">
                          <div
                            className="ytr-hd-scrub-fill"
                            style={{ width: `${progress}%` }}
                          />
                          <div
                            className="ytr-hd-scrub-thumb"
                            style={{ left: `${progress}%` }}
                          />
                        </div>
                        <div className="ytr-hd-time-row">
                          <Roll>{timeLabel}</Roll>
                          <span>32:40</span>
                        </div>
                      </div>
                    </div>

                    <div className="ytr-hd-caption-card">
                      <div className="ytr-hd-caption-meta">
                        <span>Caption</span>
                        <Roll align="end">{captionTime}</Roll>
                      </div>
                      <States
                        value={s.jumped ? "b" : "a"}
                        align="start"
                        states={{
                          a: (
                            <Text wrap className="ytr-hd-caption-text">
                              “Instead of top-down recursion, fill dp[0..n] from the base case.”
                            </Text>
                          ),
                          b: (
                            <Text wrap className="ytr-hd-caption-text">
                              “Each state only reads prev and curr, so we drop the 1D array.”
                            </Text>
                          ),
                        }}
                      />
                    </div>

                    <div className="ytr-hd-queue-filler" aria-hidden="true">
                      <div className="ytr-hd-filler-row">
                        <Bar w={34} h={20} r={4} tone={3} />
                        <div style={{ display: "grid", gap: 5, flex: 1 }}>
                          <Bar w={84} h={6} tone={3} />
                          <Bar w={52} h={5} tone={2} />
                        </div>
                      </div>
                      <div className="ytr-hd-filler-row">
                        <Bar w={34} h={20} r={4} tone={2} />
                        <div style={{ display: "grid", gap: 5, flex: 1 }}>
                          <Bar w={72} h={6} tone={2} />
                          <Bar w={42} h={5} tone={1} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Center: Grounded Q&A Thread */}
                  <div className="ytr-hd-chat-col">
                    <div className="ytr-hd-chat-head">
                      <Text className="ytr-hd-scope">Striver A2Z · DP</Text>
                      <Button
                        size="small"
                        variant="ghost"
                        className="ytr-hd-new-btn"
                        data-target="reset"
                      >
                        New thread
                      </Button>
                    </div>

                    <div className="ytr-hd-thread" data-crop>
                      <div className="ytr-hd-past" aria-hidden="true">
                        <Bar w={128} h={22} r={11} tone={1} className="ytr-hd-past-q" />
                        <Bar w="86%" h={6} r={3} tone={2} />
                        <Bar w="62%" h={6} r={3} tone={2} />
                      </div>

                      <Collapse open={s.sent} reveal="drop" from="below">
                        <div className="ytr-hd-q-wrap">
                          <div className="ytr-hd-q-bubble">
                            <Text wrap>{QUESTION}</Text>
                          </div>
                        </div>
                      </Collapse>

                      <Collapse open={s.phase === "thinking"}>
                        <div className="ytr-hd-thinking">
                          <Spinner size={12} />
                          <Text>Searching playlist transcripts</Text>
                        </div>
                      </Collapse>

                      <Collapse open={s.phase === "answer"}>
                        <div className="ytr-hd-answer-card">
                          <Stream className="ytr-hd-stream" text={ANSWER} count={s.words} />
                          <div className="ytr-hd-cite-row" data-on={s.cites || undefined}>
                            <button
                              type="button"
                              className="ytr-hd-cite-btn"
                              data-target="cite"
                              data-cursor="hand"
                              data-active={s.jumped || undefined}
                            >
                              <span className="ytr-hd-cite-icon" aria-hidden="true">
                                <Play size={10} fill="currentColor" style={{ transform: "translateX(1px)" }} />
                              </span>
                              <span>22:15</span>
                            </button>
                            <Text className="ytr-hd-cite-label">Lecture 07 · Striver A2Z</Text>
                          </div>
                        </div>
                      </Collapse>
                    </div>

                    <Field
                      className="ytr-hd-composer"
                      box={{ "data-target": "composer" }}
                      value={s.draft}
                      placeholder="Ask about this playlist"
                      focused={!s.sent}
                    />
                  </div>

                  {/* Right: Playlist queue filler (cropped by stage edge) */}
                  <div className="ytr-hd-rail" aria-hidden="true">
                    {([
                      [76, 48],
                      [84, 52],
                      [68, 42],
                      [80, 56],
                    ] as const).map(([w1, w2], idx) => (
                      <div key={idx} className="ytr-hd-rail-item">
                        <Bar w="100%" h={46} r={6} tone={idx === 1 ? 3 : 2} />
                        <Bar w={w1} h={6} tone={3} />
                        <Bar w={w2} h={5} tone={1} />
                      </div>
                    ))}
                  </div>
                </div>
              </Window>
              <span
                data-target="rest"
                style={{
                  position: "absolute",
                  left: layout === "compact" ? 260 : 496,
                  top: layout === "compact" ? 240 : 250,
                  width: 1,
                  height: 1,
                }}
              />
            </>
          );
        }}
      </Stage>
    </div>
  );
};
