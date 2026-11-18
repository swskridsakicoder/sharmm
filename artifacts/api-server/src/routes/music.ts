import { randomUUID } from "node:crypto";

import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import {
  artistFollowsTable,
  artistsTable,
  db,
  listeningHistoryTable,
  mediaUploadsTable,
  playlistItemsTable,
  playlistsTable,
  profilesTable,
  trackCommentsTable,
  trackFavoritesTable,
  trackPlaysTable,
  tracksTable,
  usersTable,
} from "@workspace/db";

import { requireUser, routeParam } from "../lib/http";
import { clientKey } from "../lib/rateLimit";
import { deleteObject } from "../lib/storage";

const router: IRouter = Router();

const playLimiter = rateLimit({
  windowMs: 60_000,
  limit: 240,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: clientKey,
});
const commentLimiter = rateLimit({
  windowMs: 60_000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: clientKey,
});

// ---------------------------------------------------------------------------
// Shared selections / serializers
// ---------------------------------------------------------------------------

const trackSummaryColumns = {
  id: tracksTable.id,
  title: tracksTable.title,
  artistId: artistsTable.id,
  artistName: artistsTable.name,
  artistSlug: artistsTable.slug,
  audioPath: tracksTable.audioPath,
  coverPath: tracksTable.coverPath,
  durationSeconds: tracksTable.durationSeconds,
  albumTitle: tracksTable.albumTitle,
  genre: tracksTable.genre,
  publishedAt: tracksTable.publishedAt,
  playCount: tracksTable.playCount,
  likeCount: tracksTable.likeCount,
  commentCount: tracksTable.commentCount,
};

const trackDetailColumns = {
  ...trackSummaryColumns,
  lyrics: tracksTable.lyrics,
  artistUserId: artistsTable.userId,
};

function trackSummaryQuery() {
  return db
    .select(trackSummaryColumns)
    .from(tracksTable)
    .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id));
}

function trackDetailQuery() {
  return db
    .select(trackDetailColumns)
    .from(tracksTable)
    .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id));
}

async function selectTracksByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await trackSummaryQuery().where(inArray(tracksTable.id, ids));
  const byId = new Map(rows.map((track) => [track.id, track]));
  return ids.flatMap((id) => {
    const track = byId.get(id);
    return track ? [track] : [];
  });
}

async function getArtistSummaries(where?: SQL, limit = 1000) {
  const rows = await db
    .select({
      id: artistsTable.id,
      userId: artistsTable.userId,
      name: artistsTable.name,
      slug: artistsTable.slug,
      bio: artistsTable.bio,
      avatarPath: artistsTable.avatarPath,
      bannerPath: artistsTable.bannerPath,
      createdAt: artistsTable.createdAt,
      followerCount: sql<number>`(select count(*) from ${artistFollowsTable} where "artist_follows"."artist_id" = "artists"."id")`,
      trackCount: sql<number>`(select count(*) from ${tracksTable} where "tracks"."artist_id" = "artists"."id")`,
      playCount: sql<number>`(select coalesce(sum("tracks"."play_count"), 0) from ${tracksTable} where "tracks"."artist_id" = "artists"."id")`,
    })
    .from(artistsTable)
    .where(where)
    .orderBy(desc(artistsTable.createdAt))
    .limit(limit);

  return rows.map((artist) => ({
    ...artist,
    followerCount: Number(artist.followerCount),
    trackCount: Number(artist.trackCount),
    playCount: Number(artist.playCount),
  }));
}

function playlistVisibility(userId?: string): SQL | undefined {
  return userId
    ? or(eq(playlistsTable.isPublic, true), eq(playlistsTable.ownerId, userId))
    : eq(playlistsTable.isPublic, true);
}

async function getPlaylistSummaries(
  userId?: string,
  search?: string,
  limit = 200,
  playlistId?: string,
) {
  const rows = await db
    .select({
      id: playlistsTable.id,
      ownerId: playlistsTable.ownerId,
      ownerName: sql<string>`coalesce(${profilesTable.displayName}, nullif(concat_ws(' ', ${usersTable.firstName}, ${usersTable.lastName}), ''), split_part(${usersTable.email}, '@', 1), 'Слушатель')`,
      name: playlistsTable.name,
      description: playlistsTable.description,
      isPublic: playlistsTable.isPublic,
      createdAt: playlistsTable.createdAt,
      updatedAt: playlistsTable.updatedAt,
      trackCount: sql<number>`(select count(*) from ${playlistItemsTable} where "playlist_items"."playlist_id" = "playlists"."id")`,
    })
    .from(playlistsTable)
    .innerJoin(usersTable, eq(playlistsTable.ownerId, usersTable.id))
    .leftJoin(profilesTable, eq(playlistsTable.ownerId, profilesTable.userId))
    .where(
      and(
        playlistVisibility(userId),
        playlistId ? eq(playlistsTable.id, playlistId) : undefined,
        search ? ilike(playlistsTable.name, `%${search}%`) : undefined,
      ),
    )
    .orderBy(desc(playlistsTable.updatedAt))
    .limit(limit);

  return rows.map((playlist) => ({
    ...playlist,
    trackCount: Number(playlist.trackCount),
  }));
}

function makeHandle(value: string): string {
  const normalized = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 22);
  return normalized.length >= 3 ? normalized : `user-${normalized || "new"}`;
}

function makeSlug(value: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh",
    з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
    п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts",
    ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu",
    я: "ya",
  };
  return value
    .toLowerCase()
    .split("")
    .map((char) => map[char] ?? char)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

