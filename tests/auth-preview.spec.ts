import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: null } }),
  );
});

test("desktop preview keeps its height and follows system theme", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/auth-preview");
  const card = page.locator("[data-mode]");
  const night = page.locator('img[src*="workspace-night"]');
  await expect(page.locator('[data-night-ready="true"]')).toHaveCount(1);
  await expect(night).toHaveCSS("opacity", "0");
  const height = (await card.boundingBox())!.height;
  const toggle = page.getByRole("button", {
    name: "ساخت حساب کاربری",
    exact: true,
  });
  await toggle.click();
  await expect(page.getByLabel("ایمیل — اختیاری")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "ورود به حساب", exact: true }),
  ).toBeFocused();
  expect(Math.abs((await card.boundingBox())!.height - height)).toBeLessThan(2);
  await expect(
    page.getByRole("button", { name: "ثبت‌نام — نمونهٔ نمایشی" }),
  ).toBeDisabled();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(night).toHaveCSS("opacity", "1");
  await expect(card).toHaveCSS("color-scheme", "dark");
  await card.screenshot({ path: "test-results/auth-preview-desktop-dark.png" });
  await page.emulateMedia({ colorScheme: "light" });
  await expect(night).toHaveCSS("opacity", "0");
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`mobile switch scrolls and focuses the new form (${reducedMotion})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion, colorScheme: "dark" });
    await page.goto("/auth-preview");
    await expect(
      page.getByRole("heading", { name: "ورود به کاوین", exact: true }),
    ).not.toBeFocused();
    for (const [button, title] of [
      ["ساخت حساب کاربری", "ساخت حساب کاربری"],
      ["ورود به حساب", "ورود به کاوین"],
    ]) {
      await page.getByRole("button", { name: button, exact: true }).click();
      const heading = page.getByRole("heading", { name: title, exact: true });
      await expect(heading).toBeFocused();
      await expect
        .poll(async () => (await heading.boundingBox())!.y)
        .toBeLessThan(150);
      await expect(heading).toBeInViewport();
      await page.keyboard.press("Tab");
      await expect(
        page
          .locator("[data-mode] > section > div:not([inert])")
          .getByLabel("نام کاربری", { exact: true }),
      ).toBeFocused();
    }
    for (const width of [320, 390, 600]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    if (reducedMotion === "reduce") {
      // Global reduced-motion CSS uses 0.01ms rather than an exact zero.
      const duration = await page
        .locator("[data-night-ready] img")
        .last()
        .evaluate((image) =>
          parseFloat(getComputedStyle(image).transitionDuration),
        );
      expect(duration).toBeLessThanOrEqual(0.001);
    }
  });
}
