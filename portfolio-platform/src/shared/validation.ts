import { z } from 'zod';

export const deviceSchema = z.enum(['desktop', 'tablet', 'mobile']);

export const sectionStyleSchema = z.object({
  color: z.string().max(80).optional(),
  background: z.string().max(160).optional(),
  backgroundImage: z.string().max(600).optional(),
  fontFamily: z.string().max(120).optional(),
  fontSize: z.number().min(8).max(160).optional(),
  fontWeight: z.number().min(100).max(900).optional(),
  lineHeight: z.number().min(0.8).max(3).optional(),
  letterSpacing: z.number().min(-5).max(20).optional(),
  textAlign: z.enum(['left', 'center', 'right']).optional(),
  radius: z.number().min(0).max(120).optional(),
  paddingX: z.number().min(0).max(200).optional(),
  paddingY: z.number().min(0).max(240).optional(),
  marginTop: z.number().min(-120).max(240).optional(),
  marginBottom: z.number().min(-120).max(240).optional(),
  borderWidth: z.number().min(0).max(20).optional(),
  borderColor: z.string().max(80).optional(),
  shadow: z.enum(['none', 'sm', 'md', 'lg', 'glow']).optional(),
  opacity: z.number().min(0).max(1).optional(),
  maxWidth: z.number().min(320).max(2000).optional(),
  minHeight: z.number().min(0).max(1400).optional(),
  columns: z.number().min(1).max(6).optional(),
  gap: z.number().min(0).max(120).optional(),
  animation: z.enum(['none', 'fade', 'rise', 'float']).optional(),
});

export const sectionSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum([
    'hero',
    'richText',
    'image',
    'projectGrid',
    'projectShowcase',
    'audioPlayer',
    'gallery',
    'skills',
    'stats',
    'services',
    'testimonials',
    'contact',
    'cta',
    'spacer',
    'divider',
  ]),
  props: z.record(z.string(), z.unknown()),
  style: sectionStyleSchema,
  responsive: z.record(deviceSchema, sectionStyleSchema.partial()),
  hidden: z.boolean().optional(),
});

export const documentSchema = z.object({
  sections: z.array(sectionSchema).max(120),
});

export const themeSchema = z.object({
  primary: z.string().max(80),
  accent: z.string().max(80),
  background: z.string().max(80),
  surface: z.string().max(80),
  text: z.string().max(80),
  muted: z.string().max(80),
  fontHeading: z.string().max(120),
  fontBody: z.string().max(120),
  radius: z.number().min(0).max(48),
});

export const seoSchema = z.object({
  title: z.string().max(160).optional(),
  description: z.string().max(320).optional(),
  ogImage: z.string().max(600).optional(),
});

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(180),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(2).max(80),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(180),
  password: z.string().min(1).max(128),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  bio: z.string().max(600),
  avatar: z.string().max(600),
});

export const portfolioCreateSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().max(400).default(''),
  templateId: z.string().max(80).optional(),
  mode: z.enum(['template', 'blank']).default('template'),
});

export const portfolioUpdateSchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  description: z.string().max(400).optional(),
  cover: z.string().max(600).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Недопустимый URL')
    .min(3)
    .max(60)
    .optional(),
  theme: themeSchema.optional(),
  customDomain: z.string().max(180).nullable().optional(),
  status: z.enum(['draft', 'published']).optional(),
});

export const pageCreateSchema = z.object({
  title: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Недопустимый URL')
    .min(1)
    .max(60),
  withSections: z.boolean().default(true),
});

export const pageUpdateSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Недопустимый URL')
    .min(1)
    .max(60)
    .optional(),
  isHome: z.boolean().optional(),
  showInNav: z.boolean().optional(),
  seo: seoSchema.optional(),
  document: documentSchema.optional(),
  position: z.number().int().min(0).max(100).optional(),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(140),
  kind: z.enum(['web', 'music', 'visual', 'business', 'other']),
  category: z.string().trim().min(1).max(80),
  description: z.string().max(4000).default(''),
  cover: z.string().max(600).default(''),
  gallery: z.array(z.string().max(600)).max(30).default([]),
  tools: z.array(z.string().max(60)).max(30).default([]),
  links: z
    .array(z.object({ label: z.string().max(80), url: z.string().max(600) }))
    .max(12)
    .default([]),
  meta: z.record(z.string(), z.unknown()).default({}),
  pinned: z.boolean().default(false),
  hidden: z.boolean().default(false),
  portfolioId: z.string().max(80).nullable().optional(),
});

export const templateSaveSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().max(400).default(''),
  category: z.string().max(80).default('Мои шаблоны'),
  theme: themeSchema,
  document: documentSchema,
});

export const mediaUploadSchema = z.object({
  filename: z.string().min(1).max(180),
  mime: z.string().min(1).max(120),
  data: z.string().min(1),
});

export function safeUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|\/|#|data:image\/(png|jpeg|webp|gif);base64,)/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}
