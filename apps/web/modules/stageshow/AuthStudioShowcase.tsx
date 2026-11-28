"use client";

import React from "react";
import { Play } from "lucide-react";
import {
  Bar,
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
} from "@/app/kit";
import { useAppTheme } from "@/modules/workspace/ui/components/theme-toggle";
import "./yt-rag-web-look.css";
import "./AuthStudioShowcase.css";

const QUESTION = "Where does FastAPI validate request bodies?";
const ANSWER =
  "Pydantic models parse and validate JSON payloads before the route runs.";
const WORDS = ANSWER.split(" ").length;

interface AuthSceneState {
  draft: string;
  sent: boolean;
  phase: "idle" | "searching" | "answer";
  words: number;
  cites: boolean;
  jumped: boolean;
}

const initial: AuthSceneState = {
  draft: "",
  sent: false,
  phase: "idle",
  words: 0,
  cites: false,
  jumped: false,
};

const poster: AuthSceneState = {
  draft: "",
  sent: true,
  phase: "answer",
  words: WORDS,
  cites: true,
  jumped: true,
};

const REST = { x: 410, y: 290 };

async function script(a: Act<AuthSceneState>) {
  await a.wait(600);
  a.mark("type");
  await a.move({ at: "composer", x: 0.72, y: 0.5 });
  await a.type("draft", QUESTION, { interval: 28 });
  await a.wait(280);

  a.mark("send");
  a.put({ sent: true, draft: "" });
  await a.wait(320);

  a.put({ phase: "searching" });
  await a.wait(760);

  a.mark("stream");
  a.put({ phase: "answer" });
  for (let i = 1; i <= WORDS; i++) {
    a.put({ words: i });
    await a.wait(32);
  }
  await a.wait(200);
  a.put({ cites: true });
  await a.wait(420);

  a.mark("cite");
  await a.move({ at: "cite", x: 0.76, y: 0.55 });
  await a.wait(180);
  await a.click();
  a.put({ jumped: true });
  await a.move(REST);
  await a.wait(2200);

  a.mark("reset");
  await a.move({ at: "reset", x: 0.6, y: 0.55 });
  await a.wait(180);
  await a.click();
  await a.set(initial);
  await a.move(REST);
  await a.wait(450);
}

export const AuthStudioShowcase: React.FC = () => {
  const { theme } = useAppTheme();

  return (
    <div className="ytr-web-stage ytr-auth-demo">
      <Stage<AuthSceneState>
        width={560}
        height={440}
        theme={theme}
        initial={initial}
        poster={poster}
        script={script}
        cursor={{ at: REST, style: "arrow", ripple: true }}
      >
        {(s) => {
          const progress = s.jumped ? 64 : 28;
          const timeStr = s.jumped ? "12:42" : "05:18";
          return (
            <Window url="studio.yt-rag.dev" urlShape="pill" className="ytr-au-win">
              <div className="ytr-au-player-strip">
                <div className="ytr-au-player-top">
                  <States
                    value={s.jumped ? "b" : "a"}
                    align="start"
                    states={{
                      a: <Text className="ytr-au-title">04 · Request Lifecycle</Text>,
                      b: <Text className="ytr-au-title">04 · Pydantic Validation</Text>,
                    }}
                  />
                  <div className="ytr-au-top-right">
                    <span className="ytr-au-lead" data-on={s.jumped || undefined}>
                      -5s lead
                    </span>
                    <span className="ytr-au-time">
                      <Roll>{timeStr}</Roll>
                      <span>/ 28:05</span>
                    </span>
                  </div>
                </div>

                <div className="ytr-au-scrub">
                  <div className="ytr-au-scrub-fill" style={{ width: `${progress}%` }} />
                  <div className="ytr-au-scrub-thumb" style={{ left: `${progress}%` }} />
                </div>

                <States
                  value={s.jumped ? "b" : "a"}
                  align="start"
                  states={{
                    a: (
                      <Text className="ytr-au-caption">
                        Caption: “First, let’s trace how FastAPI dispatches incoming paths…”
                      </Text>
                    ),
                    b: (
                      <Text className="ytr-au-caption">
                        Caption @ 12:42: “Define a BaseModel and FastAPI validates every field…”
                      </Text>
                    ),
                  }}
                />
              </div>

              <div className="ytr-au-chat">
                <div className="ytr-au-chat-head">
                  <Text className="ytr-au-scope">FastAPI Course · 18 lectures</Text>
                  <button
                    type="button"
                    className="ytr-au-reset"
                    data-target="reset"
                    data-cursor="pointer"
                  >
                    New thread
                  </button>
                </div>

                <div className="ytr-au-thread" data-crop>
                  <div className="ytr-au-past" aria-hidden="true">
                    <Bar w={128} h={18} r={9} tone={1} className="ytr-au-past-q" />
                    <Bar w="82%" h={6} r={3} tone={2} />
                  </div>

                  <Collapse open={s.sent}>
                    <div className="ytr-au-q-wrap">
                      <div className="ytr-au-q">
                        <Text wrap>{QUESTION}</Text>
                      </div>
                    </div>
                  </Collapse>

                  <Collapse open={s.phase === "searching"}>
                    <div className="ytr-au-thinking">
                      <Spinner size={12} />
                      <Text>Checking transcript chunks</Text>
                    </div>
                  </Collapse>

                  <Collapse open={s.phase === "answer"}>
                    <div className="ytr-au-answer">
                      <Stream className="ytr-au-stream" text={ANSWER} count={s.words} />
                      <div className="ytr-au-cite-row" data-on={s.cites || undefined}>
                        <button
                          type="button"
                          className="ytr-au-cite-btn"
                          data-target="cite"
                          data-cursor="hand"
                          data-active={s.jumped || undefined}
                        >
                          <span className="ytr-au-cite-icon" aria-hidden="true">
                            <Play size={10} fill="currentColor" style={{ transform: "translateX(1px)" }} />
                          </span>
                          <span>12:47</span>
                        </button>
                        <Text className="ytr-au-cite-meta">Lecture 04 · -5s lead-in</Text>
                      </div>
                    </div>
                  </Collapse>
                </div>

                <Field
                  className="ytr-au-composer"
                  box={{ "data-target": "composer" }}
                  value={s.draft}
                  placeholder="Ask about your saved playlist"
                  focused={!s.sent}
                />
              </div>
            </Window>
          );
        }}
      </Stage>
    </div>
  );
};
