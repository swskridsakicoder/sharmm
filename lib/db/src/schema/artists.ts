import { sql } from "drizzle-orm";
import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

import { usersTable } from "./auth";

export const artistsTable = pgTable(
  "artists",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    bio: text("bio"),
    avatarPath: text("avatar_path"),
    bannerPath: text("banner_path"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("artists_user_id_unique").on(table.userId),
    uniqueIndex("artists_slug_unique").on(table.slug),
    index("artists_created_at_idx").on(table.createdAt),
  ],
);

export type Artist = typeof artistsTable.$inferSelect;
export type InsertArtist = typeof artistsTable.$inferInsert;
