import {
  AddFavoriteParams,
  AddPlaylistTrackBody,
  AddPlaylistTrackParams,
  CommentInput,
  CreateArtistBody,
  CreateArtistResponse,
  CreatePlaylistBody,
  CreatePlaylistResponse,
  CreateTrackBody,
  CreateTrackCommentBody,
  CreateTrackCommentParams,
  CreateTrackCommentResponse,
  CreateTrackResponse,
  DeleteTrackParams,
  DeletePlaylistParams,
  GetArtistParams,
  GetArtistResponse,
  GetHomeFeedResponse,
  GetMyProfileResponse,
  GetPlaylistParams,
  GetPlaylistResponse,
  GetTrackParams,
  GetTrackResponse,
  ListArtistsResponse,
  ListFavoritesResponse,
  ListListeningHistoryResponse,
  ListPlaylistsResponse,
  ListTrackCommentsParams,
  ListTrackCommentsResponse,
  ListTracksQueryParams,
  ListTracksResponse,
  ProfileUpdate,
  RemoveFavoriteParams,
  RemovePlaylistTrackParams,
  RecordTrackPlayParams,
  SearchMusicQueryParams,
  SearchMusicResponse,
  TrackInput,
  UpdateMyProfileBody,
  UpdateMyProfileResponse,
  UpdateTrackLyricsBody,
  UpdateTrackLyricsParams,
  UpdateTrackLyricsResponse,
} from "@workspace/api-zod";
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";

import {
  artistsTable,
  artistFollowsTable,
  db,
  listeningHistoryTable,
  mediaUploadsTable,
  playlistItemsTable,
  playlistsTable,
  profilesTable,
  trackCommentsTable,
  trackFavoritesTable,
  tracksTable,
  usersTable,
} from "@workspace/db";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import { ObjectPermission } from "../lib/objectAcl";

const router: IRouter = Router();
const objectStorage = new ObjectStorageService();

function requireUser(req: Request, res: Response): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Sign-in required" });
    return null;
  }
  return req.user.id;
}

function asTrackSelection() {
  return db
    .select({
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
      lyrics: tracksTable.lyrics,
      tags: tracksTable.tags,
      publishedAt: tracksTable.publishedAt,
      playCount: tracksTable.playCount,
      likeCount: tracksTable.likeCount,
      ownerId: artistsTable.userId,
    })
    .from(tracksTable)
    .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id));
}

async function selectTracksByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = await asTrackSelection().where(inArray(tracksTable.id, ids));
  const byId = new Map(rows.map((track) => [track.id, track]));
  return ids.flatMap((id) => {
    const track = byId.get(id);
    return track ? [track] : [];
  });
}

async function getArtistSummaries() {
  const rows = await db
    .select({
      id: artistsTable.id,
      userId: artistsTable.userId,
      name: artistsTable.name,
      slug: artistsTable.slug,
      bio: artistsTable.bio,
      avatarPath: artistsTable.avatarPath,
      bannerPath: artistsTable.bannerPath,
      verified: artistsTable.verified,
      followerCount: sql<number>`count(distinct ${artistFollowsTable.id})`,
      trackCount: sql<number>`count(distinct ${tracksTable.id})`,
    })
    .from(artistsTable)
    .leftJoin(
      artistFollowsTable,
      eq(artistFollowsTable.artistId, artistsTable.id),
    )
    .leftJoin(tracksTable, eq(tracksTable.artistId, artistsTable.id))
    .groupBy(artistsTable.id)
    .orderBy(desc(artistsTable.createdAt));

  return rows.map((artist) => ({
    ...artist,
    followerCount: Number(artist.followerCount),
    trackCount: Number(artist.trackCount),
  }));
}