async function uniqueSlug(name: string): Promise<string> {
  const base = makeSlug(name) || `artist-${randomUUID().slice(0, 6)}`;
  let candidate = base;
  for (let i = 2; i < 100; i++) {
    const [existing] = await db
      .select({ id: artistsTable.id })
      .from(artistsTable)
      .where(eq(artistsTable.slug, candidate))
      .limit(1);
    if (!existing) return candidate;
    candidate = `${base}-${i}`;
  }
  return `${base}-${randomUUID().slice(0, 6)}`;
}

async function ensureProfile(userId: string) {
  const [existing] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, userId))
    .limit(1);
  if (existing) return existing;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Новый слушатель";
  const base = makeHandle(user?.email?.split("@")[0] || `listener-${userId}`);
  const handle = `${base.slice(0, 23)}-${userId.slice(-5).toLowerCase()}`;

  await db
    .insert(profilesTable)
    .values({ userId, handle, displayName })
    .onConflictDoNothing();

  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, userId))
    .limit(1);
  if (!profile) throw new Error("Could not initialize user profile");
  return profile;
}

async function makeMediaPublic(
  userId: string,
  objectPath: string,
  expectedType: "audio" | "image",
): Promise<boolean> {
  // External URLs (seed data / CDN) are allowed as-is.
  if (/^https?:\/\//i.test(objectPath)) return true;
  if (!objectPath.startsWith("/objects/uploads/")) return false;

  const [upload] = await db
    .select()
    .from(mediaUploadsTable)
    .where(
      and(
        eq(mediaUploadsTable.objectPath, objectPath),
        eq(mediaUploadsTable.ownerId, userId),
      ),
    )
    .limit(1);
  if (!upload || !upload.contentType.startsWith(`${expectedType}/`)) {
    return false;
  }

  if (!upload.publishedAt) {
    await db
      .update(mediaUploadsTable)
      .set({ publishedAt: new Date() })
      .where(eq(mediaUploadsTable.objectPath, objectPath));
  }
  return true;
}

async function removeUnreferencedMedia(
  req: Request,
  ownerId: string,
  objectPaths: Array<string | null | undefined>,
): Promise<void> {
  for (const objectPath of new Set(objectPaths.filter(Boolean))) {
    if (!objectPath?.startsWith("/objects/uploads/")) continue;

    const [upload] = await db
      .select({ objectPath: mediaUploadsTable.objectPath })
      .from(mediaUploadsTable)
      .where(
        and(
          eq(mediaUploadsTable.objectPath, objectPath),
          eq(mediaUploadsTable.ownerId, ownerId),
        ),
      )
      .limit(1);
    if (!upload) continue;

    const [trackReference] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(
        or(
          eq(tracksTable.audioPath, objectPath),
          eq(tracksTable.coverPath, objectPath),
        ),
      )
      .limit(1);
    const [artistReference] = await db
      .select({ id: artistsTable.id })
      .from(artistsTable)
      .where(
        or(
          eq(artistsTable.avatarPath, objectPath),
          eq(artistsTable.bannerPath, objectPath),
        ),
      )
      .limit(1);
    const [profileReference] = await db
      .select({ userId: profilesTable.userId })
      .from(profilesTable)
      .where(eq(profilesTable.avatarPath, objectPath))
      .limit(1);
    if (trackReference || artistReference || profileReference) continue;

    await deleteObject(objectPath).catch((error) => {
      req.log.warn({ err: error, objectPath }, "Could not delete media file");
    });
    await db
      .delete(mediaUploadsTable)
      .where(
        and(
          eq(mediaUploadsTable.objectPath, objectPath),
          eq(mediaUploadsTable.ownerId, ownerId),
        ),
      );
  }
}

function parseOr400<S extends z.ZodTypeAny>(
  res: Response,
  schema: S,
  value: unknown,
): z.output<S> | null {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues.map((issue) => issue.message).join("; "),
    });
    return null;
  }
  return parsed.data;
}

// ---------------------------------------------------------------------------
// Discovery
// ---------------------------------------------------------------------------

router.get("/home", async (req: Request, res: Response) => {
  const [
    newReleases,
    popularTracks,
    risingArtists,
    genreRows,
    [trackTotal],
    [artistTotal],
    [genreTotal],
  ] = await Promise.all([
    trackSummaryQuery().orderBy(desc(tracksTable.publishedAt)).limit(8),
    trackSummaryQuery().orderBy(desc(tracksTable.playCount)).limit(8),
    getArtistSummaries(undefined, 8),
    db
      .selectDistinct({ genre: tracksTable.genre })
      .from(tracksTable)
      .where(sql`${tracksTable.genre} is not null`)
      .orderBy(tracksTable.genre),
    db.select({ value: count() }).from(tracksTable),
    db.select({ value: count() }).from(artistsTable),
    db
      .select({ value: sql<number>`count(distinct "genre")` })
      .from(tracksTable)
      .where(sql`${tracksTable.genre} is not null`),
  ]);

  let recentlyPlayed: Awaited<ReturnType<typeof selectTracksByIds>> = [];
  let followingReleases: Awaited<ReturnType<typeof selectTracksByIds>> = [];

  if (req.isAuthenticated()) {
    const userId = req.user.id;
    const [plays, following] = await Promise.all([
      db
        .select({ trackId: listeningHistoryTable.trackId })
        .from(listeningHistoryTable)
        .where(eq(listeningHistoryTable.userId, userId))
        .orderBy(desc(listeningHistoryTable.playedAt))
        .limit(30),
      trackSummaryQuery()
        .where(
          inArray(
            tracksTable.artistId,
            db
              .select({ artistId: artistFollowsTable.artistId })
              .from(artistFollowsTable)
              .where(eq(artistFollowsTable.userId, userId)),
          ),
        )
        .orderBy(desc(tracksTable.publishedAt))
        .limit(8),
    ]);

    const seen = new Set<string>();
    const ids = plays.flatMap(({ trackId }) => {
      if (seen.has(trackId)) return [];
      seen.add(trackId);
      return [trackId];
    });
    recentlyPlayed = await selectTracksByIds(ids.slice(0, 8));
    followingReleases = following;
  }

  res.json({
    newReleases,
    popularTracks,
    risingArtists,
    recentlyPlayed,
    followingReleases,
    genres: genreRows.flatMap(({ genre }) => (genre ? [genre] : [])),
    stats: {
      tracks: Number(trackTotal?.value ?? 0),
      artists: Number(artistTotal?.value ?? 0),
      genres: Number(genreTotal?.value ?? 0),
    },
  });
});

