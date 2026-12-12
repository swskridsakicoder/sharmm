import { expect, test } from "@playwright/test";
import { accounts, fixtureProfile, loginUi, unique } from "./helpers";

test("комментарии: публикация и вложенный ответ после входа", async ({ page }) => {
  const body = `E2E комментарий ${unique("comment")}`;
  const reply = `E2E ответ ${unique("reply")}`;
  await loginUi(page, accounts.reader.email, accounts.reader.password);
  await page.goto(fixtureProfile.path);

  await page.getByTestId("comment-input").fill(body);
  await page.getByTestId("comment-submit").click();
  const root = page.getByTestId("comment-item").filter({ hasText: body });
  await expect(root).toBeVisible();

  await root.getByTestId("reply-button").first().click();
  await root.getByTestId("reply-input").first().fill(reply);
  await root.getByTestId("reply-submit").first().click();
  await expect(page.getByText(reply, { exact: true })).toBeVisible();
});