async function getPlaylistSummaries(userId?: string) {
  const rows = await db
    .select({
      id: playlistsTable.id,
      ownerId: playlistsTable.ownerId,
      ownerName: sql<string>`coalesce(${profilesTable.displayName}, nullif(concat_ws(' ', ${usersTable.firstName}, ${usersTable.lastName}), ''), 'Слушатель')`,
      name: playlistsTable.name,
      description: playlistsTable.description,
      coverPath: playlistsTable.coverPath,
      isPublic: playlistsTable.isPublic,
      trackCount: sql<number>`count(distinct ${playlistItemsTable.id})`,
      createdAt: playlistsTable.createdAt,
    })
    .from(playlistsTable)
    .innerJoin(usersTable, eq(playlistsTable.ownerId, usersTable.id))
    .leftJoin(profilesTable, eq(playlistsTable.ownerId, profilesTable.userId))
    .leftJoin(
      playlistItemsTable,
      eq(playlistsTable.id, playlistItemsTable.playlistId),
    )
    .where(
      userId
        ? or(eq(playlistsTable.isPublic, true), eq(playlistsTable.ownerId, userId))
        : eq(playlistsTable.isPublic, true),
    )
    .groupBy(
      playlistsTable.id,
      profilesTable.displayName,
      usersTable.firstName,
      usersTable.lastName,
    )
    .orderBy(desc(playlistsTable.createdAt));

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
    .values({ userId, handle, displayName, isPublic: true })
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

  await objectStorage.trySetObjectEntityAclPolicy(objectPath, {
    owner: userId,
    visibility: "public",
  });
  await db
    .update(mediaUploadsTable)
    .set({ publishedAt: new Date() })
    .where(eq(mediaUploadsTable.objectPath, objectPath));
  return true;
}

async function removeUnreferencedMedia(
  request: Request,
  ownerId: string,
  objectPaths: Array<string | null>,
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

    try {
      const file = await objectStorage.getObjectEntityFile(objectPath);
      await file.delete({ ignoreNotFound: true });
    } catch (error) {
      if (!(error instanceof ObjectNotFoundError)) {
        request.log.warn(
          { err: error, objectPath },
          "Could not remove deleted track media from object storage",
        );
        continue;
      }
    }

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

router.get("/home", async (req: Request, res: Response): Promise<void> => {
  const [newReleases, popularTracks, risingArtists, genres] = await Promise.all(
    [
      asTrackSelection().orderBy(desc(tracksTable.publishedAt)).limit(8),
      asTrackSelection().orderBy(desc(tracksTable.playCount)).limit(8),
      getArtistSummaries(),
      db
        .selectDistinct({ genre: tracksTable.genre })
        .from(tracksTable)
        .where(sql`${tracksTable.genre} is not null`),
    ],
  );

  let recentlyPlayed: Awaited<ReturnType<typeof selectTracksByIds>> = [];
  if (req.isAuthenticated()) {
    const plays = await db
      .select({ trackId: listeningHistoryTable.trackId })
      .from(listeningHistoryTable)
      .where(eq(listeningHistoryTable.userId, req.user.id))
      .orderBy(desc(listeningHistoryTable.playedAt))
      .limit(20);
    const seen = new Set<string>();
    const ids = plays.flatMap(({ trackId }) => {
      if (seen.has(trackId)) return [];
      seen.add(trackId);
      return [trackId];
    });
    recentlyPlayed = await selectTracksByIds(ids.slice(0, 8));
  }

  res.json(
    GetHomeFeedResponse.parse({
      newReleases,
      popularTracks,
      risingArtists: risingArtists.slice(0, 8),
      recentlyPlayed,
      genres: genres.flatMap(({ genre }) => (genre ? [genre] : [])),
    }),
  );
});

router.get("/search", async (req: Request, res: Response): Promise<void> => {
  const params = SearchMusicQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const pattern = `%${params.data.q}%`;
  const [tracks, artists, playlists] = await Promise.all([
    asTrackSelection()
      .where(or(ilike(tracksTable.title, pattern), ilike(artistsTable.name, pattern)))
      .orderBy(desc(tracksTable.publishedAt))
      .limit(12),
    getArtistSummaries(),
    getPlaylistSummaries(req.isAuthenticated() ? req.user.id : undefined),
  ]);
  res.json(
    SearchMusicResponse.parse({
      tracks: tracks.filter(
        (track) =>
          track.title.toLowerCase().includes(params.data.q.toLowerCase()) ||
          track.artistName.toLowerCase().includes(params.data.q.toLowerCase()),
      ),
      artists: artists
        .filter(
          (artist) =>
            artist.name.toLowerCase().includes(params.data.q.toLowerCase()) ||
            artist.slug.toLowerCase().includes(params.data.q.toLowerCase()),
        )
        .slice(0, 12),
      playlists: playlists
        .filter((playlist) =>
          playlist.name.toLowerCase().includes(params.data.q.toLowerCase()),
        )
        .slice(0, 12),
    }),
  );
});

router.get("/tracks", async (req: Request, res: Response): Promise<void> => {
  const params = ListTracksQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const page = params.data.page ?? 1;
  const limit = params.data.limit ?? 20;
  const q = params.data.q?.trim();
  const genre = params.data.genre?.trim();
  const pattern = q ? `%${q}%` : undefined;
  const conditions = and(
    pattern
      ? or(ilike(tracksTable.title, pattern), ilike(artistsTable.name, pattern))
      : undefined,
    genre ? eq(tracksTable.genre, genre) : undefined,
  );
  const rows = await asTrackSelection()
    .where(conditions)
    .orderBy(desc(tracksTable.publishedAt))
    .limit(limit + 1)
    .offset((page - 1) * limit);
  const hasMore = rows.length > limit;
  res.json(
    ListTracksResponse.parse({
      items: rows.slice(0, limit),
      page,
      hasMore,
    }),
  );
});

router.post("/tracks", async (req: Request, res: Response): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = CreateTrackBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [artist] = await db
    .select()
    .from(artistsTable)
    .where(eq(artistsTable.userId, userId))
    .limit(1);
  if (!artist) {
    res.status(409).json({ error: "Create an artist profile before publishing" });
    return;
  }

  const input: TrackInput = parsed.data;
  if (!(await makeMediaPublic(userId, input.audioPath, "audio"))) {
    res.status(400).json({ error: "Audio file is missing or not owned by you" });
    return;
  }
  if (
    input.coverPath &&
    !(await makeMediaPublic(userId, input.coverPath, "image"))
  ) {
    res.status(400).json({ error: "Cover image is missing or not owned by you" });
    return;
  }

  const [track] = await db
    .insert(tracksTable)
    .values({
      artistId: artist.id,
      title: input.title.trim(),
      audioPath: input.audioPath,
      coverPath: input.coverPath ?? null,
      durationSeconds: input.durationSeconds ?? null,
      albumTitle: input.albumTitle?.trim() || null,
      genre: input.genre?.trim() || null,
      lyrics: input.lyrics?.trim() || null,
      tags: input.tags ?? [],
    })
    .returning();
  const [result] = await asTrackSelection()
    .where(eq(tracksTable.id, track.id))
    .limit(1);
  res.status(201).json(CreateTrackResponse.parse(result));
});

