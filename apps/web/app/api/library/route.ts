import { NextResponse } from "next/server";
import { getServerSession } from "@/modules/auth/server/actions/session";
import { deleteUserSource, listUserSources } from "@/modules/settings/server/actions/library";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sources = await listUserSources(session.user.id);
  return NextResponse.json({ sources });
}

export async function DELETE(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const youtubeId = searchParams.get("youtubeId")?.trim();
  const sourceId = searchParams.get("id")?.trim();

  if (!youtubeId && !sourceId) {
    return NextResponse.json({ error: "Provide id or youtubeId" }, { status: 400 });
  }

  const deleted = await deleteUserSource(session.user.id, {
    id: sourceId,
    youtubeId,
  });
  if (!deleted) {
    return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
