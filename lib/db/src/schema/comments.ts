import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

import { usersTable } from "./auth";
import { tracksTable } from "./tracks";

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
    /** Optional timestamp in the track where the reaction applies. */
    timestampSeconds: integer("timestamp_seconds"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("track_comments_track_created_at_idx").on(
      table.trackId,
      table.createdAt,
    ),
    index("track_comments_user_idx").on(table.userId),
  ],
);

export type TrackComment = typeof trackCommentsTable.$inferSelect;
export type InsertTrackComment = typeof trackCommentsTable.$inferInsert;
