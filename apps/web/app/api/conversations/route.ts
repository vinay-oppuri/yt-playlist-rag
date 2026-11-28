import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/server/actions";
import {
  createUserConversation,
  listUserConversations,
} from "@/modules/chat/server/actions";
import type { CreateConversationInput } from "@/modules/chat/types";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await listUserConversations(session.user.id);
  return NextResponse.json({ conversations: rows });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as CreateConversationInput;
  const created = await createUserConversation(session.user.id, body);
  return NextResponse.json({ conversation: created }, { status: 201 });
}
