import { test, expect } from "@playwright/test";

test("mobile account navigation preserves theme and focuses the active form", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.route("**/api/auth/me", (r) =>
    r.fulfill({ json: { user: null } }),
  );
  const hydrationErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  await page.goto("/login");
  await page
    .getByRole("link", { name: "ساخت حساب کاربری", exact: true })
    .click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await expect(page.locator("[data-mode]")).toHaveCSS("color-scheme", "dark");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("نام کاربری")).toBeFocused();
  await page.getByRole("link", { name: "ورود به حساب", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(hydrationErrors).toEqual([]);
});

test("signup displays backend field errors in the shared layout", async ({
  page,
}) => {
  await page.route("**/api/auth/me", (r) =>
    r.fulfill({ json: { user: null } }),
  );
  await page.route("**/api/auth/register", (r) =>
    r.fulfill({
      status: 400,
      json: {
        detail: "اطلاعات نامعتبر است",
        errors: { username: ["این نام کاربری قبلاً ثبت شده است"] },
      },
    }),
  );
  await page.goto("/signup");
  await page.getByLabel("نام کاربری").fill("preview-user");
  await page.getByLabel("رمز عبور", { exact: true }).fill("Preview-test-123!");
  await page.getByLabel("تکرار رمز عبور").fill("Preview-test-123!");
  await page.getByRole("button", { name: "ثبت‌نام", exact: true }).click();
  await expect(
    page.getByText("این نام کاربری قبلاً ثبت شده است"),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
});
