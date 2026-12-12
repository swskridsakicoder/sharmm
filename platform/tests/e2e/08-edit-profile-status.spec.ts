import { expect, test } from "@playwright/test";
import { accounts, createProfileViaApi, getTypeByLabel, loginApi, unique } from "./helpers";

test("редактирование профиля и статуса: скрытый профиль недоступен гостю", async ({ browser, page }) => {
  const slug = unique("e2e-edit");
  await loginApi(page.request, accounts.owner.email, accounts.owner.password);
  const type = await getTypeByLabel(page, "Компании");
  const profileId = await createProfileViaApi(page.request, {
    name: "До редактирования", slug, typeId: type.id,
  });

  await page.goto(`/dashboard/profiles/${profileId}`);
  await expect(page.getByTestId("profile-slug")).toHaveAttribute("readonly", "");
  await page.getByTestId("profile-name").fill("После редактирования");
  await page.getByTestId("profile-tagline").fill("Обновлённая подпись E2E");
  await page.getByTestId("profile-save").click();
  await expect(page.getByText("Изменения сохранены.")).toBeVisible();

  await page.goto(`/company/${slug}`);
  await expect(page.getByRole("heading", { name: "После редактирования", level: 1 })).toBeVisible();

  await page.goto("/dashboard");
  await page.getByTestId(`status-${profileId}`).selectOption("hidden");
  await expect(page.getByTestId(`status-${profileId}`)).toHaveValue("hidden");

  const guest = await browser.newContext();
  const guestPage = await guest.newPage();
  const response = await guestPage.goto(`/company/${slug}`);
  expect(response?.status()).toBe(404);
  await guest.close();
});
