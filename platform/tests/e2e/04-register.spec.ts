import { expect, test } from "@playwright/test";
import { unique } from "./helpers";

test("регистрация: новый аккаунт попадает в кабинет", async ({ page }) => {
  const suffix = unique("e2e-user").replace(/[^a-z0-9]/gi, "").slice(0, 12);
  const email = `${suffix}@portfolio.local`;
  const username = suffix;

  await page.goto("/register");
  await page.getByTestId("register-name").fill("Тестовый автор");
  await page.getByTestId("register-username").fill(username);
  await page.getByTestId("register-email").fill(email);
  await page.getByTestId("register-password").fill("e2e-password-123");
  await page.getByTestId("register-submit").click();

  await expect(page).toHaveURL(/\/dashboard\?welcome=1$/);
  await expect(page.getByTestId("header-dashboard")).toBeVisible();
  await expect(page.getByTestId("thank-you")).toBeVisible();
  await page.goto("/dashboard/settings");
  await expect(page.getByTestId("account-name")).toHaveValue("Тестовый автор");
});
