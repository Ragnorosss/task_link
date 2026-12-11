import { expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export function uniqueWorkspaceName(prefix = "Workspace") {
  return `${prefix} ${randomUUID().slice(0, 8)}`;
}

export async function openWorkspaces(page: Page) {
  await page.goto("/dashboard/workspaces");

  await expect(
    page.getByRole("heading", {
      name: "Workspaces",
      exact: true,
    }),
  ).toBeVisible();
}

export async function createWorkspace(
  page: Page,
  name: string,
  description = "Workspace created during E2E testing.",
) {
  await openWorkspaces(page);

  await page
    .getByRole("button", {
      name: "New workspace",
      exact: true,
    })
    .first()
    .click();

  const dialog = page.getByRole("dialog");

  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Workspace name").fill(name);

  await dialog.getByLabel(/Description/).fill(description);

  await dialog
    .getByRole("button", {
      name: "Create workspace",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  await expect(
    page.getByRole("heading", {
      name,
      exact: true,
    }),
  ).toBeVisible();
}

export async function openWorkspace(page: Page, name: string) {
  await openWorkspaces(page);

  await page
    .getByRole("heading", {
      name,
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/\/dashboard\/workspaces\/[^/]+$/);

  await expect(
    page.getByRole("heading", {
      name,
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "Team members",
      exact: true,
    }),
  ).toBeVisible();
}

export async function inviteMember(page: Page, email: string, role: "admin" | "member" = "member") {
  await page
    .getByRole("button", {
      name: "Invite member",
      exact: true,
    })
    .click();

  const dialog = page.getByRole("dialog");

  await dialog.getByLabel("Email address").fill(email);

  await dialog
    .getByRole("radio", {
      name: role === "admin" ? /^Admin/ : /^Member/,
    })
    .check();

  await dialog
    .getByRole("button", {
      name: "Create invitation",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();

  await expect(page.getByText(email, { exact: true })).toBeVisible();
}

export async function acceptInvitation(page: Page, workspaceName: string) {
  await page.goto("/dashboard/invitations");

  const invitation = page.getByRole("article").filter({
    has: page.getByRole("heading", {
      name: workspaceName,
      exact: true,
    }),
  });

  await expect(invitation).toBeVisible();

  await invitation
    .getByRole("button", {
      name: "Accept invitation",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/\/dashboard\/workspaces\/[^/]+$/);

  await expect(
    page.getByRole("heading", {
      name: workspaceName,
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "Team members",
      exact: true,
    }),
  ).toBeVisible();
}

export async function performMemberAction(
  page: Page,
  displayName: string,
  action: "Promote to admin" | "Demote to member" | "Remove member",
) {
  await page
    .getByRole("button", {
      name: `Actions for ${displayName}`,
      exact: true,
    })
    .click();

  await page
    .getByRole("menuitem", {
      name: action,
      exact: true,
    })
    .click();

  const dialog = page.getByRole("dialog");

  await dialog
    .getByRole("button", {
      name: "Confirm",
      exact: true,
    })
    .click();

  await expect(dialog).not.toBeVisible();
}
