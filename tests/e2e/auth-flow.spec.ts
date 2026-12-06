import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

import { randomUUID } from "node:crypto";

const AUTH_EMULATOR = "http://127.0.0.1:9099";
const PROJECT_ID = "demo-tasklink";
const PASSWORD = "Password123!";
const NEW_PASSWORD = "UpdatedPassword123!";

interface OobCode {
  email: string;
  oobCode: string;
  oobLink: string;
  requestType: string;
}

interface OobCodesResponse {
  oobCodes?: OobCode[];
}

async function getEmailActionCode(
  request: APIRequestContext,
  email: string,
  requestType: string,
): Promise<string> {
  let code = "";

  await expect
    .poll(
      async () => {
        const response = await request.get(
          `${AUTH_EMULATOR}/emulator/v1/projects/${PROJECT_ID}/oobCodes`,
        );

        expect(response.ok()).toBe(true);

        const data: OobCodesResponse = await response.json();

        const item = data.oobCodes?.find(
          (entry) => entry.email === email && entry.requestType === requestType,
        );

        code = item?.oobCode ?? "";

        return code;
      },
      {
        timeout: 15_000,
      },
    )
    .not.toBe("");

  return code;
}

async function registerUser(page: Page, email: string, password: string) {
  await page.goto("/signup");

  await page.getByLabel("Email address").fill(email);

  await page.getByLabel("Password", { exact: true }).fill(password);

  await page.getByLabel("Confirm password").fill(password);

  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/verify-email$/);

  await expect(
    page.getByRole("heading", {
      name: "Verify your email",
    }),
  ).toBeVisible();
}

async function verifyEmail(request: APIRequestContext, email: string) {
  const oobCode = await getEmailActionCode(request, email, "VERIFY_EMAIL");

  const response = await request.post(
    `${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-api-key`,
    {
      data: {
        oobCode,
      },
    },
  );

  expect(response.ok()).toBe(true);
}

async function signIn(page: Page, email: string, password: string, rememberMe = true) {
  await page.goto("/signin");

  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);

  await page.getByRole("checkbox", { name: "Remember me" }).setChecked(rememberMe);

  await page.getByRole("button", { name: "Sign in" }).click();
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();

  await expect(page).toHaveURL(/\/signin$/);
}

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
