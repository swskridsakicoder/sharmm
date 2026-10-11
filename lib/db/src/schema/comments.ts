import { sql } from "drizzle-orm";
import {
  index,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

import { tracksTable } from "./tracks";
import { usersTable } from "./auth";

export const trackCommentsTable = pgTable(
  "track_comments",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    trackId: varchar("track_id")
      .notNull()
      .references(() => tracksTable.id, { onDelete: "cascade" }),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    body: varchar("body", { length: 1000 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("track_comments_track_created_at_idx").on(table.trackId, table.createdAt)],
);

export type TrackComment = typeof trackCommentsTable.$inferSelect;
export type InsertTrackComment = typeof trackCommentsTable.$inferInsert;
