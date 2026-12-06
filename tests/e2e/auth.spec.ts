import { expect, test } from "@playwright/test";

test.describe("Authentication", () => {
  test("displays the sign-in page", async ({ page }) => {
    await page.goto("/signin");

    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  });

  test("navigates to the sign-up page", async ({ page }) => {
    await page.goto("/signin");

    await page
      .getByRole("link", {
        name: "Create account",
      })
      .click();

    await expect(page).toHaveURL(/\/signup$/);

    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  });

  test("redirects unauthenticated users to sign in", async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/signin$/);
  });
});