router.get("/search", async (req: Request, res: Response) => {
  const q =
    typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
  if (q.length < 1) {
    res.json({ tracks: [], artists: [], playlists: [] });
    return;
  }
  const pattern = `%${q}%`;
  const userId = req.isAuthenticated() ? req.user.id : undefined;

  const [tracks, artists, playlists] = await Promise.all([
    trackSummaryQuery()
      .where(
        or(
          ilike(tracksTable.title, pattern),
          ilike(tracksTable.albumTitle, pattern),
          ilike(tracksTable.genre, pattern),
          ilike(artistsTable.name, pattern),
        ),
      )
      .orderBy(desc(tracksTable.playCount))
      .limit(20),
    getArtistSummaries(
      or(ilike(artistsTable.name, pattern), ilike(artistsTable.slug, pattern)),
      12,
    ),
    getPlaylistSummaries(userId, q, 12),
  ]);

  res.json({ tracks, artists, playlists, query: q });
});

router.get("/genres", async (_req: Request, res: Response) => {
  const rows = await db
    .select({
      genre: tracksTable.genre,
      trackCount: count(tracksTable.id),
    })
    .from(tracksTable)
    .where(sql`${tracksTable.genre} is not null`)
    .groupBy(tracksTable.genre)
    .orderBy(tracksTable.genre);

  res.json({
    genres: rows.map((row) => ({
      genre: row.genre,
      trackCount: Number(row.trackCount),
    })),
  });
});

const listTracksQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  q: z.string().trim().max(120).optional(),
  genre: z.string().trim().max(60).optional(),
  sort: z.enum(["new", "popular"]).default("new"),
});

router.get("/tracks", async (req: Request, res: Response) => {
  const query = parseOr400(res, listTracksQuery, req.query);
  if (!query) return;

  const pattern = query.q ? `%${query.q}%` : undefined;
  const conditions = and(
    pattern
      ? or(
          ilike(tracksTable.title, pattern),
          ilike(tracksTable.albumTitle, pattern),
          ilike(tracksTable.genre, pattern),
          ilike(artistsTable.name, pattern),
        )
      : undefined,
    query.genre ? ilike(tracksTable.genre, query.genre) : undefined,
  );

  const rows = await trackSummaryQuery()
    .where(conditions)
    .orderBy(
      query.sort === "popular"
        ? desc(tracksTable.playCount)
        : desc(tracksTable.publishedAt),
    )
    .limit(query.limit + 1)
    .offset((query.page - 1) * query.limit);

  res.json({
    items: rows.slice(0, query.limit),
    page: query.page,
    hasMore: rows.length > query.limit,
  });
});

router.get("/tracks/:trackId", async (req: Request, res: Response) => {
  const [track] = await trackDetailQuery()
    .where(eq(tracksTable.id, routeParam(req, "trackId")))
    .limit(1);
  if (!track) {
    res.status(404).json({ error: "Трек не найден" });
    return;
  }
  res.json(track);
});

// ---------------------------------------------------------------------------
// Track management
// ---------------------------------------------------------------------------

const trackInput = z.object({
  title: z.string().trim().min(1).max(160),
  audioPath: z.string().min(1).max(2048),
  coverPath: z.string().max(2048).nullish(),
  durationSeconds: z.coerce.number().int().positive().max(60 * 60 * 4).nullish(),
  albumTitle: z.string().trim().max(160).nullish(),
  genre: z.string().trim().max(60).nullish(),
  lyrics: z.string().max(20000).nullish(),
});

router.post("/tracks", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const input = parseOr400(res, trackInput, req.body);
  if (!input) return;

  const [artist] = await db
    .select()
    .from(artistsTable)
    .where(eq(artistsTable.userId, userId))
    .limit(1);
  if (!artist) {
    res.status(409).json({ error: "Сначала создайте профиль артиста" });
    return;
  }

  if (!(await makeMediaPublic(userId, input.audioPath, "audio"))) {
    res
      .status(400)
      .json({ error: "Аудиофайл не найден или не принадлежит вам" });
    return;
  }
  if (
    input.coverPath &&
    !(await makeMediaPublic(userId, input.coverPath, "image"))
  ) {
    res
      .status(400)
      .json({ error: "Обложка не найдена или не принадлежит вам" });
    return;
  }

  const [created] = await db
    .insert(tracksTable)
    .values({
      artistId: artist.id,
      title: input.title,
      audioPath: input.audioPath,
      coverPath: input.coverPath ?? null,
      durationSeconds: input.durationSeconds ?? null,
      albumTitle: input.albumTitle || null,
      genre: input.genre || null,
      lyrics: input.lyrics || null,
    })
    .returning({ id: tracksTable.id });

  const [track] = await trackDetailQuery()
    .where(eq(tracksTable.id, created!.id))
    .limit(1);
  res.status(201).json(track);
});

