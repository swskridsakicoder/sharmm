export type Role = "user" | "editor" | "admin";

export type ProfileDetails = {
  genre?: string;
  specialization?: string;
  tools?: string[];
  services?: string[];
  clients?: string[];
};

export type User = {
  id: string;
  email: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_asset_id: string | null;
  role: Role;
  created_at: string;
};

export type ProfileStatus = "draft" | "public" | "hidden";

export type ProfileType = {
  id: string;
  slug: string;
  name: string;
  layout_key: string;
  description: string;
  icon: string;
  sort_order: number;
};

export type ProfileCategory = {
  id: string;
  type_id: string;
  slug: string;
  name: string;
  description: string;
};

export type ProfileCard = {
  id: string;
  owner_id: string;
  type_id: string;
  category_id: string | null;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  avatar_asset_id: string | null;
  cover_asset_id: string | null;
  details: ProfileDetails;
  contacts: Record<string, string>;
  socials: { label: string; url: string }[];
  links: { label: string; url: string }[];
  status: ProfileStatus;
  featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  type_slug: string;
  type_name: string;
  layout_key: string;
  category_slug: string | null;
  category_name: string | null;
  owner_username: string;
  owner_name: string;
  project_count: number;
  comment_count: number;
  favorite_count: number;
  is_favorite?: boolean;
};

export type ProjectKind = "image" | "audio" | "3d" | "video" | "case";

export type Project = {
  id: string;
  profile_id: string;
  title: string;
  slug: string;
  description: string;
  kind: ProjectKind;
  category_id: string | null;
  body: string;
  result: string;
  cover_asset_id: string | null;
  external_links: { label: string; url: string }[];
  metadata: Record<string, unknown>;
  visibility: "public" | "hidden";
  published_at: string | null;
  created_at: string;
  updated_at: string;
  media?: ProjectMedia[];
};

export type ProjectMedia = {
  id: string;
  project_id: string;
  asset_id: string;
  kind: "image" | "audio" | "video" | "model" | "file";
  position: number;
  metadata: Record<string, unknown>;
  asset?: MediaAsset;
};

export type MediaAsset = {
  id: string;
  owner_id: string;
  kind: "image" | "audio" | "video" | "model" | "file";
  storage_key: string;
  original_name: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  checksum: string;
  created_at: string;
};

export type ProfileMember = {
  id: string;
  profile_id: string;
  user_id: string | null;
  role: "owner" | "editor";
  display_name: string;
  position: string;
  avatar_asset_id: string | null;
  sort_order: number;
};

export type Comment = {
  id: string;
  profile_id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  status: "visible" | "hidden" | "removed";
  created_at: string;
  updated_at: string;
  edited_at: string | null;
  author_name?: string;
  author_username?: string;
  author_avatar?: string | null;
  likes?: number;
  dislikes?: number;
  my_reaction?: number | null;
  replies?: Comment[];
};

export type Notification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

export type Report = {
  id: string;
  reporter_id: string;
  profile_id: string | null;
  comment_id: string | null;
  reason: string;
  details: string;
  status: "open" | "resolved" | "dismissed";
  created_at: string;
};
