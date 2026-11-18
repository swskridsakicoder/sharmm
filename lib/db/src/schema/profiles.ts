import { index, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

import { usersTable } from "./auth";

export const profilesTable = pgTable(
  "profiles",
  {
    userId: varchar("user_id")
      .primaryKey()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    handle: varchar("handle", { length: 30 }).notNull().unique(),
    displayName: varchar("display_name", { length: 80 }).notNull(),
    bio: text("bio"),
    avatarPath: text("avatar_path"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("profiles_handle_idx").on(table.handle)],
);

export type Profile = typeof profilesTable.$inferSelect;
export type InsertProfile = typeof profilesTable.$inferInsert;