const trackPatch = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    coverPath: z.string().max(2048).nullable().optional(),
    durationSeconds: z.coerce
      .number()
      .int()
      .positive()
      .max(60 * 60 * 4)
      .nullable()
      .optional(),
    albumTitle: z.string().trim().max(160).nullable().optional(),
    genre: z.string().trim().max(60).nullable().optional(),
    lyrics: z.string().max(20000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Нет полей для изменения");

router.patch("/tracks/:trackId", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const patch = parseOr400(res, trackPatch, req.body);
  if (!patch) return;

  const [owned] = await db
    .select({ id: tracksTable.id })
    .from(tracksTable)
    .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id))
    .where(
      and(
        eq(tracksTable.id, routeParam(req, "trackId")),
        eq(artistsTable.userId, userId),
      ),
    )
    .limit(1);
  if (!owned) {
    res.status(404).json({ error: "Трек не найден или не принадлежит вам" });
    return;
  }

  if (
    patch.coverPath &&
    !(await makeMediaPublic(userId, patch.coverPath, "image"))
  ) {
    res
      .status(400)
      .json({ error: "Обложка не найдена или не принадлежит вам" });
    return;
  }

  await db
    .update(tracksTable)
    .set({
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.coverPath !== undefined ? { coverPath: patch.coverPath } : {}),
      ...(patch.durationSeconds !== undefined
        ? { durationSeconds: patch.durationSeconds }
        : {}),
      ...(patch.albumTitle !== undefined
        ? { albumTitle: patch.albumTitle || null }
        : {}),
      ...(patch.genre !== undefined ? { genre: patch.genre || null } : {}),
      ...(patch.lyrics !== undefined ? { lyrics: patch.lyrics || null } : {}),
    })
    .where(eq(tracksTable.id, owned.id));

  const [track] = await trackDetailQuery()
    .where(eq(tracksTable.id, owned.id))
    .limit(1);
  res.json(track);
});

router.delete("/tracks/:trackId", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const [track] = await db
    .select({
      id: tracksTable.id,
      audioPath: tracksTable.audioPath,
      coverPath: tracksTable.coverPath,
    })
    .from(tracksTable)
    .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id))
    .where(
      and(
        eq(tracksTable.id, routeParam(req, "trackId")),
        eq(artistsTable.userId, userId),
      ),
    )
    .limit(1);
  if (!track) {
    res.status(404).json({ error: "Трек не найден или не принадлежит вам" });
    return;
  }

  await db.delete(tracksTable).where(eq(tracksTable.id, track.id));
  await removeUnreferencedMedia(req, userId, [
    track.audioPath,
    track.coverPath,
  ]);
  res.sendStatus(204);
});

// ---------------------------------------------------------------------------
// Qualified play tracking
// ---------------------------------------------------------------------------

const playInput = z.object({
  listenedSeconds: z.coerce.number().int().min(0).max(60 * 60 * 4).default(0),
  completed: z.boolean().default(false),
  sessionId: z.string().min(8).max(64),
});

router.post(
  "/tracks/:trackId/plays",
  playLimiter,
  async (req: Request, res: Response) => {
    const input = parseOr400(res, playInput, req.body);
    if (!input) return;

    const [track] = await db
      .select({
        id: tracksTable.id,
        durationSeconds: tracksTable.durationSeconds,
      })
      .from(tracksTable)
      .where(eq(tracksTable.id, routeParam(req, "trackId")))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Трек не найден" });
      return;
    }

    const threshold = track.durationSeconds
      ? Math.max(10, Math.min(30, Math.ceil(track.durationSeconds / 2)))
      : 30;
    const qualified = input.completed || input.listenedSeconds >= threshold;

    if (!qualified) {
      res.json({ counted: false, threshold });
      return;
    }

    const inserted = await db.transaction(async (tx) => {
      const rows = await tx
        .insert(trackPlaysTable)
        .values({
          trackId: track.id,
          userId: req.isAuthenticated() ? req.user.id : null,
          sessionId: input.sessionId,
          listenedSeconds: input.listenedSeconds,
          completed: input.completed,
        })
        .onConflictDoNothing()
        .returning({ id: trackPlaysTable.id });

      if (rows.length > 0) {
        await tx
          .update(tracksTable)
          .set({ playCount: sql`${tracksTable.playCount} + 1` })
          .where(eq(tracksTable.id, track.id));

        if (req.isAuthenticated()) {
          await tx.insert(listeningHistoryTable).values({
            userId: req.user.id,
            trackId: track.id,
          });
        }
      }

      return rows;
    });

    res.json({ counted: inserted.length > 0, threshold });
  },
);

router.put("/tracks/:trackId/favorite", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const [track] = await db
    .select({ id: tracksTable.id })
    .from(tracksTable)
    .where(eq(tracksTable.id, routeParam(req, "trackId")))
    .limit(1);
  if (!track) {
    res.status(404).json({ error: "Трек не найден" });
    return;
  }

  const inserted = await db.transaction(async (tx) => {
    const rows = await tx
      .insert(trackFavoritesTable)
      .values({ userId, trackId: track.id })
      .onConflictDoNothing()
      .returning({ id: trackFavoritesTable.id });

    if (rows.length > 0) {
      await tx
        .update(tracksTable)
        .set({ likeCount: sql`${tracksTable.likeCount} + 1` })
        .where(eq(tracksTable.id, track.id));
    }
    return rows;
  });
  res.sendStatus(204);
});

