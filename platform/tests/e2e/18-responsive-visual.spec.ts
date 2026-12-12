import { mkdir } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { accounts, fixtureProfile, loginUi } from "./helpers";

const widths = [375, 768, 1440];
const screenshotDir = path.resolve("test-results", "visual");

test("визуальная проверка: 375, 768 и 1440 px", async ({ page }) => {
  await mkdir(screenshotDir, { recursive: true });
  await loginUi(page, accounts.owner.email, accounts.owner.password);

  const pages = [
    { name: "home", path: "/", marker: "hero-search" },
    { name: "catalog", path: "/catalog", marker: "catalog-results" },
    { name: "profile", path: fixtureProfile.path, marker: "comment-list" },
    { name: "dashboard", path: "/dashboard", marker: "dashboard-create-profile" },
  ];

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const item of pages) {
      await page.goto(item.path);
      await expect(page.getByTestId(item.marker)).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${item.name} at ${width}px overflows by ${overflow}px`).toBeLessThanOrEqual(1);
      await page.screenshot({ path: path.join(screenshotDir, `${item.name}-${width}.png`), fullPage: false });
    }
  }
});
