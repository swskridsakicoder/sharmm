import { expect, test } from "@playwright/test";
import { accounts, loginUi, unique } from "./helpers";

test("создание профиля: форма публикует типизированную страницу", async ({ page }) => {
  const slug = unique("e2e-company");
  await loginUi(page, accounts.owner.email, accounts.owner.password);

  await page.goto("/dashboard/profiles/new");
  await page.getByTestId("profile-type").selectOption({ label: "Разработчики" });
  const category = page.getByTestId("profile-category");
  await expect(category.locator("option", { hasText: "Front-end" })).toHaveCount(1);
  await expect(category.locator("option", { hasText: "Агентство" })).toHaveCount(0);
  await category.selectOption({ label: "Front-end" });
  await page.getByTestId("profile-type").selectOption({ label: "Компании" });
  await expect(category).toHaveValue("");

  await page.getByTestId("profile-name").fill("E2E Мастерская");
  await page.getByTestId("profile-slug").fill(slug);
  await page.getByTestId("profile-tagline").fill("Проверка публикации профиля");
  await page.getByTestId("profile-description").fill("Профиль создан автоматическим тестом публикации.");
  await page.locator("#profile-services").fill("Промышленный дизайн");
  await page.getByTestId("profile-publish").click();

  await expect(page).toHaveURL(new RegExp(`/dashboard/profiles/[0-9a-f-]+\\?created=1`));
  await expect(page.getByTestId("thank-you")).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").pop();
  expect(id).toBeTruthy();

  await page.goto(`/company/${slug}`);
  await expect(page.getByRole("heading", { name: "E2E Мастерская", level: 1 })).toBeVisible();
  await expect(page.getByText("Промышленный дизайн")).toBeVisible();
});
