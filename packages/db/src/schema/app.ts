import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export interface StoredCitation {
  citation_index: number;
  video_title: string;
  timestamp: string;
  start_sec: number;
  video_id: string;
  video_url: string;
  score: number;
  preview: string;
}

export const userSources = pgTable(
  "user_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sourceType: text("source_type").$type<"video" | "playlist">().notNull(),
    youtubeId: text("youtube_id").notNull(),
    playlistId: text("playlist_id"),
    sourceUrl: text("source_url").notNull(),
    title: text("title"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_sources_user_type_yt_uidx").on(
      table.userId,
      table.sourceType,
      table.youtubeId,
    ),
    index("user_sources_user_created_idx").on(table.userId, table.createdAt),
    index("user_sources_user_playlist_idx").on(table.userId, table.playlistId),
  ],
);

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    scopeType: text("scope_type").$type<"video" | "playlist" | "library">().notNull(),
    videoId: text("video_id"),
    playlistId: text("playlist_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("conversations_user_updated_idx").on(table.userId, table.updatedAt)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: text("role").$type<"user" | "assistant">().notNull(),
    content: text("content").notNull(),
    citations: jsonb("citations").$type<StoredCitation[]>().default([]).notNull(),
    grounded: boolean("grounded"),
    refused: boolean("refused"),
    provider: text("provider"),
    model: text("model"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("messages_conversation_created_idx").on(table.conversationId, table.createdAt)],
);

export const ingestionJobs = pgTable(
  "ingestion_jobs",
  {
    jobId: text("job_id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    playlistId: text("playlist_id"),
    playlistTitle: text("playlist_title"),
    collectionName: text("collection_name").notNull(),
    videosCollection: text("videos_collection").notNull(),
    targetWords: integer("target_words").notNull(),
    overlapWords: integer("overlap_words").notNull(),
    status: text("status").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("ingestion_jobs_status_created_idx").on(table.status, table.createdAt),
    index("ingestion_jobs_user_created_idx").on(table.userId, table.createdAt),
  ],
);

export const ingestionItems = pgTable(
  "ingestion_items",
  {
    jobId: text("job_id")
      .notNull()
      .references(() => ingestionJobs.jobId, { onDelete: "cascade" }),
    videoId: text("video_id").notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    playlistIndex: integer("playlist_index"),
    status: text("status").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    chunks: integer("chunks").default(0).notNull(),
    error: text("error"),
    claimedBy: text("claimed_by"),
    leaseExpiresAt: doublePrecision("lease_expires_at"),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.jobId, table.videoId] }),
    index("ingestion_items_queue_idx").on(table.status, table.jobId, table.playlistIndex),
  ],
);

export const ingestionControl = pgTable("ingestion_control", {
  controlId: integer("control_id").primaryKey(),
  paused: boolean("paused").default(false).notNull(),
});
