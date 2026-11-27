import { auth } from "@repo/auth/server";
import { and, db, desc, eq, userSources } from "@repo/db";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sources = await db
    .select()
    .from(userSources)
    .where(eq(userSources.userId, session.user.id))
    .orderBy(desc(userSources.createdAt));

  return NextResponse.json({ sources });
}

export async function DELETE(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const youtubeId = searchParams.get("youtubeId")?.trim();
  const sourceId = searchParams.get("id")?.trim();

  if (!youtubeId && !sourceId) {
    return NextResponse.json({ error: "Provide id or youtubeId" }, { status: 400 });
  }

  const condition = sourceId
    ? and(eq(userSources.id, sourceId), eq(userSources.userId, session.user.id))
    : and(eq(userSources.youtubeId, youtubeId!), eq(userSources.userId, session.user.id));

  const deleted = await db
    .delete(userSources)
    .where(condition)
    .returning({ id: userSources.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
