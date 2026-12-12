import { expect, test } from "@playwright/test";

test("главная: герой, подборки и базовые секции", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");

  await expect(page.getByTestId("hero-search")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("profile-card").first()).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();

  expect(errors).toEqual([]);
});
