import { auth } from "@repo/auth/server";
import { conversations, db, desc, eq } from "@repo/db";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, session.user.id))
    .orderBy(desc(conversations.updatedAt))
    .limit(50);

  return NextResponse.json({ conversations: rows });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    title?: string;
    scopeType?: "video" | "playlist" | "library";
    videoId?: string | null;
    playlistId?: string | null;
  };

  const title = (body.title || "New Lecture Chat").trim().slice(0, 120) || "New Lecture Chat";
  const scopeType =
    body.scopeType === "video" || body.scopeType === "playlist" || body.scopeType === "library"
      ? body.scopeType
      : body.videoId
        ? "video"
        : body.playlistId
          ? "playlist"
          : "library";

  const [created] = await db
    .insert(conversations)
    .values({
      userId: session.user.id,
      title,
      scopeType,
      videoId: body.videoId || null,
      playlistId: body.playlistId || null,
    })
    .returning();

  return NextResponse.json({ conversation: created }, { status: 201 });
}
