import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/server/actions";
import { appendConversationMessages } from "@/modules/chat/server/actions";
import type { AppendMessageInput } from "@/modules/chat/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    items?: AppendMessageInput[];
  };
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "No messages provided" }, { status: 400 });
  }

  const inserted = await appendConversationMessages(session.user.id, id, items);
  if (!inserted) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  return NextResponse.json({ messages: inserted }, { status: 201 });
}
