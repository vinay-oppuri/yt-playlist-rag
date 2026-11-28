"use client";

import { Plus, Trash2 } from "lucide-react";
import type { SavedConversation } from "../../types";

export type { SavedConversation };

interface ChatConversationBarProps {
  conversations: SavedConversation[];
  activeConversationId: string | null;
  onSelectConversation: (convId: string) => void;
  onDeleteConversation: () => void;
}

export function ChatConversationBar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
}: ChatConversationBarProps) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-4.5 py-2">
      <select
        aria-label="Saved chat conversations"
        value={activeConversationId || ""}
        onChange={(e) => onSelectConversation(e.target.value)}
        className="min-w-0 flex-1 cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1 text-[0.76rem] text-foreground outline-none"
      >
        <option value="">New Conversation</option>
        {conversations.map((conv) => (
          <option key={conv.id} value={conv.id}>
            {conv.title}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[0.74rem] font-semibold text-muted-foreground hover:bg-subtle hover:text-foreground"
          onClick={() => onSelectConversation("")}
        >
          <Plus size={12} strokeWidth={2} />
          <span>New</span>
        </button>
        {activeConversationId && (
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-lg border border-danger-border px-2.5 py-1 text-[0.74rem] font-semibold text-danger hover:bg-danger-bg"
            onClick={onDeleteConversation}
          >
            <Trash2 size={12} strokeWidth={2} />
            <span>Delete</span>
          </button>
        )}
      </div>
    </div>
  );
}
