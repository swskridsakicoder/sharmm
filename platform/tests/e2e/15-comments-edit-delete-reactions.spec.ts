import { expect, test } from "@playwright/test";
import { accounts, fixtureProfile, loginApi, unique } from "./helpers";

test("комментарии: реакции, редактирование и удаление своего сообщения", async ({ page }) => {
  const body = `E2E редактируемый ${unique("c")}`;
  const updated = `E2E отредактирован ${unique("u")}`;
  await loginApi(page.request, accounts.reader.email, accounts.reader.password);
  const created = await page.request.post("/api/comments", { data: { profileId: await fixtureProfileId(page), body } });
  expect(created.ok(), await created.text()).toBe(true);

  await page.goto(fixtureProfile.path);
  const comment = page.getByTestId("comment-item").filter({ hasText: body });
  await expect(comment).toBeVisible();

  await comment.getByTestId("comment-like").click();
  await expect(comment.getByTestId("comment-like")).toHaveText(/1/);
  await comment.getByTestId("comment-dislike").click();
  await expect(comment.getByTestId("comment-like")).toHaveText(/0/);
  await expect(comment.getByTestId("comment-dislike")).toHaveText(/1/);

  await comment.getByTestId("comment-edit").click();
  await page.getByLabel("Редактирование комментария").fill(updated);
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByTestId("comment-item").filter({ hasText: updated })).toBeVisible();

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByTestId("comment-item").filter({ hasText: updated }).getByTestId("comment-delete").click();
  await expect(page.getByTestId("comment-item").filter({ hasText: updated })).toHaveCount(0);
});

async function fixtureProfileId(page: import("@playwright/test").Page): Promise<string> {
  await page.goto(fixtureProfile.path);
  const favorite = page.locator('[data-testid^="favorite-"]').first();
  return (await favorite.getAttribute("data-testid"))!.replace("favorite-", "");
}
