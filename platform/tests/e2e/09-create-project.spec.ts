import { expect, test } from "@playwright/test";
import { accounts, createProfileViaApi, getTypeByLabel, loginApi, unique } from "./helpers";

test("создание проекта: кейс появляется в публичном профиле", async ({ page }) => {
  const slug = unique("e2e-project");
  const title = `Проект ${unique("ready")}`;
  await loginApi(page.request, accounts.owner.email, accounts.owner.password);
  const type = await getTypeByLabel(page, "Компании");
  const profileId = await createProfileViaApi(page.request, { name: "E2E Проекты", slug, typeId: type.id });

  await page.goto(`/dashboard/profiles/${profileId}/projects/new`);
  await page.getByTestId("project-title").fill(title);
  await page.getByTestId("project-kind").selectOption("case");
  await page.locator("#project-description").fill("Краткое описание тестового кейса.");
  await page.locator("#project-body").fill("Полное тело тестового кейса.");
  await page.locator("#project-result").fill("Результат виден в профиле.");
  await page.getByTestId("project-save").click();
  await expect(page).toHaveURL(/created=1/);
  await expect(page.getByTestId("thank-you")).toBeVisible();
  await expect(page.getByText("Проект сохранён.")).toBeVisible();

  await page.goto(`/company/${slug}`);
  await expect(page.getByTestId("public-project").filter({ hasText: title })).toBeVisible();
  await expect(page.getByText("Результат виден в профиле.")).toBeVisible();
});
