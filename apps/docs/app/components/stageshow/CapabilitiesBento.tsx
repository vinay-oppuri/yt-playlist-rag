"use client";

import React, { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Badge,
  Bar,
  Button,
  Check,
  Connector,
  Count,
  Field,
  Meter,
  Stage,
  States,
  Text,
  Window,
  type Act,
  type Rect,
} from "../../kit";
import "./yt-rag-look.css";
import "./CapabilitiesBento.css";

const STEP = 110;
const LEAD = 380;

type Beat = { on: boolean };
const before: Beat = { on: false };
const after: Beat = { on: true };
const beat = (i: number) => async (a: Act<Beat>) => {
  await a.wait(LEAD + i * STEP);
  await a.set({ on: true });
};

function usePictureWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setWidth(Math.max(1, node.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function Tile({
  area,
  title,
  children,
  picture,
}: {
  area: string;
  title: ReactNode;
  children?: ReactNode;
  picture?: ReactNode;
}) {
  return (
    <section className={`ytr-b-tile ytr-b-tile--${area}`} data-crop>
      {title ? (
        <p className="ytr-b-copy">
          {title} {children}
        </p>
      ) : (
        children
      )}
      {picture}
    </section>
  );
}

/* ── 1. Evidence Guard (Hero UI, 2x1 — only Window in the grid) ── */
function EvidenceGuardTile() {
  const [picture, width] = usePictureWidth();
  const compact = width < 560;
  return (
    <Tile
      area="hero"
      title={<b>Refuses when it isn’t there.</b>}
      picture={
        <div ref={picture} className="ytr-b-picture">
          <Stage<Beat>
            width={width}
            height={compact ? 270 : 272}
            initial={before}
            poster={after}
            play="once"
            script={beat(0)}
            className="ytr-b-stage"
          >
            {(s) => (
              <Window
                title="Evidence check"
                className={`ytr-b-win ${compact ? "ytr-b-win--compact" : ""}`}
                body={{ "data-crop": "" }}
              >
                {!compact && (
                  <aside className="ytr-b-side" aria-hidden="true">
                    {[62, 74, 54, 68].map((w, idx) => (
                      <div
                        key={idx}
                        className="ytr-b-side-item"
                        data-active={idx === 1 || undefined}
                      >
                        <Bar w={12} h={12} r={3} tone={idx === 1 ? 4 : 2} />
                        <Bar w={w} h={6} tone={idx === 1 ? 4 : 2} />
                      </div>
                    ))}
                  </aside>
                )}

                <div className="ytr-b-guard-body">
                  <div className="ytr-b-guard-q">
                    <Text className="ytr-b-guard-q-text">
                      “When is the final exam date?”
                    </Text>
                    <Badge tone="neutral">Query</Badge>
                  </div>

                  <div className="ytr-b-guard-row" data-on={s.on || undefined}>
                    <States
                      value={s.on ? "refused" : "checking"}
                      states={{
                        checking: (
                          <Text className="ytr-b-guard-msg">
                            Checking transcript similarity…
                          </Text>
                        ),
                        refused: (
                          <Text className="ytr-b-guard-msg">
                            Not covered in this playlist.
                          </Text>
                        ),
                      }}
                    />
                    <States
                      value={s.on ? "refused" : "checking"}
                      states={{
                        checking: <Badge tone="neutral">0.50 floor</Badge>,
                        refused: <Badge tone="danger">0 chunks</Badge>,
                      }}
                    />
                  </div>

                  <Bar w="78%" h={7} tone={2} />
                  <Bar w="54%" h={7} tone={1} />
                </div>
              </Window>
            )}
          </Stage>
        </div>
      }
    >
      Answers come strictly from lecture transcripts, never a guess.
    </Tile>
  );
}

/* ── 2. Lead-in Stat (1x1 dark punctuation tile) ── */
function LeadInStatTile() {
  return (
    <Tile area="stat" title={null}>
      <div className="ytr-b-stat">
        <span className="ytr-b-stat-lead">Every citation seeks</span>
        <span className="ytr-b-stat-number">
          -<Count value={5} duration={800} />
          <span className="ytr-b-stat-unit"> sec</span>
        </span>
        <span className="ytr-b-stat-label">
          before the matched caption so you hear the setup, never mid-sentence.
        </span>
      </div>
    </Tile>
  );
}

/* ── 3. Hinglish Query (1x1 Component) ── */
function HinglishQueryTile() {
  const [picture, width] = usePictureWidth();
  return (
    <Tile
      area="query"
      title={<b>English &amp; Hinglish.</b>}
      picture={
        <div ref={picture} className="ytr-b-picture">
          <Stage<Beat>
            width={width}
            height={196}
            initial={before}
            poster={after}
            play="once"
            script={beat(2)}
            className="ytr-b-stage"
          >
            {(s) => (
              <div className="ytr-b-card">
                <Field
                  className="ytr-b-field"
                  value="dp space optimize kaise kare"
                  focused={!s.on}
                />
                <div className="ytr-b-match-box" data-on={s.on || undefined}>
                  <div style={{ display: "grid", gap: 3 }}>
                    <Text className="ytr-b-match-title">Space optimization</Text>
                    <Text className="ytr-b-match-sub">Lecture 07 · 22:15</Text>
                  </div>
                  <Badge tone={s.on ? "success" : "neutral"}>
                    {s.on ? "Matched" : "Ranking"}
                  </Badge>
                </div>
                <Bar w="68%" h={6} tone={2} />
              </div>
            )}
          </Stage>
        </div>
      }
    >
      Ask naturally across mixed phrasing and exact terms.
    </Tile>
  );
}

/* ── 4. Background Queue (1x1 Object) ── */
function BackgroundQueueTile() {
  const [picture, width] = usePictureWidth();
  return (
    <Tile
      area="queue"
      title={<b>Watch right away.</b>}
      picture={
        <div ref={picture} className="ytr-b-picture">
          <Stage<Beat>
            width={width}
            height={196}
            initial={before}
            poster={after}
            play="once"
            script={beat(3)}
            className="ytr-b-stage"
          >
            {(s) => (
              <div className="ytr-b-queue-card" data-on={s.on || undefined}>
                <div className="ytr-b-queue-top">
                  <div className="ytr-b-queue-title-wrap">
                    <Check on={s.on} pending={!s.on} size={18} />
                    <Text className="ytr-b-queue-title">Lecture 01 · Ready</Text>
                  </div>
                  <Button size="small" variant={s.on ? "primary" : "secondary"}>
                    Open
                  </Button>
                </div>

                <div className="ytr-b-queue-progress">
                  <div className="ytr-b-queue-meta">
                    <Text>Remaining playlist</Text>
                    <span className="ytr-b-queue-count">12 / 18</span>
                  </div>
                  <Meter value={s.on ? 0.72 : 0.44} />
                </div>

                <Bar w="74%" h={6} tone={2} />
              </div>
            )}
          </Stage>
        </div>
      }
    >
      Your active video opens immediately while playlists index.
    </Tile>
  );
}

/* ── 5. Hybrid Retrieval (1x1 Connector Diagram) ── */
const SIGNALS = ["Dense", "BM25", "Exact"] as const;

function HybridDiagramTile() {
  const [picture, width] = usePictureWidth();
  return (
    <Tile
      area="diagram"
      title={<b>Hybrid retrieval.</b>}
      picture={
        <div ref={picture} className="ytr-b-picture">
          <Stage<Beat>
            width={width}
            height={196}
            initial={before}
            poster={after}
            play="once"
            script={beat(4)}
            className="ytr-b-stage"
          >
            {(s, rect) => {
              const right = (r: Rect) => ({ x: r.x + r.width, y: r.y + r.height / 2 });
              const left = (r: Rect) => ({ x: r.x, y: r.y + r.height / 2 });
              const to = rect("reranked");
              return (
                <>
                  <div className="ytr-b-signals">
                    {SIGNALS.map((label) => (
                      <span
                        key={label}
                        className="ytr-b-signal"
                        data-target={`sig-${label}`}
                      >
                        <span className="ytr-b-signal-dot" aria-hidden="true" />
                        <Text>{label}</Text>
                      </span>
                    ))}
                  </div>

                  <div
                    className="ytr-b-target"
                    data-target="reranked"
                    data-on={s.on || undefined}
                  >
                    <span className="ytr-b-target-code">RRF + Rerank</span>
                    <Text className="ytr-b-target-title">Top chunk</Text>
                  </div>

                  {to &&
                    SIGNALS.map((label, idx) => {
                      const from = rect(`sig-${label}`);
                      return from ? (
                        <Connector
                          key={label}
                          from={right(from)}
                          to={left(to)}
                          route="curve"
                          show={s.on}
                          className={`ytr-b-line ytr-b-line--${idx}`}
                        />
                      ) : null;
                    })}
                </>
              );
            }}
          </Stage>
        </div>
      }
    >
      Fuses semantic meaning with exact keyword matches.
    </Tile>
  );
}

export const CapabilitiesBento: React.FC = () => {
  return (
    <div className="ytr-stage ytr-bento">
      <div className="ytr-b-grid">
        <EvidenceGuardTile />
        <LeadInStatTile />
        <HinglishQueryTile />
        <BackgroundQueueTile />
        <HybridDiagramTile />
      </div>
    </div>
  );
};
