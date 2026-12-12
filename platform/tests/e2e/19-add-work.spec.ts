import { expect, test } from "@playwright/test";
import {
  accounts, createProfileViaApi, getTypeByLabel, loginApi, unique,
} from "./helpers";

test("мои работы: добавление проекта из общей вкладки", async ({ page }) => {
  const slug = unique("e2e-works");
  const profileName = "E2E Работы";
  const title = `Работа ${unique("works")}`;
  await loginApi(page.request, accounts.owner.email, accounts.owner.password);
  const type = await getTypeByLabel(page, "Компании");
  const profileId = await createProfileViaApi(page.request, { name: profileName, slug, typeId: type.id });

  await page.goto("/dashboard/projects");
  await expect(page.getByTestId("all-projects")).toBeVisible();
  await page.getByTestId("add-work").first().click();
  await expect(page).toHaveURL(/\/dashboard\/projects\/new$/);

  const choice = page.getByTestId("work-profile-choice").filter({ hasText: profileName });
  if (await choice.count()) {
    await choice.click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/profiles/${profileId}/projects/new`));
  }

  await page.getByTestId("project-title").fill(title);
  await page.getByTestId("project-kind").selectOption("case");
  await page.locator("#project-description").fill("Работа добавлена из вкладки «Мои проекты».");
  await page.locator("#project-body").fill("Проверка создания работы из общего списка.");
  await page.getByTestId("project-save").click();

  await expect(page).toHaveURL(/created=1/);
  await expect(page.getByTestId("thank-you")).toBeVisible();

  await page.goto(`/company/${slug}`);
  await expect(page.getByTestId("public-project").filter({ hasText: title })).toBeVisible();
});
