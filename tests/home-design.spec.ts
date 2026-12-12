import { test, expect } from "@playwright/test";

test("home presents catalog space and fits mobile and desktop", async ({
  page,
}) => {
  await page.route("**/api/auth/me", (r) =>
    r.fulfill({ json: { user: null } }),
  );
  await page.goto("/");
  const feature = page.locator(".hero");
  await expect(
    feature.getByRole("link", { name: "دیدن فضاها" }),
  ).toHaveAttribute("href", "/spaces");
  await expect(page.locator(".space-card")).toHaveCount(3);
  await expect(
    page.locator(".space-card").first().locator("img"),
  ).toHaveAttribute("src", /meeting/);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/home-${width}.png`,
      fullPage: true,
    });
  }
  await feature.getByRole("link", { name: "دیدن فضاها" }).click();
  await expect(page).toHaveURL(/\/spaces$/);
});
