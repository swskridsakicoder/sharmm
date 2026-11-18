import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

import { artistsTable } from "./artists";
import { usersTable } from "./auth";
import { tracksTable } from "./tracks";

export const trackFavoritesTable = pgTable(
  "track_favorites",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    trackId: varchar("track_id")
      .notNull()
      .references(() => tracksTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("track_favorites_user_track_unique").on(
      table.userId,
      table.trackId,
    ),
    index("track_favorites_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
  ],
);

export const listeningHistoryTable = pgTable(
  "listening_history",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    trackId: varchar("track_id")
      .notNull()
      .references(() => tracksTable.id, { onDelete: "cascade" }),
    playedAt: timestamp("played_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("listening_history_user_played_at_idx").on(
      table.userId,
      table.playedAt,
    ),
  ],
);

export const playlistsTable = pgTable(
  "playlists",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    ownerId: varchar("owner_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("playlists_owner_idx").on(table.ownerId)],
);

export const playlistItemsTable = pgTable(
  "playlist_items",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    playlistId: varchar("playlist_id")
      .notNull()
      .references(() => playlistsTable.id, { onDelete: "cascade" }),
    trackId: varchar("track_id")
      .notNull()
      .references(() => tracksTable.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("playlist_items_playlist_track_unique").on(
      table.playlistId,
      table.trackId,
    ),
    index("playlist_items_playlist_position_idx").on(
      table.playlistId,
      table.position,
    ),
  ],
);

export const artistFollowsTable = pgTable(
  "artist_follows",
  {
    id: varchar("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    artistId: varchar("artist_id")
      .notNull()
      .references(() => artistsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("artist_follows_user_artist_unique").on(
      table.userId,
      table.artistId,
    ),
    index("artist_follows_artist_idx").on(table.artistId),
  ],
);
