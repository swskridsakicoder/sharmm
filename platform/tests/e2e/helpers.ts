import { expect, type Page, type APIRequestContext } from "@playwright/test";

export const accounts = {
  admin: {
    email: process.env.E2E_ADMIN_EMAIL || "e2e-admin@portfolio.local",
    password: process.env.E2E_ADMIN_PASSWORD || "e2e-admin12345",
  },
  owner: {
    email: "e2e-owner@portfolio.local",
    password: process.env.E2E_FIXTURE_PASSWORD || "fixture12345",
  },
  reader: {
    email: "e2e-reader@portfolio.local",
    password: process.env.E2E_FIXTURE_PASSWORD || "fixture12345",
  },
  author: {
    email: "e2e-author@portfolio.local",
    password: process.env.E2E_FIXTURE_PASSWORD || "fixture12345",
  },
};

export const fixtureProfile = {
  path: "/company/severnaya-masterskaya",
  name: "Северная мастерская",
};

export function unique(label: string): string {
  return `${label}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function loginUi(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByTestId("login-email").fill(email);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("header-dashboard")).toBeVisible();
}

export async function loginApi(request: APIRequestContext, email: string, password: string) {
  const response = await request.post("/api/auth/login", { data: { email, password } });
  expect(response.ok(), `login failed for ${email}: ${await response.text()}`).toBe(true);
  return response;
}

export const pngBuffer = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

export async function getTypeByLabel(page: Page, label: string): Promise<{ id: string; slug: string }> {
  await page.goto("/dashboard/profiles/new");
  const option = page.locator('[data-testid="profile-type"] option', { hasText: label }).first();
  const value = await option.getAttribute("value");
  const map: Record<string, string> = {
    "Компании": "company",
    "Музыканты": "musician",
    "3D-художники": "3d_artist",
  };
  if (!value) throw new Error(`profile type not found: ${label}`);
  return { id: value, slug: map[label] ?? "creative" };
}

export async function createProfileViaApi(
  request: APIRequestContext,
  input: {
    name: string; slug: string; typeId: string; status?: "draft" | "public" | "hidden";
    details?: Record<string, unknown>;
  },
): Promise<string> {
  const response = await request.post("/api/profile", {
    data: {
      typeId: input.typeId,
      slug: input.slug,
      name: input.name,
      tagline: "E2E тестовый профиль",
      description: "Профиль создан автоматическим тестом.",
      status: input.status ?? "public",
      details: input.details ?? { specialization: "E2E проверка" },
      contacts: { email: "e2e@portfolio.local", city: "Москва" },
      socials: [],
      links: [],
    },
  });
  expect(response.ok(), await response.text()).toBe(true);
  const data = await response.json();
  return data.id as string;
}

export async function createProjectViaApi(
  request: APIRequestContext,
  profileId: string,
  title: string,
  overrides: Record<string, unknown> = {},
): Promise<string> {
  const response = await request.post("/api/projects", {
    data: {
      profileId,
      title,
      description: "E2E тестовый проект",
      kind: "case",
      body: "Проверка создания и редактирования проекта.",
      result: "Проект отображается в публичном профиле.",
      externalLinks: [],
      metadata: {},
      visibility: "public",
      mediaIds: [],
      ...overrides,
    },
  });
  expect(response.ok(), await response.text()).toBe(true);
  const data = await response.json();
  return data.id as string;
}
