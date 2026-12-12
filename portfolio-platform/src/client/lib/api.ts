import type {
  AssetRecord,
  PageDocument,
  PageRecord,
  PortfolioRecord,
  ProjectRecord,
  PublicPortfolio,
  TemplateRecord,
  Theme,
  UserRecord,
} from '@/shared/types';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload.error === 'string' ? payload.error : 'Ошибка запроса';
    throw new ApiError(response.status, message);
  }
  return payload as T;
}

function body(value: unknown): { body: string } {
  return { body: JSON.stringify(value) };
}

export interface PageInput {
  title: string;
  slug: string;
  withSections?: boolean;
}

export interface PortfolioInput {
  title: string;
  description?: string;
  templateId?: string;
  mode?: 'template' | 'blank';
}

export interface ProjectInput {
  title: string;
  kind: ProjectRecord['kind'];
  category: string;
  description?: string;
  cover?: string;
  gallery?: string[];
  tools?: string[];
  links?: { label: string; url: string }[];
  meta?: Record<string, unknown>;
  pinned?: boolean;
  hidden?: boolean;
  portfolioId?: string | null;
}

export const api = {
  auth: {
    me: () => request<{ user: UserRecord }>('/auth/me'),
    register: (input: { email: string; password: string; displayName: string }) =>
      request<{ user: UserRecord }>('/auth/register', { method: 'POST', ...body(input) }),
    login: (input: { email: string; password: string }) =>
      request<{ user: UserRecord }>('/auth/login', { method: 'POST', ...body(input) }),
    logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    updateProfile: (input: { displayName: string; bio: string; avatar: string }) =>
      request<{ user: UserRecord }>('/auth/profile', { method: 'PATCH', ...body(input) }),
  },
  portfolios: {
    list: () => request<{ portfolios: PortfolioRecord[] }>('/portfolios'),
    get: (id: string) => request<{ portfolio: PortfolioRecord }>(`/portfolios/${id}`),
    create: (input: PortfolioInput) =>
      request<{ portfolio: PortfolioRecord }>('/portfolios', { method: 'POST', ...body(input) }),
    update: (id: string, input: Partial<PortfolioInput & { slug: string; cover: string; theme: Theme; status: 'draft' | 'published'; customDomain: string | null }>) =>
      request<{ portfolio: PortfolioRecord }>(`/portfolios/${id}`, { method: 'PATCH', ...body(input) }),
    remove: (id: string) => request<{ ok: boolean }>(`/portfolios/${id}`, { method: 'DELETE' }),
    duplicate: (id: string) => request<{ portfolio: PortfolioRecord }>(`/portfolios/${id}/duplicate`, { method: 'POST' }),
    addPage: (id: string, input: PageInput) =>
      request<{ page: PageRecord }>(`/portfolios/${id}/pages`, { method: 'POST', ...body(input) }),
    reorderPages: (id: string, ids: string[]) =>
      request<{ pages: PageRecord[] }>(`/portfolios/${id}/pages/reorder`, { method: 'POST', ...body({ ids }) }),
    updatePage: (pageId: string, input: Partial<PageInput & { isHome: boolean; showInNav: boolean; seo: PageRecord['seo']; document: PageDocument; position: number }>) =>
      request<{ page: PageRecord }>(`/portfolios/pages/${pageId}`, { method: 'PATCH', ...body(input) }),
    removePage: (pageId: string) => request<{ ok: boolean }>(`/portfolios/pages/${pageId}`, { method: 'DELETE' }),
  },
  projects: {
    list: (params?: { portfolioId?: string; kind?: string }) => {
      const query = new URLSearchParams(params as Record<string, string>).toString();
      return request<{ projects: ProjectRecord[] }>(`/projects${query ? `?${query}` : ''}`);
    },
    get: (id: string) => request<{ project: ProjectRecord }>(`/projects/${id}`),
    create: (input: ProjectInput) => request<{ project: ProjectRecord }>('/projects', { method: 'POST', ...body(input) }),
    update: (id: string, input: Partial<ProjectInput>) =>
      request<{ project: ProjectRecord }>(`/projects/${id}`, { method: 'PATCH', ...body(input) }),
    remove: (id: string) => request<{ ok: boolean }>(`/projects/${id}`, { method: 'DELETE' }),
  },
  templates: {
    list: () => request<{ templates: TemplateRecord[] }>('/templates'),
    get: (slug: string) => request<{ template: TemplateRecord }>(`/templates/${slug}`),
    save: (input: { name: string; description?: string; category?: string; theme: Theme; document: PageDocument }) =>
      request<{ template: TemplateRecord }>('/templates', { method: 'POST', ...body(input) }),
    remove: (id: string) => request<{ ok: boolean }>(`/templates/${id}`, { method: 'DELETE' }),
  },
  public: {
    get: (slug: string) => request<PublicPortfolio>(`/public/${slug}`),
    slugCheck: (slug: string) => request<{ available: boolean }>(`/public/slug-check?slug=${encodeURIComponent(slug)}`),
  },
  media: {
    upload: async (file: File): Promise<{ url: string; asset: AssetRecord }> => {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
        reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
        reader.readAsDataURL(file);
      });
      return request<{ url: string; asset: AssetRecord }>('/media/upload', {
        method: 'POST',
        ...body({ filename: file.name, mime: file.type || 'application/octet-stream', data }),
      });
    },
  },
};
