"use client";

import { Play, ShieldAlert } from "lucide-react";
import type { ChatMessage, Citation } from "../../types";

export type { ChatMessage, Citation };

interface ChatMessageItemProps {
  message: ChatMessage;
  onSeek: (videoId: string, startSec: number, videoTitle: string) => void;
}

export function ChatMessageItem({ message, onSeek }: ChatMessageItemProps) {
  const isUser = message.sender === "user";

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] rounded-xl px-4.5 py-3.5 text-[0.9rem] leading-relaxed shadow-xs ${
          isUser
            ? "rounded-br-sm bg-primary text-white"
            : "rounded-bl-sm border border-border bg-surface text-foreground"
        }`}
      >
        {message.refused && (
          <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-warning-border bg-warning-bg px-3 py-1.5 text-[0.76rem] font-semibold text-warning">
            <ShieldAlert size={14} strokeWidth={2} />
            <span>Grounded Refusal: Topic Not Covered in Lectures</span>
          </div>
        )}

        <p className="whitespace-pre-wrap break-words">{message.text}</p>

        {message.citations && message.citations.length > 0 && (
          <div className="mt-3.5 flex flex-col gap-2 border-t border-border pt-3">
            <div className="text-[0.72rem] font-bold tracking-wide text-dim">
              <span>TRANSCRIPT CITATIONS (Click to Jump In-Page):</span>
            </div>
            <div className="flex flex-col gap-2">
              {message.citations.map((c) => (
                <button
                  key={`${c.video_id}-${c.citation_index}`}
                  type="button"
                  className="flex flex-col gap-1 rounded-[10px] border border-border bg-subtle px-3 py-2.5 text-left transition hover:border-accent-border"
                  onClick={() => onSeek(c.video_id, c.start_sec, c.video_title)}
                  title={`Click to jump to ${c.timestamp} in video player`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-primary">
                      [{c.citation_index}]
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-yt px-2 py-0.5 text-[0.76rem] font-bold text-white shadow-xs">
                      <Play size={10} fill="currentColor" className="translate-x-[1px]" />
                      {c.timestamp}
                    </span>
                    <span className="rounded-md border border-border bg-card px-1.5 py-0.5 text-[0.7rem] text-dim">
                      -5s lead-in
                    </span>
                  </div>
                  <div className="text-[0.82rem] font-semibold text-foreground">
                    {c.video_title}
                  </div>
                  {c.preview && (
                    <div className="text-xs italic leading-snug text-muted-foreground">
                      &ldquo;{c.preview}...&rdquo;
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
