"use server";

import { and, db, desc, eq, userSources } from "@repo/db";
import type { ServerActionResult } from "@/lib/server-api";
import { getServerSession } from "@/modules/auth/server/actions";
import type { SavedSource } from "../types";

export async function listUserSources(userId: string) {
  return db
    .select()
    .from(userSources)
    .where(eq(userSources.userId, userId))
    .orderBy(desc(userSources.createdAt));
}

export async function deleteUserSource(
  userId: string,
  selector: { id?: string; youtubeId?: string },
) {
  const condition = selector.id
    ? and(eq(userSources.id, selector.id), eq(userSources.userId, userId))
    : and(eq(userSources.youtubeId, selector.youtubeId!), eq(userSources.userId, userId));

  const deleted = await db
    .delete(userSources)
    .where(condition)
    .returning({ id: userSources.id });

  return deleted.length > 0;
}

export async function listSourcesAction(): Promise<ServerActionResult<SavedSource[]>> {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return { ok: false, error: "Please sign in to view your saved library." };
    }

    const rows = await listUserSources(session.user.id);
    const sources: SavedSource[] = rows.map((row) => ({
      id: row.id,
      sourceType: row.sourceType as "video" | "playlist",
      youtubeId: row.youtubeId,
      playlistId: row.playlistId,
      sourceUrl: row.sourceUrl,
      title: row.title,
      createdAt: row.createdAt.toISOString(),
    }));
    return { ok: true, data: sources };
  } catch {
    return { ok: false, error: "Unable to load your saved sources right now." };
  }
}

export async function deleteSourceAction(sourceId: string): Promise<ServerActionResult<boolean>> {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return { ok: false, error: "Unauthorized" };
    }

    const deleted = await deleteUserSource(session.user.id, { id: sourceId });
    if (!deleted) {
      return { ok: false, error: "Source not found." };
    }
    return { ok: true, data: true };
  } catch {
    return { ok: false, error: "Could not remove that source. Please try again." };
  }
}
