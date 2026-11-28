"use server";

import { and, asc, conversations, db, desc, eq, messages } from "@repo/db";
import { extractApiError, serverApiFetch, type ServerActionResult } from "@/lib/server-api";
import { getServerSession } from "@/modules/auth/server/actions";
import type {
  AppendMessageInput,
  ChatMessage,
  ChatRequestPayload,
  ChatResponsePayload,
  Citation,
  CreateConversationInput,
  SavedConversation,
} from "../types";

export async function listUserConversations(userId: string) {
  return db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt))
    .limit(50);
}

export async function createUserConversation(userId: string, input: CreateConversationInput) {
  const title = (input.title || "New Lecture Chat").trim().slice(0, 120) || "New Lecture Chat";
  const scopeType =
    input.scopeType === "video" || input.scopeType === "playlist" || input.scopeType === "library"
      ? input.scopeType
      : input.videoId
        ? "video"
        : input.playlistId
          ? "playlist"
          : "library";

  const [created] = await db
    .insert(conversations)
    .values({
      userId,
      title,
      scopeType,
      videoId: input.videoId || null,
      playlistId: input.playlistId || null,
    })
    .returning();

  return created;
}

export async function getUserConversationWithMessages(userId: string, conversationId: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .limit(1);

  if (!conversation) {
    return null;
  }

  const threadMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt));

  return { conversation, messages: threadMessages };
}

export async function deleteUserConversation(userId: string, conversationId: string) {
  const deleted = await db
    .delete(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning({ id: conversations.id });

  return deleted.length > 0;
}

export async function appendConversationMessages(
  userId: string,
  conversationId: string,
  items: AppendMessageInput[],
) {
  const [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .limit(1);

  if (!conversation) {
    return null;
  }

  const inserted = await db
    .insert(messages)
    .values(
      items.map((item) => ({
        conversationId,
        role: item.role,
        content: item.content,
        citations: item.citations ?? [],
        grounded: item.grounded ?? null,
        refused: item.refused ?? null,
        provider: item.provider ?? null,
        model: item.model ?? null,
      })),
    )
    .returning();

  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, conversationId));

  return inserted;
}

export async function listConversationsAction(): Promise<SavedConversation[]> {
  const session = await getServerSession();
  if (!session?.user) return [];

  const rows = await listUserConversations(session.user.id);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    scopeType: row.scopeType as SavedConversation["scopeType"],
    videoId: row.videoId,
    playlistId: row.playlistId,
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function getConversationMessagesAction(
  conversationId: string,
): Promise<ChatMessage[]> {
  const session = await getServerSession();
  if (!session?.user) return [];

  const result = await getUserConversationWithMessages(session.user.id, conversationId);
  if (!result) return [];

  return result.messages.map((item) => ({
    id: item.id,
    sender: item.role as "user" | "assistant",
    text: item.content,
    citations: (item.citations || []) as Citation[],
    grounded: item.grounded ?? undefined,
    refused: item.refused ?? undefined,
    provider: item.provider ?? undefined,
    model: item.model ?? undefined,
  }));
}

export async function createConversationAction(
  input: CreateConversationInput,
): Promise<SavedConversation | null> {
  const session = await getServerSession();
  if (!session?.user) return null;

  const created = await createUserConversation(session.user.id, input);
  if (!created) return null;

  return {
    id: created.id,
    title: created.title,
    scopeType: created.scopeType as SavedConversation["scopeType"],
    videoId: created.videoId,
    playlistId: created.playlistId,
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function deleteConversationAction(conversationId: string): Promise<boolean> {
  const session = await getServerSession();
  if (!session?.user) return false;

  return deleteUserConversation(session.user.id, conversationId);
}

export async function appendConversationMessagesAction(
  conversationId: string,
  items: AppendMessageInput[],
): Promise<boolean> {
  const session = await getServerSession();
  if (!session?.user || items.length === 0) return false;

  const inserted = await appendConversationMessages(session.user.id, conversationId, items);
  return Boolean(inserted);
}

export async function askGroundedChatAction(
  payload: ChatRequestPayload,
  apiBaseUrl?: string,
): Promise<ServerActionResult<ChatResponsePayload>> {
  try {
    const response = await serverApiFetch(
      "/api/chat",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      apiBaseUrl,
    );

    if (!response.ok) {
      return {
        ok: false,
        error: await extractApiError(response, "Server returned an error"),
      };
    }

    const data = (await response.json()) as ChatResponsePayload;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not reach the API backend.",
    };
  }
}
