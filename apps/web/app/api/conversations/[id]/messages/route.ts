import { auth } from "@repo/auth/server";
import { and, conversations, db, eq, messages, type StoredCitation } from "@repo/db";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

interface IncomingMessageInput {
  role: "user" | "assistant";
  content: string;
  citations?: StoredCitation[];
  grounded?: boolean;
  refused?: boolean;
  provider?: string;
  model?: string;
}

export async function POST(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, session.user.id)))
    .limit(1);

  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    items?: IncomingMessageInput[];
  };
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "No messages provided" }, { status: 400 });
  }

  const inserted = await db
    .insert(messages)
    .values(
      items.map((item) => ({
        conversationId: id,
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
    .where(eq(conversations.id, id));

  return NextResponse.json({ messages: inserted }, { status: 201 });
}
