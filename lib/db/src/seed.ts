import "./env";

import {
  artistFollowsTable,
  artistsTable,
  db,
  listeningHistoryTable,
  playlistItemsTable,
  playlistsTable,
  pool,
  profilesTable,
  trackCommentsTable,
  trackFavoritesTable,
  trackPlaysTable,
  tracksTable,
  usersTable,
} from "./index";

const AUDIO = (n: number) =>
  `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;
const COVER = (seed: string) => `https://picsum.photos/seed/${seed}/900/900`;

interface SeedArtist {
  id: string;
  userId: string;
  name: string;
  slug: string;
  bio: string;
  avatar: string;
  banner: string;
  email: string;
  displayName: string;
  handle: string;
}

const seedArtists: SeedArtist[] = [
  {
    id: "seed-artist-1",
    userId: "seed-user-artist-1",
    name: "Северный шум",
    slug: "severny-shum",
    bio: "Гитарный эмбиент из Петербурга. Записываю музыку для медленных вечеров и долгих дорог.",
    avatar: COVER("severny-avatar"),
    banner: COVER("severny-banner"),
    email: "artist@tishe.local",
    displayName: "Артём Волков",
    handle: "artem",
  },
  {
    id: "seed-artist-2",
    userId: "seed-user-artist-2",
    name: "Ника Лунная",
    slug: "nika-lunnaya",
    bio: "Дрим-поп и шёпот синтезаторов. Пишу дома, на кухне, пока остывает чай.",
    avatar: COVER("nika-avatar"),
    banner: COVER("nika-banner"),
    email: "nika@tishe.local",
    displayName: "Ника Орлова",
    handle: "nika",
  },
  {
    id: "seed-artist-3",
    userId: "seed-user-artist-3",
    name: "Океан внутри",
    slug: "okean-vnutri",
    bio: "Инструментальная электроника о воде, памяти и расстояниях.",
    avatar: COVER("okean-avatar"),
    banner: COVER("okean-banner"),
    email: "ocean@tishe.local",
    displayName: "Олег Морской",
    handle: "oleg",
  },
];

interface SeedTrack {
  id: string;
  artistId: string;
  title: string;
  album: string;
  genre: string;
  duration: number;
  audio: number;
  cover: string;
  lyrics?: string;
}

const seedTracks: SeedTrack[] = [
  {
    id: "seed-track-1",
    artistId: "seed-artist-1",
    title: "Тихий снег",
    album: "Дом у леса",
    genre: "эмбиент",
    duration: 214,
    audio: 1,
    cover: "tishe-track-1",
    lyrics: "Снег ложится на провода,\nгород учится молчать.\nЯ запомню этот вечер\nпо тому, как ты дышала.",
  },
  {
    id: "seed-track-2",
    artistId: "seed-artist-1",
    title: "Северный ветер",
    album: "Дом у леса",
    genre: "пост-рок",
    duration: 268,
    audio: 2,
    cover: "tishe-track-2",
  },
  {
    id: "seed-track-3",
    artistId: "seed-artist-1",
    title: "Письмо без адреса",
    album: "Между строк",
    genre: "инди",
    duration: 191,
    audio: 3,
    cover: "tishe-track-3",
  },
  {
    id: "seed-track-4",
    artistId: "seed-artist-2",
    title: "Лунный чай",
    album: "Кухня",
    genre: "дрим-поп",
    duration: 182,
    audio: 4,
    cover: "tishe-track-4",
    lyrics: "Завари мне лунный чай,\nя останусь до утра.\nТы не спрашивай, куда —\nпросто слушай, как поёт вода.",
  },
  {
    id: "seed-track-5",
    artistId: "seed-artist-2",
    title: "Полутона",
    album: "Кухня",
    genre: "дрим-поп",
    duration: 203,
    audio: 5,
    cover: "tishe-track-5",
  },
  {
    id: "seed-track-6",
    artistId: "seed-artist-2",
    title: "Нежные помехи",
    album: "Кухня",
    genre: "лоу-фай",
    duration: 167,
    audio: 6,
    cover: "tishe-track-6",
  },
  {
    id: "seed-track-7",
    artistId: "seed-artist-3",
    title: "Вода помнит",
    album: "Глубина",
    genre: "электроника",
    duration: 241,
    audio: 7,
    cover: "tishe-track-7",
  },
  {
    id: "seed-track-8",
    artistId: "seed-artist-3",
    title: "Расстояние",
    album: "Глубина",
    genre: "электроника",
    duration: 226,
    audio: 8,
    cover: "tishe-track-8",
  },
];

/**
 * Demo aggregates. Play counts are derived from the generated `track_plays`
 * rows, so catalog numbers and studio analytics always agree.
 */
const playCounts = [42, 28, 17, 55, 33, 21, 24, 12];
const commentCounts = [1, 1, 0, 1, 0, 0, 1, 0];
const favoriteUsersByTrack = [
  ["seed-user-listener", "seed-user-artist-2", "seed-user-artist-3"],
  ["seed-user-artist-1", "seed-user-artist-2"],
  [],
  ["seed-user-listener", "seed-user-artist-1", "seed-user-artist-3"],
  ["seed-user-artist-2"],
  ["seed-user-artist-2"],
  ["seed-user-artist-1", "seed-user-artist-3"],
  ["seed-user-artist-3"],
];