router.get("/tracks/:trackId", async (req: Request, res: Response): Promise<void> => {
  const params = GetTrackParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [track] = await asTrackSelection()
    .where(eq(tracksTable.id, params.data.trackId))
    .limit(1);
  if (!track) {
    res.status(404).json({ error: "Track not found" });
    return;
  }
  res.json(GetTrackResponse.parse(track));
});

router.put(
  "/tracks/:trackId/lyrics",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const params = UpdateTrackLyricsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const body = UpdateTrackLyricsBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const [ownedTrack] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .innerJoin(artistsTable, eq(tracksTable.artistId, artistsTable.id))
      .where(
        and(
          eq(tracksTable.id, params.data.trackId),
          eq(artistsTable.userId, userId),
        ),
      )
      .limit(1);
    if (!ownedTrack) {
      res.status(404).json({ error: "Track not found or not owned by you" });
      return;
    }

    await db
      .update(tracksTable)
      .set({ lyrics: body.data.lyrics?.trim() || null })
      .where(eq(tracksTable.id, ownedTrack.id));
    const [track] = await asTrackSelection()
      .where(eq(tracksTable.id, ownedTrack.id))
      .limit(1);
    res.json(UpdateTrackLyricsResponse.parse(track));
  },
);

router.delete(
  "/tracks/:trackId",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const params = DeleteTrackParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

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
          eq(tracksTable.id, params.data.trackId),
          eq(artistsTable.userId, userId),
        ),
      )
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Track not found or not owned by you" });
      return;
    }

    await db.delete(tracksTable).where(eq(tracksTable.id, track.id));
    await removeUnreferencedMedia(req, userId, [
      track.audioPath,
      track.coverPath,
    ]);
    res.sendStatus(204);
  },
);

router.post(
  "/tracks/:trackId/play",
  async (req: Request, res: Response): Promise<void> => {
    const params = RecordTrackPlayParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [track] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(eq(tracksTable.id, params.data.trackId))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Track not found" });
      return;
    }
    await db
      .update(tracksTable)
      .set({ playCount: sql`${tracksTable.playCount} + 1` })
      .where(eq(tracksTable.id, track.id));
    if (req.isAuthenticated()) {
      await db.insert(listeningHistoryTable).values({
        userId: req.user.id,
        trackId: track.id,
      });
    }
    res.sendStatus(204);
  },
);

