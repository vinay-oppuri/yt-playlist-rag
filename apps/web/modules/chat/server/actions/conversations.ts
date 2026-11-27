import { and, asc, conversations, db, desc, eq, messages, type StoredCitation } from "@repo/db";

export interface CreateConversationInput {
  title?: string;
  scopeType?: "video" | "playlist" | "library";
  videoId?: string | null;
  playlistId?: string | null;
}

export interface AppendMessageInput {
  role: "user" | "assistant";
  content: string;
  citations?: StoredCitation[];
  grounded?: boolean;
  refused?: boolean;
  provider?: string;
  model?: string;
}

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
