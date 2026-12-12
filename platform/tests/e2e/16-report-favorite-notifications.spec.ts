import { expect, test } from "@playwright/test";
import { accounts, fixtureProfile, loginUi, unique } from "./helpers";

test("жалоба, избранное и уведомления владельца", async ({ browser, page }) => {
  const body = `E2E жалоба ${unique("report")}`;
  await loginUi(page, accounts.reader.email, accounts.reader.password);
  await page.goto(fixtureProfile.path);
  const favorite = page.locator('[data-testid^="favorite-"]').first();
  const profileId = (await favorite.getAttribute("data-testid"))!.replace("favorite-", "");

  if ((await favorite.getAttribute("aria-pressed")) !== "true") {
    await favorite.click();
    await expect(favorite).toHaveAttribute("aria-pressed", "true");
  }
  await page.goto("/dashboard/favorites");
  await expect(page.getByTestId("favorite-list")).toContainText(fixtureProfile.name);

  const created = await page.request.post("/api/comments", {
    data: { profileId, body },
  });
  expect(created.ok(), await created.text()).toBe(true);
  const commentId = (await created.json()).id as string;

  await page.goto(fixtureProfile.path);
  await expect(page.getByTestId("comment-item").filter({ hasText: body })).toBeVisible();
  const reported = await page.request.post(`/api/comments/${commentId}/report`, {
    data: { reason: "spam", details: "E2E проверка" },
  });
  expect(reported.ok(), await reported.text()).toBe(true);

  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  await loginUi(ownerPage, accounts.owner.email, accounts.owner.password);
  await ownerPage.goto("/dashboard/notifications");
  await expect(ownerPage.getByTestId("notification-item").filter({ hasText: "Новый комментарий" }).first()).toBeVisible();
  await ownerPage.getByTestId("mark-all-notifications").click();
  await expect(ownerPage.locator('[data-testid="notification-item"][data-unread="true"]')).toHaveCount(0);
  await ownerContext.close();

  expect(commentId).toBeTruthy();
});