router.delete(
  "/tracks/:trackId/favorite",
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const [track] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(eq(tracksTable.id, routeParam(req, "trackId")))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Трек не найден" });
      return;
    }

    await db.transaction(async (tx) => {
      const removed = await tx
        .delete(trackFavoritesTable)
        .where(
          and(
            eq(trackFavoritesTable.userId, userId),
            eq(trackFavoritesTable.trackId, track.id),
          ),
        )
        .returning({ id: trackFavoritesTable.id });

      if (removed.length > 0) {
        await tx
          .update(tracksTable)
          .set({ likeCount: sql`greatest(${tracksTable.likeCount} - 1, 0)` })
          .where(eq(tracksTable.id, track.id));
      }
    });
    res.sendStatus(204);
  },
);

// ---------------------------------------------------------------------------
// Timestamped feedback (comments)
// ---------------------------------------------------------------------------

router.get("/tracks/:trackId/comments", async (req: Request, res: Response) => {
  const [track] = await db
    .select({ id: tracksTable.id, ownerId: artistsTable.userId })
    .from(tracksTable)
    .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id))
    .where(eq(tracksTable.id, routeParam(req, "trackId")))
    .limit(1);
  if (!track) {
    res.status(404).json({ error: "Трек не найден" });
    return;
  }

  const rows = await db
    .select({
      id: trackCommentsTable.id,
      trackId: trackCommentsTable.trackId,
      userId: trackCommentsTable.userId,
      displayName: sql<string>`coalesce(${profilesTable.displayName}, nullif(concat_ws(' ', ${usersTable.firstName}, ${usersTable.lastName}), ''), 'Слушатель')`,
      avatarPath: profilesTable.avatarPath,
      body: trackCommentsTable.body,
      timestampSeconds: trackCommentsTable.timestampSeconds,
      createdAt: trackCommentsTable.createdAt,
    })
    .from(trackCommentsTable)
    .innerJoin(usersTable, eq(trackCommentsTable.userId, usersTable.id))
    .leftJoin(profilesTable, eq(trackCommentsTable.userId, profilesTable.userId))
    .where(eq(trackCommentsTable.trackId, track.id))
    .orderBy(desc(trackCommentsTable.createdAt))
    .limit(200);

  const viewerId = req.isAuthenticated() ? req.user.id : null;
  res.json(
    rows.map((row) => ({
      ...row,
      canDelete: viewerId === row.userId || viewerId === track.ownerId,
    })),
  );
});

const commentInput = z.object({
  body: z.string().trim().min(1).max(1000),
  timestampSeconds: z.coerce
    .number()
    .int()
    .min(0)
    .max(60 * 60 * 4)
    .nullish(),
});

router.post(
  "/tracks/:trackId/comments",
  commentLimiter,
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const input = parseOr400(res, commentInput, req.body);
    if (!input) return;

    const [track] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(eq(tracksTable.id, routeParam(req, "trackId")))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Трек не найден" });
      return;
    }

    const [comment] = await db.transaction(async (tx) => {
      const rows = await tx
        .insert(trackCommentsTable)
        .values({
          trackId: track.id,
          userId,
          body: input.body,
          timestampSeconds: input.timestampSeconds ?? null,
        })
        .returning();

      await tx
        .update(tracksTable)
        .set({ commentCount: sql`${tracksTable.commentCount} + 1` })
        .where(eq(tracksTable.id, track.id));

      return rows;
    });

    const [profile] = await db
      .select()
      .from(profilesTable)
      .where(eq(profilesTable.userId, userId))
      .limit(1);

    res.status(201).json({
      ...comment,
      displayName: profile?.displayName ?? "Слушатель",
      avatarPath: profile?.avatarPath ?? null,
      canDelete: true,
    });
  },
);

router.delete("/comments/:commentId", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const [row] = await db
    .select({
      id: trackCommentsTable.id,
      trackId: trackCommentsTable.trackId,
      userId: trackCommentsTable.userId,
      ownerId: artistsTable.userId,
    })
    .from(trackCommentsTable)
    .innerJoin(tracksTable, eq(trackCommentsTable.trackId, tracksTable.id))
    .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id))
    .where(eq(trackCommentsTable.id, routeParam(req, "commentId")))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Комментарий не найден" });
    return;
  }
  if (row.userId !== userId && row.ownerId !== userId) {
    res.status(403).json({ error: "Нельзя удалить чужой комментарий" });
    return;
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(trackCommentsTable)
      .where(eq(trackCommentsTable.id, row.id));
    await tx
      .update(tracksTable)
      .set({ commentCount: sql`greatest(${tracksTable.commentCount} - 1, 0)` })
      .where(eq(tracksTable.id, row.trackId));
  });
  res.sendStatus(204);
});

// ---------------------------------------------------------------------------
// Artists
// ---------------------------------------------------------------------------

router.get("/artists", async (_req: Request, res: Response) => {
  res.json(await getArtistSummaries());
});

const artistInput = z.object({
  name: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(2000).nullish(),
  avatarPath: z.string().max(2048).nullish(),
  bannerPath: z.string().max(2048).nullish(),
});

