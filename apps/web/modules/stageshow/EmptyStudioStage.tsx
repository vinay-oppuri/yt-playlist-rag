"use client";

import React from "react";
import { Play } from "lucide-react";
import { Bar, Stage, Text, Window } from "@/app/kit";
import { useAppTheme } from "@/modules/workspace/ui/components/theme-toggle";
import "./yt-rag-web-look.css";
import "./EmptyStudioStage.css";

export const EmptyStudioStage: React.FC = () => {
  const { theme } = useAppTheme();

  return (
    <div className="ytr-web-stage ytr-studio-empty-demo">
      <Stage
        width={540}
        height={292}
        compact={{ below: 480, width: 358, height: 240 }}
        theme={theme}
        initial={{}}
      >
        {() => (
          <Window title="Study Studio Preview" className="ytr-se-win">
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="ytr-se-player">
                <Text className="ytr-se-player-label">Synchronized Player</Text>
                <div>
                  <div className="ytr-se-track">
                    <div className="ytr-se-fill" />
                  </div>
                  <div className="ytr-se-time" style={{ marginTop: 6 }}>
                    14:27 (-5s lead-in)
                  </div>
                </div>
              </div>
              <Bar w="84%" h={7} tone={2} />
              <Bar w="62%" h={6} tone={1} />
            </div>

            <div className="ytr-se-chat">
              <div className="ytr-se-q">
                <Text wrap>Ingest a video to start asking questions</Text>
              </div>
              <Text wrap className="ytr-se-a">
                Cited timestamps jump the embedded YouTube player straight to the explanation.
              </Text>
              <span className="ytr-se-cite">
                <Play size={10} fill="currentColor" style={{ transform: "translateX(1px)" }} />
                <span>14:32</span>
              </span>
            </div>
          </Window>
        )}
      </Stage>
    </div>
  );
};
