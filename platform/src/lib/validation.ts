import { z } from "zod";

const url = z.string().trim().url("Введите корректную ссылку").max(500);
const label = z.string().trim().min(1).max(80);

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email("Некорректный email").max(200),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,30}$/, "3–30 символов: латиница, цифры, _ или -"),
  displayName: z.string().trim().min(1, "Укажите имя").max(80),
  password: z.string().min(8, "Минимум 8 символов").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email() });

export const resetSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8, "Минимум 8 символов").max(128),
});

export const profileSchema = z.object({
  typeId: z.string().uuid(),
  categoryId: z.string().uuid().nullable().optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{1,48}$/, "2–49 символов: латиница, цифры, дефис"),
  name: z.string().trim().min(1).max(100),
  tagline: z.string().trim().max(180).default(""),
  description: z.string().trim().max(8000).default(""),
  details: z.object({
    genre: z.string().trim().max(120).default(""),
    specialization: z.string().trim().max(180).default(""),
    tools: z.array(z.string().trim().max(80)).max(30).default([]),
    services: z.array(z.string().trim().max(120)).max(30).default([]),
    clients: z.array(z.string().trim().max(120)).max(30).default([]),
  }).default(() => ({ genre: "", specialization: "", tools: [], services: [], clients: [] })),
  avatarAssetId: z.string().uuid().nullable().optional(),
  coverAssetId: z.string().uuid().nullable().optional(),
  contacts: z.record(z.string(), z.string().trim().max(200)).default({}),
  socials: z.array(z.object({ label, url })).max(20).default([]),
  links: z.array(z.object({ label, url })).max(20).default([]),
  status: z.enum(["draft", "public", "hidden"]).default("draft"),
});

export const projectSchema = z.object({
  title: z.string().trim().min(1).max(140),
  description: z.string().trim().max(2000).default(""),
  kind: z.enum(["image", "audio", "3d", "video", "case"]).default("image"),
  categoryId: z.string().uuid().nullable().optional(),
  body: z.string().trim().max(12000).default(""),
  result: z.string().trim().max(4000).default(""),
  coverAssetId: z.string().uuid().nullable().optional(),
  externalLinks: z.array(z.object({ label, url })).max(20).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  visibility: z.enum(["public", "hidden"]).default("public"),
  mediaIds: z.array(z.string().uuid()).max(60).default([]),
});

export const commentSchema = z.object({
  profileId: z.string().uuid(),
  parentId: z.string().uuid().nullable().optional(),
  body: z.string().trim().min(1).max(4000),
});

export const reportSchema = z.object({
  commentId: z.string().uuid().nullable().optional(),
  profileId: z.string().uuid().nullable().optional(),
  reason: z.enum(["spam", "abuse", "offtopic", "other"]),
  details: z.string().trim().max(2000).default(""),
});

export const catalogSchema = z.object({
  q: z.string().trim().max(120).default(""),
  type: z.string().max(40).default(""),
  category: z.string().max(40).default(""),
  sort: z.enum(["relevant", "popular", "new", "discussed"]).default("relevant"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  favorite: z.enum(["0", "1"]).default("0"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
