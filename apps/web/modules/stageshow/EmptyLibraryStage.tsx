"use client";

import React from "react";
import { Connector, Stage, Text, type Rect } from "@/app/kit";
import { useAppTheme } from "@/modules/workspace/ui/components/theme-toggle";
import "./yt-rag-web-look.css";
import "./EmptyLibraryStage.css";

interface LibEmptyState {
  on: boolean;
}

const initial: LibEmptyState = { on: true };

export const EmptyLibraryStage: React.FC = () => {
  const { theme } = useAppTheme();

  return (
    <div className="ytr-web-stage ytr-lib-empty-demo">
      <Stage<LibEmptyState>
        width={680}
        height={186}
        compact={{ below: 560, width: 358, height: 296 }}
        theme={theme}
        initial={initial}
        poster={initial}
      >
        {(s, rect, layout) => {
          const isCompact = layout === "compact";
          const right = (r: Rect) => ({ x: r.x + r.width, y: r.y + r.height / 2 });
          const left = (r: Rect) => ({ x: r.x, y: r.y + r.height / 2 });
          const bottom = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y + r.height });
          const top = (r: Rect) => ({ x: r.x + r.width / 2, y: r.y });

          const n1 = rect("n1");
          const n2 = rect("n2");
          const n3 = rect("n3");

          return (
            <>
              <div className="ytr-le-node ytr-le-1" data-target="n1">
                <span className="ytr-le-step">01 · URL</span>
                <Text className="ytr-le-title">Paste YouTube link</Text>
                <Text className="ytr-le-sub">Video or full playlist</Text>
              </div>

              <div className="ytr-le-node ytr-le-2" data-target="n2">
                <span className="ytr-le-step">02 · INDEX</span>
                <Text className="ytr-le-title">Chunk &amp; embed</Text>
                <Text className="ytr-le-sub">Dense + BM25 captions</Text>
              </div>

              <div className="ytr-le-node ytr-le-node--accent ytr-le-3" data-target="n3">
                <span className="ytr-le-step">03 · STUDY</span>
                <Text className="ytr-le-title">Ask &amp; jump -5s</Text>
                <Text className="ytr-le-sub">Grounded timestamps</Text>
              </div>

              {n1 && n2 && (
                <Connector
                  from={isCompact ? bottom(n1) : right(n1)}
                  to={isCompact ? top(n2) : left(n2)}
                  route="straight"
                  arrow
                  show={s.on}
                  className="ytr-le-line"
                />
              )}

              {n2 && n3 && (
                <Connector
                  from={isCompact ? bottom(n2) : right(n2)}
                  to={isCompact ? top(n3) : left(n3)}
                  route="straight"
                  arrow
                  show={s.on}
                  className="ytr-le-line"
                />
              )}
            </>
          );
        }}
      </Stage>
    </div>
  );
};
