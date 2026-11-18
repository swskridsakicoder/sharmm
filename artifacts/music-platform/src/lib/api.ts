import type {
  ArtistDetail,
  ArtistSummary,
  AuthUser,
  Comment,
  GenreCount,
  HomeFeed,
  PagedTracks,
  PlaylistDetail,
  PlaylistSummary,
  Profile,
  SearchResults,
  StudioStats,
  TrackDetail,
  TrackSummary,
  UploadTarget,
} from "./types";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
  });

  if (response.status === 204) return undefined as T;

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const payload = isJson
    ? await response.json().catch(() => null)
    : await response.text().catch(() => "");

  if (!response.ok) {
    const message =
      (payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : typeof payload === "string" && payload
          ? payload
          : `Ошибка ${response.status}`) || "Неизвестная ошибка";
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

function json(body: unknown): RequestInit {
  return { body: JSON.stringify(body) };
}

/**
 * Some systems report .m4a files as audio/x-m4a, audio/m4a or with no type at
 * all, so rely on the extension when the browser's type is not one we accept.
 */
const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  flac: "audio/flac",
  webm: "audio/webm",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

const CONTENT_TYPE_ALIASES: Record<string, string> = {
  "audio/mp3": "audio/mpeg",
  "audio/x-mp3": "audio/mpeg",
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/x-mp4": "audio/mp4",
  "audio/wave": "audio/wav",
  "audio/x-wav": "audio/wav",
  "audio/x-flac": "audio/flac",
  "audio/x-aac": "audio/aac",
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
};

const ALLOWED_CONTENT_TYPES = new Set(Object.values(CONTENT_TYPE_BY_EXTENSION));

export function resolveContentType(file: File): string {
  const declared = (file.type || "").split(";")[0].trim().toLowerCase();
  const normalized = CONTENT_TYPE_ALIASES[declared] ?? declared;
  if (ALLOWED_CONTENT_TYPES.has(normalized)) return normalized;

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const byExtension = CONTENT_TYPE_BY_EXTENSION[extension];
  if (byExtension) return byExtension;

  return normalized || "application/octet-stream";
}

export const api = {
  // auth
  me: () => request<{ user: AuthUser | null }>("/api/auth/user"),
  authMethods: () =>
    request<{ password: boolean; demo: boolean }>("/api/auth/methods"),
  accounts: () =>
    request<{ accounts: Array<{ email: string; name: string }> }>(
      "/api/auth/accounts",
    ),
  devLogin: (email?: string) =>
    request<{ user: AuthUser }>("/api/auth/dev-login", {
      method: "POST",
      ...json({ email }),
    }),
  login: (email: string, password: string) =>
    request<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      ...json({ email, password }),
    }),
  register: (body: {
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }) =>
    request<{ user: AuthUser }>("/api/auth/register", {
      method: "POST",
      ...json(body),
    }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>("/api/auth/password", {
      method: "POST",
      ...json(body),
    }),
  deleteAccount: (password: string) =>
    request<void>("/api/auth/me", { method: "DELETE", ...json({ password }) }),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),

  // discovery
  home: () => request<HomeFeed>("/api/home"),
  search: (q: string) =>
    request<SearchResults>(`/api/search?q=${encodeURIComponent(q)}`),
  genres: () => request<{ genres: GenreCount[] }>("/api/genres"),
  tracks: (params: {
    page?: number;
    limit?: number;
    q?: string;
    genre?: string;
    sort?: "new" | "popular";
  }) => {
    const search = new URLSearchParams();
    if (params.page) search.set("page", String(params.page));
    if (params.limit) search.set("limit", String(params.limit));
    if (params.q) search.set("q", params.q);
    if (params.genre) search.set("genre", params.genre);
    if (params.sort) search.set("sort", params.sort);
    return request<PagedTracks>(`/api/tracks?${search.toString()}`);
  },
  track: (id: string) => request<TrackDetail>(`/api/tracks/${id}`),
  createTrack: (body: {
    title: string;
    audioPath: string;
    coverPath?: string | null;
    durationSeconds?: number | null;
    albumTitle?: string | null;
    genre?: string | null;
    lyrics?: string | null;
  }) =>
    request<TrackDetail>("/api/tracks", { method: "POST", ...json(body) }),
  updateTrack: (id: string, body: Partial<{
    title: string;
    coverPath: string | null;
    durationSeconds: number | null;
    albumTitle: string | null;
    genre: string | null;
    lyrics: string | null;
  }>) =>
    request<TrackDetail>(`/api/tracks/${id}`, { method: "PATCH", ...json(body) }),
  deleteTrack: (id: string) =>
    request<void>(`/api/tracks/${id}`, { method: "DELETE" }),
  recordPlay: (
    id: string,
    body: { listenedSeconds: number; completed: boolean; sessionId: string },
  ) =>
    request<{ counted: boolean; threshold: number }>(`/api/tracks/${id}/plays`, {
      method: "POST",
      ...json(body),
    }),
  favorite: (id: string) =>
    request<void>(`/api/tracks/${id}/favorite`, { method: "PUT" }),
  unfavorite: (id: string) =>
    request<void>(`/api/tracks/${id}/favorite`, { method: "DELETE" }),

  // comments
  comments: (trackId: string) =>
    request<Comment[]>(`/api/tracks/${trackId}/comments`),
  addComment: (
    trackId: string,
    body: { body: string; timestampSeconds?: number | null },
  ) =>
    request<Comment>(`/api/tracks/${trackId}/comments`, {
      method: "POST",
      ...json(body),
    }),
  deleteComment: (id: string) =>
    request<void>(`/api/comments/${id}`, { method: "DELETE" }),

  // artists
  artists: () => request<ArtistSummary[]>("/api/artists"),
  artist: (slug: string) =>
    request<ArtistDetail>(`/api/artists/${encodeURIComponent(slug)}`),
  createArtist: (body: {
    name: string;
    bio?: string | null;
    avatarPath?: string | null;
    bannerPath?: string | null;
  }) =>
    request<ArtistSummary>("/api/artists", { method: "POST", ...json(body) }),
  updateArtist: (body: {
    name?: string;
    bio?: string | null;
    avatarPath?: string | null;
    bannerPath?: string | null;
  }) => request<ArtistSummary>("/api/artists/me", { method: "PATCH", ...json(body) }),
  deleteArtist: () =>
    request<void>("/api/artists/me", { method: "DELETE" }),
  follow: (artistId: string) =>
    request<void>(`/api/artists/${artistId}/follow`, { method: "PUT" }),
  unfollow: (artistId: string) =>
    request<void>(`/api/artists/${artistId}/follow`, { method: "DELETE" }),
  following: () => request<TrackSummary[]>("/api/me/following"),

  // profile
  profile: () => request<Profile>("/api/me/profile"),
  updateProfile: (body: {
    handle?: string;
    displayName?: string;
    bio?: string | null;
    avatarPath?: string | null;
  }) => request<Profile>("/api/me/profile", { method: "PATCH", ...json(body) }),

  // library
  favorites: () => request<TrackSummary[]>("/api/library/favorites"),
  history: () => request<TrackSummary[]>("/api/library/history"),
  clearHistory: () =>
    request<void>("/api/library/history", { method: "DELETE" }),

  // playlists
  playlists: () => request<PlaylistSummary[]>("/api/playlists"),
  playlist: (id: string) =>
    request<PlaylistDetail>(`/api/playlists/${id}`),
  createPlaylist: (body: {
    name: string;
    description?: string | null;
    isPublic: boolean;
  }) =>
    request<PlaylistSummary>("/api/playlists", {
      method: "POST",
      ...json(body),
    }),
  updatePlaylist: (
    id: string,
    body: { name?: string; description?: string | null; isPublic?: boolean },
  ) =>
    request<PlaylistSummary>(`/api/playlists/${id}`, {
      method: "PATCH",
      ...json(body),
    }),
  deletePlaylist: (id: string) =>
    request<void>(`/api/playlists/${id}`, { method: "DELETE" }),
  addPlaylistTrack: (playlistId: string, trackId: string) =>
    request<void>(`/api/playlists/${playlistId}/tracks`, {
      method: "POST",
      ...json({ trackId }),
    }),
  removePlaylistTrack: (playlistId: string, trackId: string) =>
    request<void>(`/api/playlists/${playlistId}/tracks/${trackId}`, {
      method: "DELETE",
    }),

  // studio
  studioStats: () => request<StudioStats>("/api/studio/stats"),

  // uploads
  requestUpload: (body: {
    name: string;
    size: number;
    contentType: string;
  }) =>
    request<UploadTarget>("/api/storage/uploads/request-url", {
      method: "POST",
      ...json(body),
    }),
  uploadFile: async (file: File): Promise<string> => {
    const contentType = resolveContentType(file);

    const target = await api.requestUpload({
      name: file.name,
      size: file.size,
      contentType,
    });

    const response = await fetch(target.uploadURL, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
      credentials: "include",
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new ApiError(
        response.status,
        payload?.error ?? "Не удалось загрузить файл",
      );
    }
    return target.objectPath;
  },
};

export async function readAudioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const value = Number.isFinite(audio.duration) ? Math.round(audio.duration) : null;
      URL.revokeObjectURL(url);
      resolve(value);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    audio.src = url;
  });
}
