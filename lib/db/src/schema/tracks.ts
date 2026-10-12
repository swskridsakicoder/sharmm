import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

import { artistsTable } from "./artists";

export const tracksTable = pgTable(
  "tracks",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    artistId: varchar("artist_id")
      .notNull()
      .references(() => artistsTable.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    audioPath: text("audio_path").notNull(),
    coverPath: text("cover_path"),
    durationSeconds: integer("duration_seconds"),
    albumTitle: varchar("album_title", { length: 160 }),
    genre: varchar("genre", { length: 60 }),
    lyrics: text("lyrics"),
    tags: jsonb("tags").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    publishedAt: timestamp("published_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    playCount: integer("play_count").notNull().default(0),
    likeCount: integer("like_count").notNull().default(0),
  },
  (table) => [
    index("tracks_published_at_idx").on(table.publishedAt),
    index("tracks_genre_idx").on(table.genre),
    index("tracks_play_count_idx").on(table.playCount),
  ],
);

export type Track = typeof tracksTable.$inferSelect;
export type InsertTrack = typeof tracksTable.$inferInsert;
