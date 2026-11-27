import { and, db, desc, eq, userSources } from "@repo/db";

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
