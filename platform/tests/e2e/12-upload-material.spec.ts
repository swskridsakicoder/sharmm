import { expect, test } from "@playwright/test";
import { accounts, loginUi, pngBuffer, unique } from "./helpers";

test("библиотека материалов: загрузка и удаление файла", async ({ page }) => {
  await loginUi(page, accounts.owner.email, accounts.owner.password);
  await page.goto("/dashboard/materials");

  const fileName = `${unique("e2e-image")}.png`;
  await page.getByTestId("material-upload").setInputFiles({
    name: fileName,
    mimeType: "image/png",
    buffer: pngBuffer,
  });

  const item = page.getByTestId("material-item").filter({ hasText: fileName });
  await expect(item).toBeVisible();
  const deleteButton = item.locator('[data-testid^="material-delete-"]');
  const testId = await deleteButton.getAttribute("data-testid");
  expect(testId).toMatch(/^material-delete-/);

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByTestId(testId!).click();
  await expect(page.getByTestId("material-item").filter({ hasText: fileName })).toHaveCount(0);
});