router.put(
  "/tracks/:trackId/favorite",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const params = AddFavoriteParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [track] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(eq(tracksTable.id, params.data.trackId))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Track not found" });
      return;
    }
    const inserted = await db
      .insert(trackFavoritesTable)
      .values({ userId, trackId: track.id })
      .onConflictDoNothing()
      .returning({ id: trackFavoritesTable.id });
    if (inserted.length) {
      await db
        .update(tracksTable)
        .set({ likeCount: sql`${tracksTable.likeCount} + 1` })
        .where(eq(tracksTable.id, track.id));
    }
    res.sendStatus(204);
  },
);

router.delete(
  "/tracks/:trackId/favorite",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const params = RemoveFavoriteParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const removed = await db
      .delete(trackFavoritesTable)
      .where(
        and(
          eq(trackFavoritesTable.userId, userId),
          eq(trackFavoritesTable.trackId, params.data.trackId),
        ),
      )
      .returning({ id: trackFavoritesTable.id });
    if (removed.length) {
      await db
        .update(tracksTable)
        .set({ likeCount: sql`greatest(${tracksTable.likeCount} - 1, 0)` })
        .where(eq(tracksTable.id, params.data.trackId));
    }
    res.sendStatus(204);
  },
);

router.get(
  "/tracks/:trackId/comments",
  async (req: Request, res: Response): Promise<void> => {
    const params = ListTrackCommentsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const rows = await db
      .select({
        id: trackCommentsTable.id,
        trackId: trackCommentsTable.trackId,
        userId: trackCommentsTable.userId,
        displayName: sql<string>`coalesce(${profilesTable.displayName}, nullif(concat_ws(' ', ${usersTable.firstName}, ${usersTable.lastName}), ''), 'Слушатель')`,
        body: trackCommentsTable.body,
        createdAt: trackCommentsTable.createdAt,
      })
      .from(trackCommentsTable)
      .innerJoin(usersTable, eq(trackCommentsTable.userId, usersTable.id))
      .leftJoin(profilesTable, eq(trackCommentsTable.userId, profilesTable.userId))
      .where(eq(trackCommentsTable.trackId, params.data.trackId))
      .orderBy(desc(trackCommentsTable.createdAt));
    res.json(ListTrackCommentsResponse.parse(rows));
  },
);

router.post(
  "/tracks/:trackId/comments",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const params = CreateTrackCommentParams.safeParse(req.params);
    const parsed = CreateTrackCommentBody.safeParse(req.body);
    if (!params.success || !parsed.success) {
      res.status(400).json({
        error: params.success
          ? (parsed.error?.message ?? "Invalid request")
          : params.error.message,
      });
      return;
    }
    const [track] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(eq(tracksTable.id, params.data.trackId))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Track not found" });
      return;
    }
    const [comment] = await db
      .insert(trackCommentsTable)
      .values({
        trackId: track.id,
        userId,
        body: parsed.data.body.trim(),
      })
      .returning();
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    const [profile] = await db
      .select()
      .from(profilesTable)
      .where(eq(profilesTable.userId, userId))
      .limit(1);
    res.status(201).json(
      CreateTrackCommentResponse.parse({
        ...comment,
        displayName:
          profile?.displayName ||
          [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
          "Слушатель",
      }),
    );
  },
);

router.get("/artists", async (_req: Request, res: Response): Promise<void> => {
  res.json(ListArtistsResponse.parse(await getArtistSummaries()));
});

router.post("/artists", async (req: Request, res: Response): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = CreateArtistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [existing] = await db
    .select()
    .from(artistsTable)
    .where(eq(artistsTable.userId, userId))
    .limit(1);
  if (existing) {
    res.status(409).json({ error: "Artist profile already exists" });
    return;
  }
  if (
    parsed.data.avatarPath &&
    !(await makeMediaPublic(userId, parsed.data.avatarPath, "image"))
  ) {
    res.status(400).json({ error: "Avatar image is missing or not owned by you" });
    return;
  }
  if (
    parsed.data.bannerPath &&
    !(await makeMediaPublic(userId, parsed.data.bannerPath, "image"))
  ) {
    res.status(400).json({ error: "Banner image is missing or not owned by you" });
    return;
  }
  const slugBase = makeHandle(parsed.data.name).slice(0, 95);
  const slug = `${slugBase}-${userId.slice(-5).toLowerCase()}`;
  const [artist] = await db
    .insert(artistsTable)
    .values({
      userId,
      name: parsed.data.name.trim(),
      slug,
      bio: parsed.data.bio ?? null,
      avatarPath: parsed.data.avatarPath ?? null,
      bannerPath: parsed.data.bannerPath ?? null,
    })
    .returning();
  res.status(201).json(
    CreateArtistResponse.parse({
      ...artist,
      followerCount: 0,
      trackCount: 0,
    }),
  );
});

