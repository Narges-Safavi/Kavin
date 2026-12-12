// Run the same browser scenarios against the real Django server.
import "../spaces-filters.spec";

import { expect, test } from "@playwright/test";

test("Persian search finds آفتاب when the user types افتاب", async ({
  page,
}) => {
  await page.goto("/spaces");
  await page.getByLabel("دنبال چه فضایی هستی؟").fill("افتاب");
  await expect(page.locator(".space-card")).toHaveCount(1);
  await expect(page.locator(".space-card")).toContainText("اتاق جلسه آفتاب");
});
