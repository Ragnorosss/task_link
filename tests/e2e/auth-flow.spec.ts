import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

import {
  AUTH_EMULATOR,
  PASSWORD,
  getEmailActionCode,
  registerUser,
  verifyEmail,
  signIn,
  signOut,
} from "./helpers/auth";

const NEW_PASSWORD = "UpdatedPassword123!";

test.describe("Full Firebase authentication flow", () => {
  test.skip(
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS !== "true",
    "Requires Firebase emulators",
  );

  test("registers, verifies email, signs out and signs in again", async ({ page, request }) => {
    const email = `user-${randomUUID()}@example.com`;

    await registerUser(page, email, PASSWORD);

    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/verify-email$/);

    await verifyEmail(request, email);

    await page
      .getByRole("button", {
        name: "I've verified my email",
      })
      .click();

    await expect(page).toHaveURL(/\/dashboard$/);

    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

    await page.reload();

    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

    await page.goto("/signin");

    await expect(page).toHaveURL(/\/dashboard$/);

    await signOut(page);
    await expect(page.getByRole("button", { name: "User menu", exact: true })).toBeVisible();
    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/signin$/);

    await signIn(page, email, PASSWORD);

    await expect(page).toHaveURL(/\/dashboard$/);

    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  });

  test("resets a password and signs in with the new password", async ({ page, request }) => {
    const email = `reset-${randomUUID()}@example.com`;

    await registerUser(page, email, PASSWORD);

    await verifyEmail(request, email);

    await page
      .getByRole("button", {
        name: "I've verified my email",
      })
      .click();

    await expect(page).toHaveURL(/\/dashboard$/);

    await signOut(page);

    await page.goto("/forgot-password");

    await page.getByLabel("Email address").fill(email);

    await page.getByRole("button", { name: "Send reset link" }).click();

    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

    const oobCode = await getEmailActionCode(request, email, "PASSWORD_RESET");

    const response = await request.post(
      `${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=demo-api-key`,
      {
        data: {
          oobCode,
          newPassword: NEW_PASSWORD,
        },
      },
    );

    expect(response.ok()).toBe(true);

    await signIn(page, email, PASSWORD);

    await expect(
      page.getByRole("alert").filter({
        hasText: "Invalid email or password.",
      }),
    ).toBeVisible();

    await signIn(page, email, NEW_PASSWORD);

    await expect(page).toHaveURL(/\/dashboard$/);

    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  });

  test("redirects unverified users away from guest routes", async ({ page }) => {
    const email = `unverified-${randomUUID()}@example.com`;

    await registerUser(page, email, PASSWORD);

    for (const route of ["/signin", "/signup", "/forgot-password", "/dashboard"]) {
      await page.goto(route);

      await expect(page).toHaveURL(/\/verify-email$/);
    }

    await signOut(page);
  });
});
