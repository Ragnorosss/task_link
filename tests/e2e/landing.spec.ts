import { expect, test } from "@playwright/test";

test.describe("Landing page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("displays the landing page", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /great work starts with clarity/i,
      }),
    ).toBeVisible();
  });

  test("navigates to sign up", async ({ page }) => {
    await page.getByRole("main").getByRole("link", { name: "Get started", exact: true }).click();

    await expect(page).toHaveURL(/\/signup$/);
  });

  test("navigates to sign in", async ({ page }) => {
    await page.getByRole("banner").getByRole("link", { name: "Sign in", exact: true }).click();

    await expect(page).toHaveURL(/\/signin$/);
  });

  test("navigates to the features section", async ({ page }) => {
    await page.getByRole("link", { name: "Explore features" }).click();

    await expect(page).toHaveURL(/#features$/);
    await expect(page.locator("#features")).toBeInViewport();
  });

  test("scrolls back to the top", async ({ page }) => {
    await page.evaluate(() => {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      });
    });

    const scrollButton = page.getByRole("button", {
      name: "Scroll to top",
    });

    await expect(scrollButton).toBeVisible();

    await scrollButton.click();

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);

    await expect(scrollButton).not.toBeVisible();
  });

  test("does not overflow horizontally on mobile", async ({ page }) => {
    await page.setViewportSize({
      width: 390,
      height: 844,
    });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
  });

  test("respects reduced motion preferences", async ({ page }) => {
    await page.emulateMedia({
      reducedMotion: "reduce",
    });

    await page.reload();

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  });
});
