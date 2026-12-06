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
  test("redirects unauthenticated users from email verification", async ({ page }) => {
    await page.goto("/verify-email");

    await expect(page).toHaveURL(/\/signin$/);

    await expect(
      page.getByRole("heading", {
        name: "Welcome back",
      }),
    ).toBeVisible();
  });

  test("displays the remember me option", async ({ page }) => {
    await page.goto("/signin");

    await expect(
      page.getByRole("checkbox", {
        name: "Remember me",
      }),
    ).toBeChecked();
  });
  test("redirects unauthenticated users to sign in", async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/signin$/);
  });
  test("navigates to the password reset page", async ({ page }) => {
    await page.goto("/signin");

    await page.getByRole("link", { name: "Forgot password?" }).click();

    await expect(page).toHaveURL(/\/forgot-password$/);

    await expect(page.getByRole("heading", { name: "Forgot password?" })).toBeVisible();

    await expect(page.getByLabel("Email address")).toBeVisible();

    await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  });

  test("returns to sign in from the password reset page", async ({ page }) => {
    await page.goto("/forgot-password");

    await page.getByRole("link", { name: "Back to sign in" }).click();

    await expect(page).toHaveURL(/\/signin$/);
  });
});
