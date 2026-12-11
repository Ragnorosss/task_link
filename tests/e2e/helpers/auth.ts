import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { randomUUID } from "node:crypto";

export const AUTH_EMULATOR = "http://127.0.0.1:9099";
export const PROJECT_ID = "demo-tasklink";
export const PASSWORD = "Password123!";

interface OobCode {
  email: string;
  oobCode: string;
  oobLink: string;
  requestType: string;
}

interface OobCodesResponse {
  oobCodes?: OobCode[];
}

export async function getEmailActionCode(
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

export async function registerUser(page: Page, email: string, password: string) {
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

export async function verifyEmail(request: APIRequestContext, email: string) {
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

export async function signIn(page: Page, email: string, password: string, rememberMe = true) {
  await page.goto("/signin");

  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);

  await page
    .getByRole("checkbox", {
      name: "Remember me",
    })
    .setChecked(rememberMe);

  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function signOut(page: Page) {
  if (new URL(page.url()).pathname.startsWith("/dashboard")) {
    await page.getByRole("button", { name: "User menu", exact: true }).click();

    await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
  } else {
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
  }

  await expect(page).toHaveURL(/\/signin$/);
}

export async function createVerifiedUser(page: Page, request: APIRequestContext, prefix = "user") {
  const email = `${prefix}-${randomUUID()}@example.com`;

  await registerUser(page, email, PASSWORD);

  await verifyEmail(request, email);

  await page
    .getByRole("button", {
      name: "I've verified my email",
    })
    .click();

  await expect(page).toHaveURL(/\/dashboard$/);

  return {
    email,
    password: PASSWORD,
  };
}