async function main() {
  console.log("Seeding database…");

  await db
    .insert(usersTable)
    .values([
      {
        id: "seed-user-listener",
        email: "listener@tishe.local",
        firstName: "Мария",
        lastName: "Соколова",
        profileImageUrl: `https://i.pravatar.cc/240?u=listener`,
      },
      ...seedArtists.map((artist) => ({
        id: artist.userId,
        email: artist.email,
        firstName: artist.displayName.split(" ")[0] ?? artist.displayName,
        lastName: artist.displayName.split(" ")[1] ?? null,
        profileImageUrl: artist.avatar,
      })),
    ])
    .onConflictDoNothing();

  await db
    .insert(profilesTable)
    .values([
      {
        userId: "seed-user-listener",
        handle: "maria",
        displayName: "Мария Соколова",
        bio: "Слушаю тихое. Собираю музыку для дороги и дождя.",
        avatarPath: `https://i.pravatar.cc/240?u=listener`,
      },
      ...seedArtists.map((artist) => ({
        userId: artist.userId,
        handle: artist.handle,
        displayName: artist.displayName,
        bio: artist.bio,
        avatarPath: artist.avatar,
      })),
    ])
    .onConflictDoNothing();

  await db
    .insert(artistsTable)
    .values(
      seedArtists.map((artist) => ({
        id: artist.id,
        userId: artist.userId,
        name: artist.name,
        slug: artist.slug,
        bio: artist.bio,
        avatarPath: artist.avatar,
        bannerPath: artist.banner,
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(tracksTable)
    .values(
      seedTracks.map((track, index) => ({
        id: track.id,
        artistId: track.artistId,
        title: track.title,
        audioPath: AUDIO(track.audio),
        coverPath: COVER(track.cover),
        durationSeconds: track.duration,
        albumTitle: track.album,
        genre: track.genre,
        lyrics: track.lyrics ?? null,
        publishedAt: new Date(Date.now() - index * 36 * 60 * 60 * 1000),
        playCount: playCounts[index] ?? 0,
        likeCount: favoriteUsersByTrack[index]?.length ?? 0,
        commentCount: commentCounts[index] ?? 0,
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(artistFollowsTable)
    .values([
      { id: "seed-follow-1", userId: "seed-user-listener", artistId: "seed-artist-1" },
      { id: "seed-follow-2", userId: "seed-user-listener", artistId: "seed-artist-2" },
    ])
    .onConflictDoNothing();

  await db
    .insert(trackFavoritesTable)
    .values(
      seedTracks.flatMap((track, trackIndex) =>
        (favoriteUsersByTrack[trackIndex] ?? []).map((userId, userIndex) => ({
          id: `seed-fav-${trackIndex}-${userIndex}`,
          userId,
          trackId: track.id,
        })),
      ),
    )
    .onConflictDoNothing();

  await db
    .insert(playlistsTable)
    .values({
      id: "seed-playlist-1",
      ownerId: "seed-user-listener",
      name: "Ночной автобус",
      description: "Для дороги домой, когда город уже спит.",
      isPublic: true,
    })
    .onConflictDoNothing();

  await db
    .insert(playlistItemsTable)
    .values([
      { id: "seed-item-1", playlistId: "seed-playlist-1", trackId: "seed-track-1", position: 0 },
      { id: "seed-item-2", playlistId: "seed-playlist-1", trackId: "seed-track-4", position: 1 },
      { id: "seed-item-3", playlistId: "seed-playlist-1", trackId: "seed-track-7", position: 2 },
    ])
    .onConflictDoNothing();

  await db
    .insert(trackCommentsTable)
    .values([
      {
        id: "seed-comment-1",
        trackId: "seed-track-1",
        userId: "seed-user-listener",
        body: "На 1:12 вступает гитара — мурашки. Оставила бы этот момент отдельно.",
        timestampSeconds: 72,
      },
      {
        id: "seed-comment-2",
        trackId: "seed-track-4",
        userId: "seed-user-listener",
        body: "Очень тёплый припев. Не хватает только шума дождя на фоне.",
        timestampSeconds: 48,
      },
      {
        id: "seed-comment-3",
        trackId: "seed-track-2",
        userId: "seed-user-artist-2",
        body: "Финальная часть — лучшая. Слушаю на повторе.",
      },
      {
        id: "seed-comment-4",
        trackId: "seed-track-7",
        userId: "seed-user-artist-1",
        body: "Классная работа с пространством. Слышно глубину.",
      },
    ])
    .onConflictDoNothing();

  const plays: Array<typeof trackPlaysTable.$inferInsert> = [];
  const history: Array<typeof listeningHistoryTable.$inferInsert> = [];
  let playIndex = 0;

  for (const [trackIndex, track] of seedTracks.entries()) {
    const count = playCounts[trackIndex] ?? 0;
    for (let n = 0; n < count; n++) {
      const completed = (n + trackIndex) % 3 !== 0;
      const day = new Date(
        Date.now() -
          ((playIndex % 14) * 24 + (playIndex % 24)) * 60 * 60 * 1000,
      );
      plays.push({
        id: `seed-play-${playIndex}`,
        trackId: track.id,
        userId: playIndex % 4 === 0 ? "seed-user-listener" : null,
        sessionId: `seed-session-${playIndex}`,
        listenedSeconds: completed
          ? track.duration
          : Math.round(track.duration * 0.35),
        completed,
        createdAt: day,
      });
      if (playIndex % 7 === 0) {
        history.push({
          id: `seed-history-${playIndex}`,
          userId: "seed-user-listener",
          trackId: track.id,
          playedAt: day,
        });
      }
      playIndex++;
    }
  }

  await db.insert(trackPlaysTable).values(plays).onConflictDoNothing();
  await db.insert(listeningHistoryTable).values(history).onConflictDoNothing();

  console.log(
    `Done: ${seedArtists.length} artists, ${seedTracks.length} tracks, ${plays.length} plays.`,
  );
  console.log("Demo sign-in: listener@tishe.local / artist@tishe.local");
  await pool.end();
}

main().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
