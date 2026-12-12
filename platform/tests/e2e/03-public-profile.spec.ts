import { expect, test } from "@playwright/test";
import { fixtureProfile } from "./helpers";

test("публичный профиль: тип компании, проекты и тип музыканта", async ({ page }) => {
  await page.goto(fixtureProfile.path);

  await expect(page.getByRole("heading", { name: fixtureProfile.name, level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Реализованные проекты" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Команда" })).toBeVisible();
  await expect(page.getByTestId("public-project")).toHaveCount(2);
  await expect(page.getByTestId("comment-list")).toBeVisible();
  await expect(page.getByTestId("comment-form")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "войдите в аккаунт" })).toBeVisible();

  await page.goto("/musician/tikhiy-signal");
  await expect(page.getByTestId("audio-player").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Релизы и композиции" })).toBeVisible();
});
