import { expect, test } from "@playwright/test";
import { accounts } from "./helpers";

test("восстановление пароля: запрос и защита от неверного токена", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByTestId("forgot-email").fill(accounts.owner.email);
  await page.getByTestId("forgot-submit").click();
  await expect(page.getByTestId("auth-message")).toContainText("ссылка отправлена");

  await page.goto("/reset-password?token=e2e-invalid-token-0123456789");
  await page.getByTestId("reset-password").fill("new-password-123");
  await page.getByTestId("reset-submit").click();
  await expect(page.getByTestId("auth-error")).toBeVisible();
  await expect(page).toHaveURL(/\/reset-password/);
});
