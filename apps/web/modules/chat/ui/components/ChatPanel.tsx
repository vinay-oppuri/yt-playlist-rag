"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import { API_BASE_URL } from "@/lib/env";

export interface Citation {
  citation_index: number;
  video_title: string;
  timestamp: string;
  start_sec: number;
  video_id: string;
  video_url: string;
  score: number;
  preview: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  citations?: Citation[];
  grounded?: boolean;
  refused?: boolean;
  provider?: string;
  model?: string;
}

interface SavedConversation {
  id: string;
  title: string;
  scopeType: "video" | "playlist" | "library";
  videoId?: string | null;
  playlistId?: string | null;
  updatedAt: string;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  sender: "assistant",
  text: "👋 Welcome to YouTube Lecture RAG! Ask any question about your indexed lectures or videos. Every answer is strictly grounded in the transcript, with clickable timestamps that jump to the exact second.",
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
  // Keep playlist scope tied to the active video so multi-playlist libraries
  // never mix videos in the scope picker or the retrieval filter.
  const activePlaylistId = useMemo(() => {
    const fromActive = playlistVideos.find((v) => v.video_id === activeVideoId)?.playlist_id;
    if (fromActive && fromActive !== "standalone") return fromActive;
  }, [playlistVideos, activeVideoId]);
  const hasActualPlaylist = Boolean(activePlaylistId);
  const scopeVideos = useMemo(
    () => playlistVideos.filter((video) => activePlaylistId
      ? video.playlist_id === activePlaylistId
      : !video.playlist_id || video.playlist_id === "standalone"),
    [playlistVideos, activePlaylistId],
  );

  // Compute resolved initial scope
  const resolvedDefault = useMemo(() => {
    if (initialScope === "all") {
      return hasActualPlaylist ? "all" : (activeVideoId || scopeVideos[0]?.video_id || "all");
    }
    return initialScope || (hasActualPlaylist ? "all" : (activeVideoId || scopeVideos[0]?.video_id || "all"));
  }, [initialScope, hasActualPlaylist, activeVideoId, scopeVideos]);

  const [selectedScope, setSelectedScope] = useState<string>(resolvedDefault);

  // Synchronize when initialScope or activeVideoId changes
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

  // When activeVideoId changes in studio, switch scope to that video unless explicitly searching all in playlist
  useEffect(() => {
    if (activeVideoId) {
      if (!hasActualPlaylist || selectedScope !== "all") {
        setSelectedScope(activeVideoId);
      }
    }
  }, [activeVideoId, hasActualPlaylist]);