router.delete(
  "/artists/me",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const [artist] = await db
      .select({
        id: artistsTable.id,
        avatarPath: artistsTable.avatarPath,
        bannerPath: artistsTable.bannerPath,
      })
      .from(artistsTable)
      .where(eq(artistsTable.userId, userId))
      .limit(1);
    if (!artist) {
      res.status(404).json({ error: "Artist not found or not owned by you" });
      return;
    }

    const tracks = await db
      .select({
        audioPath: tracksTable.audioPath,
        coverPath: tracksTable.coverPath,
      })
      .from(tracksTable)
      .where(eq(tracksTable.artistId, artist.id));

    const [deletedArtist] = await db
      .delete(artistsTable)
      .where(and(eq(artistsTable.id, artist.id), eq(artistsTable.userId, userId)))
      .returning({ id: artistsTable.id });
    if (!deletedArtist) {
      res.status(404).json({ error: "Artist not found or not owned by you" });
      return;
    }

    await removeUnreferencedMedia(req, userId, [
      artist.avatarPath,
      artist.bannerPath,
      ...tracks.flatMap((track) => [track.audioPath, track.coverPath]),
    ]);
    res.sendStatus(204);
  },
);

router.get(
  "/artists/:slug",
  async (req: Request, res: Response): Promise<void> => {
    const params = GetArtistParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [artist] = (await getArtistSummaries()).filter(
      (item) => item.slug === params.data.slug,
    );
    if (!artist) {
      res.status(404).json({ error: "Artist not found" });
      return;
    }
    const tracks = await asTrackSelection()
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
    res.json(GetArtistResponse.parse({ artist, tracks, isFollowing }));
  },
);

router.put(
  "/artists/:artistId/follow",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const rawArtistId = req.params.artistId;
    const artistId = Array.isArray(rawArtistId) ? rawArtistId[0] : rawArtistId;
    if (!artistId) {
      res.status(400).json({ error: "Artist id is required" });
      return;
    }
    const [artist] = await db
      .select({ id: artistsTable.id })
      .from(artistsTable)
      .where(eq(artistsTable.id, artistId))
      .limit(1);
    if (!artist) {
      res.status(404).json({ error: "Artist not found" });
      return;
    }
    await db
      .insert(artistFollowsTable)
      .values({ userId, artistId })
      .onConflictDoNothing();
    res.sendStatus(204);
  },
);

router.delete(
  "/artists/:artistId/follow",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    await db
      .delete(artistFollowsTable)
      .where(
        and(
          eq(artistFollowsTable.userId, userId),
          eq(
            artistFollowsTable.artistId,
            Array.isArray(req.params.artistId)
              ? req.params.artistId[0]
              : req.params.artistId,
          ),
        ),
      );
    res.sendStatus(204);
  },
);

router.get(
  "/me/profile",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const profile = await ensureProfile(userId);
    res.json(GetMyProfileResponse.parse(profile));
  },
);

router.patch(
  "/me/profile",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const parsed = UpdateMyProfileBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const profile = await ensureProfile(userId);
    if (
      parsed.data.avatarPath &&
      !(await makeMediaPublic(userId, parsed.data.avatarPath, "image"))
    ) {
      res.status(400).json({ error: "Avatar image is missing or not owned by you" });
      return;
    }
    try {
      const [updated] = await db
        .update(profilesTable)
        .set(parsed.data)
        .where(eq(profilesTable.userId, userId))
        .returning();
      res.json(UpdateMyProfileResponse.parse(updated ?? profile));
    } catch (error) {
      req.log.warn({ err: error }, "Profile update conflict");
      res.status(409).json({ error: "That profile handle is already in use" });
    }
  },
);

router.get(
  "/library/favorites",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const rows = await asTrackSelection()
      .innerJoin(
        trackFavoritesTable,
        eq(trackFavoritesTable.trackId, tracksTable.id),
      )
      .where(eq(trackFavoritesTable.userId, userId))
      .orderBy(desc(trackFavoritesTable.createdAt));
    res.json(ListFavoritesResponse.parse(rows));
  },
);

