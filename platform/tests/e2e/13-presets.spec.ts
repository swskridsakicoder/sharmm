import { expect, test } from "@playwright/test";
import { accounts, loginUi, unique } from "./helpers";

test("шаблоны аватарки и обложки: выбор копирует файл в библиотеку", async ({ page }) => {
  const slug = unique("e2e-presets");
  await loginUi(page, accounts.owner.email, accounts.owner.password);
  await page.goto("/dashboard/profiles/new");

  await page.getByTestId("avatar-picker").getByTestId("avatar-orbit").click();
  await expect(page.getByTestId("avatar-selection")).not.toHaveValue("");
  await page.getByTestId("cover-picker").getByTestId("cover-atlas").click();
  await expect(page.getByTestId("cover-selection")).not.toHaveValue("");

  await page.getByTestId("profile-type").selectOption({ label: "Компании" });
  await page.getByTestId("profile-name").fill("E2E Шаблоны");
  await page.getByTestId("profile-slug").fill(slug);
  await page.getByTestId("profile-tagline").fill("Проверка шаблонов платформы");
  await page.getByTestId("profile-publish").click();
  await expect(page).toHaveURL(/created=1/);

  await page.goto(`/company/${slug}`);
  await expect(page.locator(".profile-identity__avatar")).toHaveAttribute("src", /\/api\/media\//);
  await expect(page.locator(".profile-cover img")).toHaveAttribute("src", /\/api\/media\//);
});
