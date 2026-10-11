import { sql } from "drizzle-orm";
import {
  integer,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

import { usersTable } from "./auth";

export const mediaUploadsTable = pgTable("media_uploads", {
  objectPath: text("object_path").primaryKey(),
  ownerId: varchar("owner_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  contentType: varchar("content_type", { length: 100 }).notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});

export type MediaUpload = typeof mediaUploadsTable.$inferSelect;
export type InsertMediaUpload = typeof mediaUploadsTable.$inferInsert;
