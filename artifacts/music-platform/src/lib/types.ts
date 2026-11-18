export interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

export interface TrackSummary {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  artistSlug: string;
  audioPath: string;
  coverPath: string | null;
  durationSeconds: number | null;
  albumTitle: string | null;
  genre: string | null;
  publishedAt: string;
  playCount: number;
  likeCount: number;
  commentCount: number;
}

export interface TrackDetail extends TrackSummary {
  lyrics: string | null;
  artistUserId: string;
}

export interface ArtistSummary {
  id: string;
  userId: string;
  name: string;
  slug: string;
  bio: string | null;
  avatarPath: string | null;
  bannerPath: string | null;
  createdAt: string;
  followerCount: number;
  trackCount: number;
  playCount: number;
}

export interface PlaylistSummary {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  description: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  trackCount: number;
}

export interface Comment {
  id: string;
  trackId: string;
  userId: string;
  displayName: string;
  avatarPath: string | null;
  body: string;
  timestampSeconds: number | null;
  createdAt: string;
  canDelete: boolean;
}

export interface Profile {
  userId: string;
  handle: string;
  displayName: string;
  bio: string | null;
  avatarPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HomeFeed {
  newReleases: TrackSummary[];
  popularTracks: TrackSummary[];
  risingArtists: ArtistSummary[];
  recentlyPlayed: TrackSummary[];
  followingReleases: TrackSummary[];
  genres: string[];
  stats: {
    tracks: number;
    artists: number;
    genres: number;
  };
}

export interface SearchResults {
  tracks: TrackSummary[];
  artists: ArtistSummary[];
  playlists: PlaylistSummary[];
  query: string;
}

export interface PagedTracks {
  items: TrackSummary[];
  page: number;
  hasMore: boolean;
}

export interface ArtistDetail {
  artist: ArtistSummary;
  tracks: TrackSummary[];
  isFollowing: boolean;
}

export interface PlaylistDetail {
  playlist: PlaylistSummary;
  tracks: TrackSummary[];
}

export interface StudioStats {
  artist: ArtistSummary;
  plays: number;
  uniqueListeners: number;
  last30Days: number;
  completionRate: number;
  avgListenSeconds: number;
  followers: number;
  favorites: number;
  comments: number;
  tracks: number;
  topTracks: Array<{
    id: string;
    title: string;
    coverPath: string | null;
    plays: number;
    completionRate: number;
  }>;
  daily: Array<{ day: string; plays: number }>;
}

export interface GenreCount {
  genre: string | null;
  trackCount: number;
}

export interface UploadTarget {
  objectPath: string;
  uploadURL: string;
  expiresInSeconds: number;
}