router.post("/artists", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const input = parseOr400(res, artistInput, req.body);
  if (!input) return;

  const [existing] = await db
    .select()
    .from(artistsTable)
    .where(eq(artistsTable.userId, userId))
    .limit(1);
  if (existing) {
    res.status(409).json({ error: "Профиль артиста уже существует" });
    return;
  }

  for (const [kind, path] of [
    ["image", input.avatarPath],
    ["image", input.bannerPath],
  ] as const) {
    if (path && !(await makeMediaPublic(userId, path, kind))) {
      res.status(400).json({ error: "Изображение не найдено или не ваше" });
      return;
    }
  }

  const slug = await uniqueSlug(input.name);
  const [artist] = await db
    .insert(artistsTable)
    .values({
      userId,
      name: input.name,
      slug,
      bio: input.bio || null,
      avatarPath: input.avatarPath ?? null,
      bannerPath: input.bannerPath ?? null,
    })
    .returning({ id: artistsTable.id });

  const [summary] = await getArtistSummaries(
    eq(artistsTable.id, artist!.id),
    1,
  );
  res.status(201).json(summary);
});

router.patch("/artists/me", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const patch = parseOr400(
    res,
    artistInput.partial().refine(
      (value) => Object.keys(value).length > 0,
      "Нет полей для изменения",
    ),
    req.body,
  );
  if (!patch) return;

  const [artist] = await db
    .select()
    .from(artistsTable)
    .where(eq(artistsTable.userId, userId))
    .limit(1);
  if (!artist) {
    res.status(404).json({ error: "Профиль артиста не найден" });
    return;
  }

  for (const path of [patch.avatarPath, patch.bannerPath]) {
    if (path && !(await makeMediaPublic(userId, path, "image"))) {
      res.status(400).json({ error: "Изображение не найдено или не ваше" });
      return;
    }
  }

  await db
    .update(artistsTable)
    .set({
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio || null } : {}),
      ...(patch.avatarPath !== undefined
        ? { avatarPath: patch.avatarPath }
        : {}),
      ...(patch.bannerPath !== undefined
        ? { bannerPath: patch.bannerPath }
        : {}),
    })
    .where(eq(artistsTable.id, artist.id));

  const [summary] = await getArtistSummaries(
    eq(artistsTable.id, artist.id),
    1,
  );
  res.json(summary);
});

router.delete("/artists/me", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const [artist] = await db
    .select()
    .from(artistsTable)
    .where(eq(artistsTable.userId, userId))
    .limit(1);
  if (!artist) {
    res.status(404).json({ error: "Профиль артиста не найден" });
    return;
  }

  const tracks = await db
    .select({
      audioPath: tracksTable.audioPath,
      coverPath: tracksTable.coverPath,
    })
    .from(tracksTable)
    .where(eq(tracksTable.artistId, artist.id));

  await db.delete(artistsTable).where(eq(artistsTable.id, artist.id));
  await removeUnreferencedMedia(req, userId, [
    artist.avatarPath,
    artist.bannerPath,
    ...tracks.flatMap((track) => [track.audioPath, track.coverPath]),
  ]);
  res.sendStatus(204);
});

router.get("/artists/:slug", async (req: Request, res: Response) => {
  const [artist] = await getArtistSummaries(
    eq(artistsTable.slug, routeParam(req, "slug")),
    1,
  );
  if (!artist) {
    res.status(404).json({ error: "Артист не найден" });
    return;
  }

  const tracks = await trackSummaryQuery()
    .where(eq(tracksTable.artistId, artist.id))
    .orderBy(desc(tracksTable.publishedAt));

  let isFollowing = false;
  if (req.isAuthenticated()) {
    const [follow] = await db
      .select({ id: artistFollowsTable.id })
      .from(artistFollowsTable)
      .where(
        and(
          eq(artistFollowsTable.userId, req.user.id),
          eq(artistFollowsTable.artistId, artist.id),
        ),
      )
      .limit(1);
    isFollowing = Boolean(follow);
  }

  res.json({ artist, tracks, isFollowing });
});

router.put(
  "/artists/:artistId/follow",
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const [artist] = await db
      .select({ id: artistsTable.id })
      .from(artistsTable)
      .where(eq(artistsTable.id, routeParam(req, "artistId")))
      .limit(1);
    if (!artist) {
      res.status(404).json({ error: "Артист не найден" });
      return;
    }

    await db
      .insert(artistFollowsTable)
      .values({ userId, artistId: artist.id })
      .onConflictDoNothing();
    res.sendStatus(204);
  },
);

router.delete(
  "/artists/:artistId/follow",
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;

    await db
      .delete(artistFollowsTable)
      .where(
        and(
          eq(artistFollowsTable.userId, userId),
          eq(artistFollowsTable.artistId, routeParam(req, "artistId")),
        ),
      );
    res.sendStatus(204);
  },
);

// ---------------------------------------------------------------------------
// Listener profile
// ---------------------------------------------------------------------------

router.get("/me/profile", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  res.json(await ensureProfile(userId));
});

const profilePatch = z
  .object({
    handle: z
      .string()
      .trim()
      .regex(/^[a-z0-9][a-z0-9_-]{2,29}$/, "3–30 символов: a-z, 0-9, _ и -")
      .optional(),
    displayName: z.string().trim().min(1).max(80).optional(),
    bio: z.string().trim().max(600).nullable().optional(),
    avatarPath: z.string().max(2048).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Нет полей для изменения");

router.patch("/me/profile", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const patch = parseOr400(res, profilePatch, req.body);
  if (!patch) return;

  const profile = await ensureProfile(userId);
  if (
    patch.avatarPath &&
    !(await makeMediaPublic(userId, patch.avatarPath, "image"))
  ) {
    res.status(400).json({ error: "Аватар не найден или не ваш" });
    return;
  }

  try {
    const [updated] = await db
      .update(profilesTable)
      .set({
        ...(patch.handle !== undefined ? { handle: patch.handle } : {}),
        ...(patch.displayName !== undefined
          ? { displayName: patch.displayName }
          : {}),
        ...(patch.bio !== undefined ? { bio: patch.bio || null } : {}),
        ...(patch.avatarPath !== undefined
          ? { avatarPath: patch.avatarPath }
          : {}),
      })
      .where(eq(profilesTable.userId, userId))
      .returning();
    res.json(updated ?? profile);
  } catch {
    res.status(409).json({ error: "Этот ник уже занят" });
  }
});

router.get("/me/following", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const tracks = await trackSummaryQuery()
    .where(
      inArray(
        tracksTable.artistId,
        db
          .select({ artistId: artistFollowsTable.artistId })
          .from(artistFollowsTable)
          .where(eq(artistFollowsTable.userId, userId)),
      ),
    )
    .orderBy(desc(tracksTable.publishedAt))
    .limit(30);

  res.json(tracks);
});

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------

