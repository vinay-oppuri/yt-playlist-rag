"use client";

import React from "react";
import { Connector, Stage, Text, type Rect } from "../../kit";
import "./yt-rag-look.css";
import "./ArchitectureFlowDemo.css";

interface FlowState {
  on: boolean;
}

const initial: FlowState = { on: true };
const poster: FlowState = { on: true };

export const ArchitectureFlowDemo: React.FC = () => {
  return (
    <div className="ytr-stage ytr-arch-demo">
      <Stage<FlowState>
        width={740}
        height={212}
        compact={{ below: 600, width: 358, height: 324 }}
        initial={initial}
        poster={poster}
      >
        {(s, rect, layout) => {
          const isCompact = layout === "compact";
          const right = (r: Rect) => ({ x: r.x + r.width, y: r.y + r.height / 2 });
          const left = (r: Rect) => ({ x: r.x, y: r.y + r.height / 2 });
          const bottom = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y + r.height });
          const top = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y });

          const web = rect("web");
          const api = rect("api");
          const neon = rect("neon");
          const qdrant = rect("qdrant");

          return (
            <>
              <div className="ytr-af-node ytr-af-web" data-target="web">
                <span className="ytr-af-tag">apps/web</span>
                <Text className="ytr-af-title">Next.js + Better Auth</Text>
                <Text className="ytr-af-sub">Issues 15m EdDSA JWT</Text>
              </div>

              <div className="ytr-af-node ytr-af-node--accent ytr-af-api" data-target="api">
                <span className="ytr-af-tag">apps/api</span>
                <Text className="ytr-af-title">FastAPI + PyJWT</Text>
                <Text className="ytr-af-sub">JWKS + scope guard</Text>
              </div>

              <div className="ytr-af-node ytr-af-neon" data-target="neon">
                <span className="ytr-af-tag">packages/db</span>
                <Text className="ytr-af-title">Neon Postgres</Text>
                <Text className="ytr-af-sub">Sources &amp; threads</Text>
              </div>

              <div className="ytr-af-node ytr-af-qdrant" data-target="qdrant">
                <span className="ytr-af-tag">Vector Store</span>
                <Text className="ytr-af-title">Qdrant v1.20</Text>
                <Text className="ytr-af-sub">Dense + BM25 chunks</Text>
              </div>

              {web && api && (
                <Connector
                  from={isCompact ? bottom(web) : right(web)}
                  to={isCompact ? top(api) : left(api)}
                  route={isCompact ? "straight" : "step"}
                  arrow
                  label="Bearer JWT"
                  labelAt={0.5}
                  show={s.on}
                  className="ytr-af-line"
                />
              )}

              {api && neon && (
                <Connector
                  from={isCompact ? bottom(api) : right(api)}
                  to={isCompact ? top(neon) : left(neon)}
                  route="curve"
                  arrow
                  label={isCompact ? undefined : "Ownership"}
                  labelAt={0.55}
                  show={s.on}
                  className="ytr-af-line"
                />
              )}

              {api && qdrant && (
                <Connector
                  from={isCompact ? bottom(api) : right(api)}
                  to={isCompact ? top(qdrant) : left(qdrant)}
                  route="curve"
                  arrow
                  label={isCompact ? undefined : "Scoped RAG"}
                  labelAt={0.55}
                  show={s.on}
                  className="ytr-af-line"
                />
              )}
            </>
          );
        }}
      </Stage>
    </div>
  );
};
