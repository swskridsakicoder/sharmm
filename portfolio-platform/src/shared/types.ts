export type Device = 'desktop' | 'tablet' | 'mobile';

export type SectionType =
  | 'hero'
  | 'richText'
  | 'image'
  | 'projectGrid'
  | 'projectShowcase'
  | 'audioPlayer'
  | 'gallery'
  | 'skills'
  | 'stats'
  | 'services'
  | 'testimonials'
  | 'contact'
  | 'cta'
  | 'spacer'
  | 'divider';

export type TextAlign = 'left' | 'center' | 'right';
export type AnimationName = 'none' | 'fade' | 'rise' | 'float';
export type ShadowName = 'none' | 'sm' | 'md' | 'lg' | 'glow';

export interface SectionStyle {
  color?: string;
  background?: string;
  backgroundImage?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: TextAlign;
  radius?: number;
  paddingX?: number;
  paddingY?: number;
  marginTop?: number;
  marginBottom?: number;
  borderWidth?: number;
  borderColor?: string;
  shadow?: ShadowName;
  opacity?: number;
  maxWidth?: number;
  minHeight?: number;
  columns?: number;
  gap?: number;
  animation?: AnimationName;
}

export type ResponsiveStyle = Partial<Record<Device, Partial<SectionStyle>>>;

export interface Section {
  id: string;
  type: SectionType;
  props: Record<string, unknown>;
  style: SectionStyle;
  responsive: ResponsiveStyle;
  hidden?: boolean;
}

export interface PageDocument {
  sections: Section[];
}

export interface Theme {
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  fontHeading: string;
  fontBody: string;
  radius: number;
}

export interface SeoSettings {
  title?: string;
  description?: string;
  ogImage?: string;
}

export interface PageRecord {
  id: string;
  portfolioId: string;
  title: string;
  slug: string;
  isHome: boolean;
  showInNav: boolean;
  seo: SeoSettings;
  document: PageDocument;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export type PortfolioStatus = 'draft' | 'published';

export interface PortfolioRecord {
  id: string;
  userId: string;
  title: string;
  slug: string;
  description: string;
  cover: string;
  theme: Theme;
  status: PortfolioStatus;
  customDomain: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  pages?: PageRecord[];
}

export type ProjectKind = 'web' | 'music' | 'visual' | 'business' | 'other';

export interface ProjectRecord {
  id: string;
  userId: string;
  portfolioId: string | null;
  title: string;
  slug: string;
  kind: ProjectKind;
  category: string;
  description: string;
  cover: string;
  gallery: string[];
  tools: string[];
  links: { label: string; url: string }[];
  meta: Record<string, unknown>;
  pinned: boolean;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AssetRecord {
  id: string;
  userId: string;
  filename: string;
  mime: string;
  size: number;
  path: string;
  createdAt: string;
}

export interface TemplateRecord {
  id: string;
  userId: string | null;
  slug: string;
  name: string;
  category: string;
  description: string;
  preview: string;
  theme: Theme;
  document: PageDocument;
  isPublic: boolean;
  createdAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  displayName: string;
  bio: string;
  avatar: string;
  createdAt: string;
}

export interface PublicPortfolio {
  portfolio: PortfolioRecord;
  pages: PageRecord[];
  projects: ProjectRecord[];
}

export interface SaveStatus {
  state: 'idle' | 'saving' | 'saved' | 'error';
  message?: string;
}