router.get(
  "/library/history",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const rows = await db
      .select({ trackId: listeningHistoryTable.trackId })
      .from(listeningHistoryTable)
      .where(eq(listeningHistoryTable.userId, userId))
      .orderBy(desc(listeningHistoryTable.playedAt))
      .limit(100);
    const seen = new Set<string>();
    const ids = rows.flatMap(({ trackId }) => {
      if (seen.has(trackId)) return [];
      seen.add(trackId);
      return [trackId];
    });
    res.json(ListListeningHistoryResponse.parse(await selectTracksByIds(ids)));
  },
);

router.get("/playlists", async (req: Request, res: Response): Promise<void> => {
  const playlists = await getPlaylistSummaries(
    req.isAuthenticated() ? req.user.id : undefined,
  );
  res.json(ListPlaylistsResponse.parse(playlists));
});

router.post("/playlists", async (req: Request, res: Response): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = CreatePlaylistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [playlist] = await db
    .insert(playlistsTable)
    .values({
      ownerId: userId,
      name: parsed.data.name.trim(),
      description: parsed.data.description ?? null,
      isPublic: parsed.data.isPublic ?? false,
    })
    .returning();
  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, userId))
    .limit(1);
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  res.status(201).json(
    CreatePlaylistResponse.parse({
      ...playlist,
      ownerName:
        profile?.displayName ||
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
        "Слушатель",
      trackCount: 0,
    }),
  );
});

router.get(
  "/playlists/:playlistId",
  async (req: Request, res: Response): Promise<void> => {
    const params = GetPlaylistParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [playlist] = (await getPlaylistSummaries(
      req.isAuthenticated() ? req.user.id : undefined,
    )).filter((item) => item.id === params.data.playlistId);
    if (!playlist) {
      res.status(404).json({ error: "Playlist not found" });
      return;
    }
    const itemRows = await db
      .select({ trackId: playlistItemsTable.trackId })
      .from(playlistItemsTable)
      .where(eq(playlistItemsTable.playlistId, playlist.id))
      .orderBy(playlistItemsTable.position, playlistItemsTable.addedAt);
    const tracks = await selectTracksByIds(itemRows.map(({ trackId }) => trackId));
    res.json(GetPlaylistResponse.parse({ playlist, tracks }));
  },
);

router.delete(
  "/playlists/:playlistId",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const params = DeletePlaylistParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const deleted = await db
      .delete(playlistsTable)
      .where(
        and(
          eq(playlistsTable.id, params.data.playlistId),
          eq(playlistsTable.ownerId, userId),
        ),
      )
      .returning({ id: playlistsTable.id });
    if (!deleted.length) {
      res.status(404).json({ error: "Playlist not found or not owned" });
      return;
    }
    res.sendStatus(204);
  },
);

router.post(
  "/playlists/:playlistId/tracks",
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const params = AddPlaylistTrackParams.safeParse(req.params);
    const parsed = AddPlaylistTrackBody.safeParse(req.body);
    if (!params.success || !parsed.success) {
      res.status(400).json({
        error: params.success
          ? (parsed.error?.message ?? "Invalid request")
          : params.error.message,
      });
      return;
    }
    const [playlist] = await db
      .select({ id: playlistsTable.id })
      .from(playlistsTable)
      .where(
        and(
          eq(playlistsTable.id, params.data.playlistId),
          eq(playlistsTable.ownerId, userId),
        ),
      )
      .limit(1);
    if (!playlist) {
      res.status(404).json({ error: "Playlist not found or not owned" });
      return;
    }
    const [track] = await db
      .select({ id: tracksTable.id })
      .from(tracksTable)
      .where(eq(tracksTable.id, parsed.data.trackId))
      .limit(1);
    if (!track) {
      res.status(404).json({ error: "Track not found" });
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
  async (req: Request, res: Response): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    const params = RemovePlaylistTrackParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [playlist] = await db
      .select({ id: playlistsTable.id })
      .from(playlistsTable)
      .where(
        and(
          eq(playlistsTable.id, params.data.playlistId),
          eq(playlistsTable.ownerId, userId),
        ),
      )
      .limit(1);
    if (!playlist) {
      res.status(404).json({ error: "Playlist not found or not owned" });
      return;
    }
    await db
      .delete(playlistItemsTable)
      .where(
        and(
          eq(playlistItemsTable.playlistId, playlist.id),
          eq(playlistItemsTable.trackId, params.data.trackId),
        ),
      );
    res.sendStatus(204);
  },
);

export default router;