router.get("/library/favorites", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const rows = await trackSummaryQuery()
    .innerJoin(
      trackFavoritesTable,
      eq(trackFavoritesTable.trackId, tracksTable.id),
    )
    .where(eq(trackFavoritesTable.userId, userId))
    .orderBy(desc(trackFavoritesTable.createdAt));
  res.json(rows);
});

router.get("/library/history", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const rows = await db
    .select({ trackId: listeningHistoryTable.trackId })
    .from(listeningHistoryTable)
    .where(eq(listeningHistoryTable.userId, userId))
    .orderBy(desc(listeningHistoryTable.playedAt))
    .limit(200);

  const seen = new Set<string>();
  const ids = rows.flatMap(({ trackId }) => {
    if (seen.has(trackId)) return [];
    seen.add(trackId);
    return [trackId];
  });
  res.json(await selectTracksByIds(ids.slice(0, 100)));
});

router.delete("/library/history", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  await db
    .delete(listeningHistoryTable)
    .where(eq(listeningHistoryTable.userId, userId));
  res.sendStatus(204);
});

// ---------------------------------------------------------------------------
// Playlists
// ---------------------------------------------------------------------------

router.get("/playlists", async (req: Request, res: Response) => {
  const userId = req.isAuthenticated() ? req.user.id : undefined;
  res.json(await getPlaylistSummaries(userId));
});

const playlistInput = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullish(),
  isPublic: z.boolean().default(false),
});

router.post("/playlists", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const input = parseOr400(res, playlistInput, req.body);
  if (!input) return;

  const [created] = await db
    .insert(playlistsTable)
    .values({
      ownerId: userId,
      name: input.name,
      description: input.description || null,
      isPublic: input.isPublic,
    })
    .returning({ id: playlistsTable.id });

  const [summary] = (await getPlaylistSummaries(userId)).filter(
    (playlist) => playlist.id === created!.id,
  );
  res.status(201).json(summary);
});

router.get("/playlists/:playlistId", async (req: Request, res: Response) => {
  const userId = req.isAuthenticated() ? req.user.id : undefined;
  const [playlist] = await getPlaylistSummaries(
    userId,
    undefined,
    1,
    routeParam(req, "playlistId"),
  );
  if (!playlist) {
    res.status(404).json({ error: "Плейлист не найден" });
    return;
  }

  const itemRows = await db
    .select({ trackId: playlistItemsTable.trackId })
    .from(playlistItemsTable)
    .where(eq(playlistItemsTable.playlistId, playlist.id))
    .orderBy(playlistItemsTable.position, playlistItemsTable.addedAt);

  res.json({
    playlist,
    tracks: await selectTracksByIds(itemRows.map(({ trackId }) => trackId)),
  });
});

router.patch("/playlists/:playlistId", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const patch = parseOr400(
    res,
    playlistInput
      .partial()
      .refine((value) => Object.keys(value).length > 0, "Нет полей для изменения"),
    req.body,
  );
  if (!patch) return;

  const updated = await db
    .update(playlistsTable)
    .set({
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description || null }
        : {}),
      ...(patch.isPublic !== undefined ? { isPublic: patch.isPublic } : {}),
    })
    .where(
      and(
        eq(playlistsTable.id, routeParam(req, "playlistId")),
        eq(playlistsTable.ownerId, userId),
      ),
    )
    .returning({ id: playlistsTable.id });

  if (!updated.length) {
    res.status(404).json({ error: "Плейлист не найден или не ваш" });
    return;
  }

  const [summary] = (await getPlaylistSummaries(userId)).filter(
    (item) => item.id === updated[0]!.id,
  );
  res.json(summary);
});

router.delete(
  "/playlists/:playlistId",
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const deleted = await db
      .delete(playlistsTable)
      .where(
        and(
          eq(playlistsTable.id, routeParam(req, "playlistId")),
          eq(playlistsTable.ownerId, userId),
        ),
      )
      .returning({ id: playlistsTable.id });

    if (!deleted.length) {
      res.status(404).json({ error: "Плейлист не найден или не ваш" });
      return;
    }
    res.sendStatus(204);
  },
);

const addTrackInput = z.object({ trackId: z.string().min(1) });

router.post(
  "/playlists/:playlistId/tracks",
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const input = parseOr400(res, addTrackInput, req.body);
    if (!input) return;

    const [playlist] = await db
      .select({ id: playlistsTable.id })
      .from(playlistsTable)
      .where(
        and(
          eq(playlistsTable.id, routeParam(req, "playlistId")),
          eq(playlistsTable.ownerId, userId),
        ),
      )
      .limit(1);
    if (!playlist) {
      res.status(404).json({ error: "Плейлист не найден или не ваш" });
      return;
    }

    const [track] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(eq(tracksTable.id, input.trackId))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Трек не найден" });
      return;
    }

    const [lastItem] = await db
      .select({ position: playlistItemsTable.position })
      .from(playlistItemsTable)
      .where(eq(playlistItemsTable.playlistId, playlist.id))
      .orderBy(desc(playlistItemsTable.position))
      .limit(1);

    await db
      .insert(playlistItemsTable)
      .values({
        playlistId: playlist.id,
        trackId: track.id,
        position: (lastItem?.position ?? -1) + 1,
      })
      .onConflictDoNothing();
    res.sendStatus(204);
  },
);

