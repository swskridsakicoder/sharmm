import { expect, test } from "@playwright/test";
import { accounts, fixtureProfile, loginApi, loginUi, unique } from "./helpers";

test("модерация: жалоба обрабатывается, комментарий скрывается и возвращается", async ({ browser, page }) => {
  const body = `E2E модерация ${unique("mod")}`;
  await loginApi(page.request, accounts.author.email, accounts.author.password);
  await page.goto(fixtureProfile.path);
  const profileId = (await page.locator('[data-testid^="favorite-"]').first().getAttribute("data-testid"))!
    .replace("favorite-", "");
  const created = await page.request.post("/api/comments", { data: { profileId, body } });
  expect(created.ok(), await created.text()).toBe(true);
  const commentId = (await created.json()).id as string;
  const reported = await page.request.post(`/api/comments/${commentId}/report`, {
    data: { reason: "spam", details: "E2E проверка модерации" },
  });
  expect(reported.ok(), await reported.text()).toBe(true);

  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await loginUi(adminPage, accounts.admin.email, accounts.admin.password);
  await adminPage.goto("/dashboard/moderation");

  const report = adminPage.getByTestId("report-item").filter({ hasText: body });
  await expect(report).toBeVisible();
  await report.getByRole("button", { name: "Подтвердить" }).click();
  await expect(report).toHaveCount(0);

  const moderationComment = adminPage.getByTestId("moderation-comment").filter({ hasText: body });
  await moderationComment.getByRole("button", { name: "Скрыть" }).click();
  await expect(moderationComment.getByText("hidden")).toBeVisible();

  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  await guestPage.goto(fixtureProfile.path);
  await expect(guestPage.getByTestId("comment-item").filter({ hasText: body })).toHaveCount(0);

  await moderationComment.getByRole("button", { name: "Показать" }).click();
  await expect(moderationComment.getByText("visible")).toBeVisible();
  await guestPage.reload();
  await expect(guestPage.getByTestId("comment-item").filter({ hasText: body })).toBeVisible();
  await guestContext.close();
  await adminContext.close();
});
