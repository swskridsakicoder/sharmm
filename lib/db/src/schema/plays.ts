import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

import { usersTable } from "./auth";
import { tracksTable } from "./tracks";

/**
 * Qualified listening events. A row is written only when a listener has
 * actually listened (>= 30s or >= 50% of the track), never on a click.
 * This is the source of truth for artist analytics.
 */
export const trackPlaysTable = pgTable(
  "track_plays",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    trackId: varchar("track_id")
      .notNull()
      .references(() => tracksTable.id, { onDelete: "cascade" }),
    userId: varchar("user_id").references(() => usersTable.id, {
      onDelete: "set null",
    }),
    /** Anonymous browser session id, used to count unique listeners. */
    sessionId: varchar("session_id", { length: 64 }).notNull(),
    listenedSeconds: integer("listened_seconds").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("track_plays_session_track_unique").on(
      table.sessionId,
      table.trackId,
    ),
    index("track_plays_track_created_idx").on(table.trackId, table.createdAt),
    index("track_plays_user_created_idx").on(table.userId, table.createdAt),
  ],
);

export type TrackPlay = typeof trackPlaysTable.$inferSelect;
export type InsertTrackPlay = typeof trackPlaysTable.$inferInsert;
