import { expect, test } from "@playwright/test";
import { accounts, loginUi } from "./helpers";

test("вход и выход: сессия создаётся и удаляется", async ({ page }) => {
  await loginUi(page, accounts.owner.email, accounts.owner.password);
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.getByTestId("header-dashboard")).toHaveCount(0);
  await expect(page.getByTestId("header-register")).toBeVisible();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
