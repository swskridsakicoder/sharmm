import { expect, test } from "@playwright/test";
import {
  accounts, createProfileViaApi, createProjectViaApi, getTypeByLabel, loginApi, unique,
} from "./helpers";

test("скрытие и удаление проекта: публичный профиль обновляется", async ({ page }) => {
  const slug = unique("e2e-visibility");
  const hidden = `Скрытый ${unique("a")}`;
  const deleted = `Удалённый ${unique("b")}`;
  await loginApi(page.request, accounts.owner.email, accounts.owner.password);
  const type = await getTypeByLabel(page, "Компании");
  const profileId = await createProfileViaApi(page.request, { name: "E2E Видимость", slug, typeId: type.id });
  const hiddenId = await createProjectViaApi(page.request, profileId, hidden);
  const deletedId = await createProjectViaApi(page.request, profileId, deleted);

  await page.goto(`/dashboard/profiles/${profileId}/projects/${hiddenId}`);
  await page.locator("#project-visibility").selectOption("hidden");
  await page.getByTestId("project-save").click();
  await expect(page.getByText("Проект сохранён.")).toBeVisible();

  await page.goto(`/company/${slug}`);
  await expect(page.getByTestId("public-project").filter({ hasText: hidden })).toHaveCount(0);
  await expect(page.getByTestId("public-project").filter({ hasText: deleted })).toBeVisible();

  page.once("dialog", (dialog) => void dialog.accept());
  await page.goto(`/dashboard/profiles/${profileId}/projects/${deletedId}`);
  await page.getByTestId("project-delete").click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto(`/company/${slug}`);
  await expect(page.getByTestId("public-project").filter({ hasText: deleted })).toHaveCount(0);
});
