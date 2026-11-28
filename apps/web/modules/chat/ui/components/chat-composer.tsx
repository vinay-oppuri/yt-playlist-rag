"use client";

import { SendHorizontal } from "lucide-react";

const SAMPLE_PROMPTS = [
  "What is this lecture about?",
  "Explain the core algorithm step-by-step",
  "Where is the time complexity discussed?",
];

interface ChatComposerProps {
  value: string;
  isSubmitting: boolean;
  onChange: (value: string) => void;
  onSubmit: (customQuestion?: string) => void;
}

export function ChatComposer({
  value,
  isSubmitting,
  onChange,
  onSubmit,
}: ChatComposerProps) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-border bg-subtle px-5 py-4">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-dim">Suggested:</span>
        {SAMPLE_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[0.74rem] text-muted-foreground transition hover:border-border-hover hover:text-foreground"
            onClick={() => onSubmit(prompt)}
            disabled={isSubmitting}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="flex gap-2.5">
        <input
          id="chat-input"
          type="text"
          className="flex-1 rounded-lg border border-border bg-background px-4 py-3 text-[0.88rem] text-foreground outline-none transition focus:border-primary"
          placeholder="Ask a question about the lectures... (e.g. 'What was explained about tabulation?')"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          disabled={isSubmitting}
        />
        <button
          id="chat-submit-button"
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-white shadow-xs transition hover:bg-primary-hover disabled:opacity-60"
          disabled={isSubmitting || !value.trim()}
          onClick={() => onSubmit()}
          aria-label="Send question"
        >
          <SendHorizontal size={17} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