  // Ensure current effective scope matches what's rendered in DOM
  const effectiveScope = useMemo(() => {
    if (selectedScope === "all") {
      return hasActualPlaylist ? "all" : (activeVideoId || scopeVideos[0]?.video_id || "");
    }
    const exists = scopeVideos.some((v) => v.video_id === selectedScope);
    if (exists) return selectedScope;
    return activeVideoId || scopeVideos[0]?.video_id || (hasActualPlaylist ? "all" : "");
  }, [selectedScope, hasActualPlaylist, activeVideoId, scopeVideos]);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [conversationsList, setConversationsList] = useState<SavedConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [inputQuestion, setInputQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations");
      if (!res.ok) return;
      const data = (await res.json()) as { conversations?: SavedConversation[] };
      if (Array.isArray(data.conversations)) {
        setConversationsList(data.conversations);
      }
    } catch {
      // Offline or unauthenticated
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const handleSelectConversation = async (convId: string) => {
    if (!convId) {
      setActiveConversationId(null);
      setMessages([WELCOME_MESSAGE]);
      return;
    }
    setActiveConversationId(convId);
    try {
      const res = await fetch(`/api/conversations/${encodeURIComponent(convId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        messages?: {
          id: string;
          role: "user" | "assistant";
          content: string;
          citations?: Citation[];
          grounded?: boolean | null;
          refused?: boolean | null;
          provider?: string | null;
          model?: string | null;
        }[];
      };
      const loaded: ChatMessage[] = (data.messages || []).map((m) => ({
        id: m.id,
        sender: m.role,
        text: m.content,
        citations: m.citations || [],
        grounded: m.grounded ?? undefined,
        refused: m.refused ?? undefined,
        provider: m.provider ?? undefined,
        model: m.model ?? undefined,
      }));
      setMessages(loaded.length > 0 ? loaded : [WELCOME_MESSAGE]);
    } catch {
      // Keep current messages on transient error
    }
  };

  const handleDeleteConversation = async () => {
    if (!activeConversationId) return;
    try {
      const res = await fetch(`/api/conversations/${encodeURIComponent(activeConversationId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setConversationsList((prev) => prev.filter((c) => c.id !== activeConversationId));
        setActiveConversationId(null);
        setMessages([WELCOME_MESSAGE]);
      }
    } catch {
      // Ignore transient delete errors
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSubmitting]);

  const handleSend = async (customQuestion?: string) => {
    const q = customQuestion || inputQuestion;
    if (!q.trim() || isSubmitting) return;

    const cleanQuestion = q.trim();
    const userMsgId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: "user",
      text: cleanQuestion,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuestion("");
    setIsSubmitting(true);

    try {
      const requestPayload: Record<string, any> = {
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

      const response = await apiFetch(
        "/api/chat",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestPayload),
        },
        apiBaseUrl,
      );

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.detail || `Server returned status ${response.status}`);
      }

      const data = await response.json();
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

      // Persist thread & turn in Neon Postgres
      try {
        let convId = activeConversationId;
        if (!convId) {
          const createRes = await fetch("/api/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: cleanQuestion.slice(0, 80),
              scopeType: requestPayload.video_id
                ? "video"
                : requestPayload.playlist_id
                  ? "playlist"
                  : "library",
              videoId: requestPayload.video_id ?? null,
              playlistId: requestPayload.playlist_id ?? null,
            }),
          });
          if (createRes.ok) {
            const createdData = (await createRes.json()) as { conversation?: SavedConversation };
            if (createdData.conversation) {
              convId = createdData.conversation.id;
              setActiveConversationId(convId);
              setConversationsList((prev) => [createdData.conversation!, ...prev]);
            }
          }
        }
        if (convId) {
          await fetch(`/api/conversations/${encodeURIComponent(convId)}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              items: [
                { role: "user", content: cleanQuestion },
                {
                  role: "assistant",
                  content: assistantMsg.text,
                  citations: assistantMsg.citations || [],
                  grounded: assistantMsg.grounded,
                  refused: assistantMsg.refused,
                  provider: assistantMsg.provider,
                  model: assistantMsg.model,
                },
              ],
            }),
          });
        }
      } catch {
        // Persistence errors do not block showing the grounded response
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: "assistant",
          text: `⚠️ ${err?.message || `Could not reach the API backend at ${apiBaseUrl}.`}`,
          grounded: false,
        },
      ]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const samplePrompts = [
    "What is this lecture about?",
    "Explain the core algorithm step-by-step",
    "Where is the time complexity discussed?",
  ];

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.headerTitleWrapper}>
          <div style={styles.chatIcon}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <div>
            <h2 style={styles.headerTitle}>Grounded Lecture Q&A</h2>
            <p style={styles.headerSubtitle}>Transcript-grounded answers • Timestamp citations</p>
          </div>
        </div>

        {/* Video Query Scope Selector (Entire Playlist vs Selected Video) */}
        <div style={styles.scopeSelectorContainer}>
          <label style={styles.scopeLabel}>Search Scope:</label>
          <select
            value={effectiveScope}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedScope(val);
              if (val && val !== "all") {
              const target = scopeVideos.find((v) => v.video_id === val);
                onSelectVideo?.(val, target?.title || `Video ${val}`);
              }
            }}
            style={styles.scopeSelect}
          >
            {hasActualPlaylist && (
              <option value="all">📚 Entire Playlist (All Lectures)</option>
            )}
            {scopeVideos.map((v) => (
              <option key={v.video_id} value={v.video_id}>
                🎬 {v.title ? (v.title.length > 40 ? v.title.slice(0, 38) + "..." : v.title) : v.video_id}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={styles.threadBar}>
        <select
          aria-label="Saved chat conversations"
          value={activeConversationId || ""}
          onChange={(e) => void handleSelectConversation(e.target.value)}
          style={styles.threadSelect}
        >
          <option value="">✨ New Conversation</option>
          {conversationsList.map((conv) => (
            <option key={conv.id} value={conv.id}>
              💬 {conv.title}
            </option>
          ))}
        </select>
        <div style={styles.threadActions}>
          <button
            type="button"
            style={styles.threadBtn}
            onClick={() => void handleSelectConversation("")}
          >
            + New
          </button>
          {activeConversationId && (
            <button
              type="button"
              style={styles.threadDeleteBtn}
              onClick={() => void handleDeleteConversation()}
            >
              Delete
            </button>
          )}
        </div>
      </div>

      <div style={styles.messageList}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              ...styles.messageRow,
              justifyContent: msg.sender === "user" ? "flex-end" : "flex-start",
            }}
          >
            <div
              style={{
                ...styles.messageBubble,
                ...(msg.sender === "user" ? styles.userBubble : styles.assistantBubble),
              }}
            >
              {msg.refused && (
                <div style={styles.refusalBadge}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span>Anti-Hallucination Guardrail Active: Topic Not In Lectures</span>
                </div>
              )}

              <p style={styles.messageText}>{msg.text}</p>

              {msg.citations && msg.citations.length > 0 && (
                <div style={styles.citationSection}>
                  <div style={styles.citationHeader}>
                    <span>TRANSCRIPT CITATIONS (Click to Jump In-Page):</span>
                  </div>
                  <div style={styles.citationGrid}>
                    {msg.citations.map((c) => (
                      <button
                        key={`${c.video_id}-${c.citation_index}`}
                        style={styles.citationCard}
                        onClick={() => onSeek(c.video_id, c.start_sec, c.video_title)}
                        title={`Click to jump to ${c.timestamp} in video player`}
                      >
                        <div style={styles.citationCardTop}>
                          <span style={styles.citationIndexBadge}>[{c.citation_index}]</span>
                          <span style={styles.timestampBadge}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polygon points="5 3 19 12 5 21 5 3" fill="currentColor" />
                            </svg>
                            {c.timestamp}
                          </span>
                          <span style={styles.leadInTag}>-5s lead-in</span>
                        </div>
                        <div style={styles.citationVideoTitle}>{c.video_title}</div>
                        {c.preview && <div style={styles.citationPreview}>&ldquo;{c.preview}...&rdquo;</div>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {isSubmitting && (
          <div style={styles.loadingRow}>
            <div style={styles.loadingBubble}>
              <div style={styles.typingDot} />
              <div style={{ ...styles.typingDot, animationDelay: "0.2s" }} />
              <div style={{ ...styles.typingDot, animationDelay: "0.4s" }} />
              <span style={styles.loadingText}>Searching vector embeddings & checking guardrails...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div style={styles.inputArea}>
        <div style={styles.sampleChipsContainer}>
          <span style={styles.sampleLabel}>Suggested:</span>
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              style={styles.sampleChip}
              onClick={() => handleSend(p)}
              disabled={isSubmitting}
            >
              {p}
            </button>
          ))}
        </div>

        <div style={styles.inputForm}>
          <input
            id="chat-input"
            type="text"
            style={styles.chatInput}
            placeholder="Ask a question about the lectures... (e.g. 'What was explained about tabulation?')"
            value={inputQuestion}
            onChange={(e) => setInputQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            disabled={isSubmitting}
          />
          <button
            id="chat-submit-button"
            style={{
              ...styles.sendButton,
              opacity: isSubmitting || !inputQuestion.trim() ? 0.6 : 1,
            }}
            disabled={isSubmitting || !inputQuestion.trim()}
            onClick={() => handleSend()}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    background: "var(--bg-card)",
    borderRadius: "var(--radius-lg)",
    border: "1px solid var(--border-subtle)",
    overflow: "hidden",
    boxShadow: "var(--shadow-md)",
    backdropFilter: "blur(16px)",
  },
  header: {
    padding: "14px 18px",
    borderBottom: "1px solid var(--border-subtle)",
    background: "var(--surface-subtle)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
  },
  headerTitleWrapper: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  scopeSelectorContainer: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  scopeLabel: {
    fontSize: "0.72rem",
    color: "var(--text-dim)",
    fontWeight: 600,
  },
  scopeSelect: {
    background: "var(--bg-surface)",
    color: "var(--text-main)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "8px",
    padding: "5px 10px",
    fontSize: "0.78rem",
    outline: "none",
    maxWidth: "240px",
    cursor: "pointer",
  },
  threadBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    padding: "8px 18px",
    borderBottom: "1px solid var(--border-subtle)",
    background: "var(--bg-card)",
  },
  threadSelect: {
    flex: 1,
    minWidth: 0,
    background: "var(--bg-surface)",
    color: "var(--text-main)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "8px",
    padding: "5px 10px",
    fontSize: "0.76rem",
    outline: "none",
    cursor: "pointer",
  },
  threadActions: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  threadBtn: {
    padding: "5px 10px",
    borderRadius: "8px",
    border: "1px solid var(--border-subtle)",
    color: "var(--text-muted)",
    fontSize: "0.74rem",
    fontWeight: 600,
  },
  threadDeleteBtn: {
    padding: "5px 10px",
    borderRadius: "8px",
    border: "1px solid var(--danger-border)",
    color: "var(--danger-text)",
    fontSize: "0.74rem",
    fontWeight: 600,
  },
  chatIcon: {
    width: "32px",
    height: "32px",
    borderRadius: "10px",
    background: "var(--accent-soft)",
    border: "1px solid var(--accent-border)",
    color: "var(--primary)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: "0.95rem",
    fontWeight: 700,
    color: "var(--text-main)",
  },
  headerSubtitle: {
    fontSize: "0.75rem",
    color: "var(--text-muted)",
  },
  messageList: {
    flex: 1,
    overflowY: "auto",
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    maxHeight: "560px",
    minHeight: "400px",
  },
  messageRow: {
    display: "flex",
    width: "100%",
  },
  messageBubble: {
    maxWidth: "88%",
    borderRadius: "var(--radius-lg)",
    padding: "14px 18px",
    fontSize: "0.9rem",
    lineHeight: 1.6,
  },
  userBubble: {
    background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)",
    color: "#fff",
    borderBottomRightRadius: "4px",
    boxShadow: "0 4px 12px var(--primary-glow)",
  },
  assistantBubble: {
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    color: "var(--text-main)",
    borderBottomLeftRadius: "4px",
    boxShadow: "var(--shadow-sm)",
  },
  messageText: {
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  refusalBadge: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "6px 12px",
    marginBottom: "10px",
    background: "var(--warning-bg)",
    border: "1px solid var(--warning-border)",
    borderRadius: "8px",
    color: "var(--warning-text)",
    fontSize: "0.76rem",
    fontWeight: 600,
  },
  citationSection: {
    marginTop: "14px",
    paddingTop: "12px",
    borderTop: "1px solid var(--border-subtle)",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  citationHeader: {
    fontSize: "0.72rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    color: "var(--text-dim)",
  },
  citationGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  citationCard: {
    textAlign: "left",
    background: "var(--surface-subtle)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "10px",
    padding: "10px 12px",
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    transition: "background 0.2s, border-color 0.2s, transform 0.15s",
  },
  citationCardTop: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },
  citationIndexBadge: {
    fontSize: "0.75rem",
    fontWeight: 700,
    color: "var(--primary)",
  },
  timestampBadge: {
    fontSize: "0.76rem",
    fontWeight: 700,
    background: "var(--accent-yt)",
    color: "#fff",
    padding: "2px 8px",
    borderRadius: "var(--radius-full)",
    display: "flex",
    alignItems: "center",
    gap: "4px",
    boxShadow: "0 2px 6px var(--accent-yt-glow)",
  },
  leadInTag: {
    fontSize: "0.7rem",
    color: "var(--text-dim)",
    background: "var(--bg-card)",
    border: "1px solid var(--border-subtle)",
    padding: "2px 6px",
    borderRadius: "6px",
  },
  citationVideoTitle: {
    fontSize: "0.82rem",
    fontWeight: 600,
    color: "var(--text-main)",
  },
  citationPreview: {
    fontSize: "0.75rem",
    color: "var(--text-muted)",
    fontStyle: "italic",
    lineHeight: 1.3,
  },
  loadingRow: {
    display: "flex",
  },
  loadingBubble: {
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "var(--radius-lg)",
    padding: "12px 16px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  typingDot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "var(--primary)",
    animation: "liveDot 1.4s infinite ease-in-out",
  },
  loadingText: {
    fontSize: "0.78rem",
    color: "var(--text-muted)",
  },
  inputArea: {
    padding: "16px 20px",
    borderTop: "1px solid var(--border-subtle)",
    background: "var(--surface-subtle)",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  sampleChipsContainer: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    flexWrap: "wrap",
    fontSize: "0.75rem",
  },
  sampleLabel: {
    color: "var(--text-dim)",
  },
  sampleChip: {
    background: "var(--bg-card)",
    border: "1px solid var(--border-subtle)",
    color: "var(--text-muted)",
    padding: "3px 10px",
    borderRadius: "9999px",
    fontSize: "0.74rem",
    transition: "background 0.2s, color 0.2s",
  },
  inputForm: {
    display: "flex",
    gap: "10px",
  },
  chatInput: {
    flex: 1,
    padding: "12px 16px",
    background: "var(--bg-deep)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "var(--radius-md)",
    color: "var(--text-main)",
    fontSize: "0.88rem",
    outline: "none",
  },
  sendButton: {
    width: "44px",
    height: "44px",
    borderRadius: "var(--radius-md)",
    background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 2px 10px var(--primary-glow)",
  },
};
