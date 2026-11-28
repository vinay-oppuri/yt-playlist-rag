"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { API_BASE_URL } from "@/lib/env";
import {
  appendConversationMessagesAction,
  askGroundedChatAction,
  createConversationAction,
  deleteConversationAction,
  getConversationMessagesAction,
  listConversationsAction,
} from "../../server/actions";
import type { ChatMessage, ChatRequestPayload, SavedConversation } from "../../types";
import { ChatComposer } from "./chat-composer";
import { ChatConversationBar } from "./chat-conversation-bar";
import { ChatHeader } from "./chat-header";
import { ChatMessageItem } from "./chat-message-item";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  sender: "assistant",
  text: "Ask any question about your indexed lectures or playlists. Every answer is strictly grounded in the transcript with clickable timestamps that jump to the exact second.",
  grounded: true,
};

interface ChatPanelProps {
  apiBaseUrl?: string;
  onSeek: (videoId: string, startSec: number, videoTitle: string) => void;
  onSelectVideo?: (videoId: string, title: string) => void;
  activeVideoId?: string;
  playlistVideos?: { video_id: string; title: string; chunks?: number; playlist_id?: string }[];
  initialScope?: string;
  defaultTopK?: number;
  defaultMinScore?: number;
  defaultEnableJit?: boolean;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  apiBaseUrl = API_BASE_URL,
  onSeek,
  onSelectVideo,
  activeVideoId,
  playlistVideos = [],
  initialScope,
  defaultTopK = 5,
  defaultMinScore = 0.5,
  defaultEnableJit = true,
}) => {
  const activePlaylistId = useMemo(() => {
    const fromActive = playlistVideos.find((v) => v.video_id === activeVideoId)?.playlist_id;
    if (fromActive && fromActive !== "standalone") return fromActive;
  }, [playlistVideos, activeVideoId]);

  const hasActualPlaylist = Boolean(activePlaylistId);
  const scopeVideos = useMemo(
    () =>
      playlistVideos.filter((video) =>
        activePlaylistId
          ? video.playlist_id === activePlaylistId
          : !video.playlist_id || video.playlist_id === "standalone",
      ),
    [playlistVideos, activePlaylistId],
  );

  const resolvedDefault = useMemo(() => {
    if (initialScope === "all") {
      return hasActualPlaylist ? "all" : activeVideoId || scopeVideos[0]?.video_id || "all";
    }
    return (
      initialScope ||
      (hasActualPlaylist ? "all" : activeVideoId || scopeVideos[0]?.video_id || "all")
    );
  }, [initialScope, hasActualPlaylist, activeVideoId, scopeVideos]);

  const [selectedScope, setSelectedScope] = useState<string>(resolvedDefault);

  useEffect(() => {
    if (initialScope) {
      if (initialScope === "all" && !hasActualPlaylist) {
        setSelectedScope(activeVideoId || scopeVideos[0]?.video_id || "");
      } else {
        setSelectedScope(initialScope);
      }
    } else if (activeVideoId && !hasActualPlaylist) {
      setSelectedScope(activeVideoId);
    }
  }, [initialScope, activeVideoId, hasActualPlaylist, scopeVideos]);

  useEffect(() => {
    if (activeVideoId && (!hasActualPlaylist || selectedScope !== "all")) {
      setSelectedScope(activeVideoId);
    }
  }, [activeVideoId, hasActualPlaylist, selectedScope]);

  const effectiveScope = useMemo(() => {
    if (selectedScope === "all") {
      return hasActualPlaylist ? "all" : activeVideoId || scopeVideos[0]?.video_id || "";
    }
    if (scopeVideos.some((v) => v.video_id === selectedScope)) return selectedScope;
    return activeVideoId || scopeVideos[0]?.video_id || (hasActualPlaylist ? "all" : "");
  }, [selectedScope, hasActualPlaylist, activeVideoId, scopeVideos]);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [conversationsList, setConversationsList] = useState<SavedConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [inputQuestion, setInputQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messageListRef = useRef<HTMLDivElement>(null);
  const hasMountedScrollRef = useRef(false);

  const loadConversations = useCallback(async () => {
    try {
      const conversations = await listConversationsAction();
      setConversationsList(conversations);
    } catch {
      // Offline or unauthenticated
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!hasMountedScrollRef.current) {
      hasMountedScrollRef.current = true;
      return;
    }
    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isSubmitting]);

  const handleSelectConversation = async (convId: string) => {
    if (!convId) {
      setActiveConversationId(null);
      setMessages([WELCOME_MESSAGE]);
      return;
    }
    setActiveConversationId(convId);
    try {
      const loaded = await getConversationMessagesAction(convId);
      setMessages(loaded.length > 0 ? loaded : [WELCOME_MESSAGE]);
    } catch {
      // Keep current messages on transient error
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeConversationId) return;
    try {
      const deleted = await deleteConversationAction(activeConversationId);
      if (deleted) {
        setConversationsList((prev) => prev.filter((c) => c.id !== activeConversationId));
        setActiveConversationId(null);
        setMessages([WELCOME_MESSAGE]);
      }
    } catch {
      // Ignore transient delete errors
    }
  };

  const persistTurn = async (
    question: string,
    assistantMsg: ChatMessage,
    requestPayload: ChatRequestPayload,
  ) => {
    try {
      let convId = activeConversationId;
      if (!convId) {
        const created = await createConversationAction({
          title: question.slice(0, 80),
          scopeType: requestPayload.video_id
            ? "video"
            : requestPayload.playlist_id
              ? "playlist"
              : "library",
          videoId: requestPayload.video_id ?? null,
          playlistId: requestPayload.playlist_id ?? null,
        });
        if (created) {
          convId = created.id;
          setActiveConversationId(convId);
          setConversationsList((prev) => [created, ...prev]);
        }
      }
      if (convId) {
        await appendConversationMessagesAction(convId, [
          { role: "user", content: question },
          {
            role: "assistant",
            content: assistantMsg.text,
            citations: assistantMsg.citations || [],
            grounded: assistantMsg.grounded,
            refused: assistantMsg.refused,
            provider: assistantMsg.provider,
            model: assistantMsg.model,
          },
        ]);
      }
    } catch {
      // Persistence errors do not block showing the grounded response
    }
  };

  const handleSend = async (customQuestion?: string) => {
    const rawQuestion = customQuestion || inputQuestion;
    if (!rawQuestion.trim() || isSubmitting) return;

    const cleanQuestion = rawQuestion.trim();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: cleanQuestion,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuestion("");
    setIsSubmitting(true);

    try {
      const requestPayload: ChatRequestPayload = {
        question: cleanQuestion,
        chat_history: messages
          .filter((message) => message.id !== "welcome")
          .slice(-8)
          .map((message) => ({
            role: message.sender,
            content: message.text.slice(0, 1200),
          })),
        collection_name: "yt_transcripts",
        top_k: defaultTopK,
        min_score: defaultMinScore,
        enable_jit: defaultEnableJit,
      };

      if (effectiveScope && effectiveScope !== "all") {
        requestPayload.video_id = effectiveScope;
      } else if (hasActualPlaylist && activePlaylistId) {
        requestPayload.playlist_id = activePlaylistId;
      } else if (!hasActualPlaylist && activeVideoId) {
        requestPayload.video_id = activeVideoId;
      }

      const result = await askGroundedChatAction(requestPayload, apiBaseUrl);
      if (!result.ok) {
        throw new Error(result.error);
      }

      const data = result.data;
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: "assistant",
        text: data.answer || "No response generated.",
        citations: data.citations || [],
        grounded: data.grounded,
        refused: data.refused,
        provider: data.provider,
        model: data.model,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      await persistTurn(cleanQuestion, assistantMsg, requestPayload);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : `Could not reach the API backend at ${apiBaseUrl}.`;
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: "assistant",
          text: message,
          grounded: false,
        },
      ]);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-md">
      <ChatHeader
        effectiveScope={effectiveScope}
        hasActualPlaylist={hasActualPlaylist}
        scopeVideos={scopeVideos}
        onChangeScope={(val) => {
          setSelectedScope(val);
          if (val && val !== "all") {
            const target = scopeVideos.find((v) => v.video_id === val);
            onSelectVideo?.(val, target?.title || `Video ${val}`);
          }
        }}
      />

      <ChatConversationBar
        conversations={conversationsList}
        activeConversationId={activeConversationId}
        onSelectConversation={(id) => void handleSelectConversation(id)}
        onDeleteConversation={() => void handleDeleteConversation()}
      />

      <div
        ref={messageListRef}
        className="flex min-h-[400px] max-h-[560px] flex-1 flex-col gap-4 overflow-y-auto p-5"
      >
        {messages.map((msg) => (
          <ChatMessageItem key={msg.id} message={msg} onSeek={onSeek} />
        ))}

        {isSubmitting && (
          <div className="flex">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:200ms]" />
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:400ms]" />
              <span className="text-[0.78rem] text-muted-foreground">
                Searching vector embeddings &amp; checking guardrails...
              </span>
            </div>
          </div>
        )}
      </div>

      <ChatComposer
        value={inputQuestion}
        isSubmitting={isSubmitting}
        onChange={setInputQuestion}
        onSubmit={(prompt) => void handleSend(prompt)}
      />
    </div>
  );
};
