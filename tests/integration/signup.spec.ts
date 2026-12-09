import { test, expect } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";

test("real Django signup through the redesigned form creates a session", async ({ page, context }) => {
  const username = `e2e-${randomUUID()}`;
  const password = randomBytes(32).toString("base64");
  await page.goto("/signup");
  await page.getByLabel("نام کاربری").fill(username);
  await page.getByLabel("رمز عبور", { exact: true }).fill(password);
  await page.getByLabel("تکرار رمز عبور").fill(password);
  await page.getByRole("button", { name: "ثبت‌نام", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(username, { exact: true })).toBeVisible();
  expect((await context.cookies()).find(c => c.name === "kavin_token")?.httpOnly).toBe(true);
  await page.reload();
  await expect(page.getByText(username, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "خروج", exact: true }).click();
  await expect(page.locator(".hero h1")).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: "ورود", exact: true })).toBeVisible();
  expect((await context.cookies()).some(c => c.name === "kavin_token")).toBe(false);
});
