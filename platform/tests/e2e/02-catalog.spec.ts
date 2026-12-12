import { expect, test } from "@playwright/test";
import { accounts, createProfileViaApi, getTypeByLabel, loginApi, unique } from "./helpers";

test("каталог: поиск, фильтры, сортировка, избранное и пагинация", async ({ page }) => {
  await loginApi(page.request, accounts.owner.email, accounts.owner.password);
  const type = await getTypeByLabel(page, "Компании");
  const searchTerm = unique("Поисковый");
  const specialty = unique("Специализация");

  for (let index = 0; index < 13; index += 1) {
    const slug = unique("catalog-profile");
    await createProfileViaApi(page.request, {
      name: index === 0 ? searchTerm : `Каталог ${index + 1}`, slug, typeId: type.id,
      details: index === 0 ? { specialization: specialty } : undefined,
    });
  }

  await page.goto("/catalog");
  await expect(page.getByTestId("catalog-results")).toBeVisible();

  await page.getByTestId("catalog-search").fill(searchTerm);
  await page.getByRole("button", { name: "Найти" }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === searchTerm);
  await expect(page.getByTestId("profile-card")).toHaveCount(1);

  await page.goto(`/catalog?q=${encodeURIComponent(specialty)}`);
  await expect(page.getByTestId("profile-card")).toHaveCount(1);
  await expect(page.getByTestId("profile-card")).toContainText(specialty);

  await page.goto(`/catalog?type=${type.slug}&sort=new`);
  await expect(page.getByTestId("catalog-search")).toHaveValue("");
  await expect(page.getByTestId("profile-card").first()).toBeVisible();
  const typeFilter = page.getByTestId("catalog-type");
  await expect(typeFilter).toHaveValue(type.slug);

  const favoriteButton = page.locator('[data-testid^="favorite-"]').first();
  const profileId = (await favoriteButton.getAttribute("data-testid"))!.replace("favorite-", "");
  await favoriteButton.click();
  await expect(favoriteButton).toHaveAttribute("aria-pressed", "true");
  await page.goto("/catalog?favorite=1");
  await expect(page.locator(`[data-testid="favorite-${profileId}"]`)).toBeVisible();

  await page.goto("/catalog?sort=new&page=2");
  await expect(page.getByText("Страница 2 из")).toBeVisible();
  await expect(page.getByTestId("profile-card").first()).toBeVisible();

  await page.goto(`/catalog?type=${type.slug}`);
  const specialties = page.getByRole("group", { name: /Специализации/ });
  await expect(specialties).toBeVisible();
  await specialties.getByRole("button", { name: "Агентство", exact: true }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("category") === "agency");
  await expect(page.getByTestId("profile-card").first()).toBeVisible();
});