router.delete(
  "/playlists/:playlistId/tracks/:trackId",
  async (req: Request, res: Response) => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const [playlist] = await db
      .select({ id: playlistsTable.id })
      .from(playlistsTable)
      .where(
        and(
          eq(playlistsTable.id, routeParam(req, "playlistId")),
          eq(playlistsTable.ownerId, userId),
        ),
      )
      .limit(1);
    if (!playlist) {
      res.status(404).json({ error: "Плейлист не найден или не ваш" });
      return;
    }

    await db
      .delete(playlistItemsTable)
      .where(
        and(
          eq(playlistItemsTable.playlistId, playlist.id),
          eq(playlistItemsTable.trackId, routeParam(req, "trackId")),
        ),
      );
    res.sendStatus(204);
  },
);

// ---------------------------------------------------------------------------
// Artist studio analytics
// ---------------------------------------------------------------------------

router.get("/studio/stats", async (req: Request, res: Response) => {
  const userId = requireUser(req, res);
  if (!userId) return;

  const [artist] = await db
    .select()
    .from(artistsTable)
    .where(eq(artistsTable.userId, userId))
    .limit(1);
  if (!artist) {
    res.status(404).json({ error: "Сначала создайте профиль артиста" });
    return;
  }

  const base = and(
    eq(trackPlaysTable.trackId, tracksTable.id),
    eq(tracksTable.artistId, artist.id),
  );

  const [
    [totals],
    [followers],
    [favorites],
    [comments],
    [trackCount],
    topTracks,
    daily,
  ] = await Promise.all([
    db
      .select({
        plays: count(trackPlaysTable.id),
        listeners:
          sql<number>`count(distinct coalesce(${trackPlaysTable.userId}, ${trackPlaysTable.sessionId}))`,
        completed: sql<number>`count(*) filter (where ${trackPlaysTable.completed})`,
        last30Days: sql<number>`count(*) filter (where ${trackPlaysTable.createdAt} >= now() - interval '30 days')`,
        avgSeconds: sql<number>`coalesce(round(avg(${trackPlaysTable.listenedSeconds})), 0)`,
      })
      .from(trackPlaysTable)
      .innerJoin(tracksTable, eq(trackPlaysTable.trackId, tracksTable.id))
      .where(base),
    db
      .select({ value: count() })
      .from(artistFollowsTable)
      .where(eq(artistFollowsTable.artistId, artist.id)),
    db
      .select({ value: count() })
      .from(trackFavoritesTable)
      .innerJoin(tracksTable, eq(trackFavoritesTable.trackId, tracksTable.id))
      .where(eq(tracksTable.artistId, artist.id)),
    db
      .select({ value: count() })
      .from(trackCommentsTable)
      .innerJoin(tracksTable, eq(trackCommentsTable.trackId, tracksTable.id))
      .where(eq(tracksTable.artistId, artist.id)),
    db
      .select({ value: count() })
      .from(tracksTable)
      .where(eq(tracksTable.artistId, artist.id)),
    db
      .select({
        id: tracksTable.id,
        title: tracksTable.title,
        coverPath: tracksTable.coverPath,
        plays: count(trackPlaysTable.id),
        completed: sql<number>`count(*) filter (where ${trackPlaysTable.completed})`,
      })
      .from(tracksTable)
      .leftJoin(trackPlaysTable, eq(trackPlaysTable.trackId, tracksTable.id))
      .where(eq(tracksTable.artistId, artist.id))
      .groupBy(tracksTable.id)
      .orderBy(desc(count(trackPlaysTable.id)))
      .limit(5),
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${trackPlaysTable.createdAt}), 'YYYY-MM-DD')`,
        plays: count(trackPlaysTable.id),
      })
      .from(trackPlaysTable)
      .innerJoin(tracksTable, eq(trackPlaysTable.trackId, tracksTable.id))
      .where(
        and(
          base,
          sql`${trackPlaysTable.createdAt} >= now() - interval '14 days'`,
        ),
      )
      .groupBy(sql`date_trunc('day', ${trackPlaysTable.createdAt})`)
      .orderBy(sql`date_trunc('day', ${trackPlaysTable.createdAt})`),
  ]);

  const plays = Number(totals?.plays ?? 0);
  const completed = Number(totals?.completed ?? 0);

  res.json({
    artist,
    plays,
    uniqueListeners: Number(totals?.listeners ?? 0),
    last30Days: Number(totals?.last30Days ?? 0),
    completionRate: plays > 0 ? Math.round((completed / plays) * 100) : 0,
    avgListenSeconds: Number(totals?.avgSeconds ?? 0),
    followers: Number(followers?.value ?? 0),
    favorites: Number(favorites?.value ?? 0),
    comments: Number(comments?.value ?? 0),
    tracks: Number(trackCount?.value ?? 0),
    topTracks: topTracks.map((track) => ({
      ...track,
      plays: Number(track.plays),
      completionRate:
        Number(track.plays) > 0
          ? Math.round((Number(track.completed) / Number(track.plays)) * 100)
          : 0,
    })),
    daily: daily.map((row) => ({ day: row.day, plays: Number(row.plays) })),
  });
});

export default router;
