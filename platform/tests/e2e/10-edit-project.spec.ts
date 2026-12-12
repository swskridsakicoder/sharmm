import { expect, test } from "@playwright/test";
import {
  accounts, createProfileViaApi, createProjectViaApi, getTypeByLabel, loginApi, unique,
} from "./helpers";

test("редактирование проекта: изменение видно в публичном профиле", async ({ page }) => {
  const slug = unique("e2e-edit-project");
  const original = `Оригинал ${unique("one")}`;
  const updated = `Обновлён ${unique("two")}`;
  await loginApi(page.request, accounts.owner.email, accounts.owner.password);
  const type = await getTypeByLabel(page, "Компании");
  const profileId = await createProfileViaApi(page.request, { name: "E2E Редактор", slug, typeId: type.id });
  const projectId = await createProjectViaApi(page.request, profileId, original);

  await page.goto(`/dashboard/profiles/${profileId}/projects/${projectId}`);
  await page.getByTestId("project-title").fill(updated);
  await page.getByTestId("project-save").click();
  await expect(page.getByText("Проект сохранён.")).toBeVisible();

  await page.goto(`/company/${slug}`);
  await expect(page.getByTestId("public-project").filter({ hasText: updated })).toBeVisible();
  await expect(page.getByTestId("public-project").filter({ hasText: original })).toHaveCount(0);
});
