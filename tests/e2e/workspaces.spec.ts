import { expect, test as base, type Page, type APIRequestContext } from "@playwright/test";

import { createVerifiedUser } from "./helpers/auth";

import {
  uniqueWorkspaceName,
  openWorkspaces,
  createWorkspace,
  openWorkspace,
  inviteMember,
  acceptInvitation,
  performMemberAction,
} from "./helpers/workspace";

const test = base.extend<{
  memberPage: Page;
}>({
  memberPage: async ({ browser, baseURL }, providePage) => {
    const context = await browser.newContext({
      baseURL,
    });

    try {
      const page = await context.newPage();

      await providePage(page);
    } finally {
      await context.close();
    }
  },
});

async function setupWorkspace(page: Page, request: APIRequestContext) {
  const owner = await createVerifiedUser(page, request, "owner");

  const workspaceName = uniqueWorkspaceName();

  await createWorkspace(page, workspaceName);

  await openWorkspace(page, workspaceName);

  return {
    owner,
    workspaceName,
    workspaceURL: page.url(),
  };
}

async function setupCollaboration(page: Page, memberPage: Page, request: APIRequestContext) {
  const workspace = await setupWorkspace(page, request);

  const member = await createVerifiedUser(memberPage, request, "member");

  await inviteMember(page, member.email);

  await acceptInvitation(memberPage, workspace.workspaceName);

  const memberName = member.email.split("@")[0]!;

  await expect(page.getByText(memberName, { exact: true })).toBeVisible();

  return {
    ...workspace,
    member,
    memberName,
  };
}

test.describe("Workspace management", () => {
  test.skip(
    process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS !== "true",
    "Requires Firebase emulators",
  );

  test.describe.configure({
    timeout: 90_000,
  });

  test("creates a workspace and persists it after reload", async ({ page, request }) => {
    const { workspaceName } = await setupWorkspace(page, request);

    await page.reload();

    await expect(
      page.getByRole("heading", {
        name: workspaceName,
        exact: true,
        level: 1,
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("button", {
        name: "Edit workspace",
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: "Team members",
        exact: true,
      }),
    ).toBeVisible();

    await openWorkspaces(page);

    await expect(
      page.getByRole("heading", {
        name: workspaceName,
        exact: true,
      }),
    ).toBeVisible();
  });

  test("updates workspace name and description", async ({ page, request }) => {
    await setupWorkspace(page, request);

    const updatedName = uniqueWorkspaceName("Updated");
    const updatedDescription = "Updated workspace description.";

    await page
      .getByRole("button", {
        name: "Edit workspace",
        exact: true,
      })
      .click();

    const dialog = page.getByRole("dialog");

    await dialog.getByLabel("Workspace name").fill(updatedName);

    await dialog.getByLabel("Description").fill(updatedDescription);

    await dialog
      .getByRole("button", {
        name: "Save changes",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: updatedName,
        exact: true,
        level: 1,
      }),
    ).toBeVisible();

    await expect(
      page.getByText(updatedDescription, {
        exact: true,
      }),
    ).toBeVisible();

    await page.reload();

    await expect(
      page.getByRole("heading", {
        name: updatedName,
        exact: true,
        level: 1,
      }),
    ).toBeVisible();

    await expect(
      page.getByText(updatedDescription, {
        exact: true,
      }),
    ).toBeVisible();
  });

  test("searches and switches between workspaces", async ({ page, request }) => {
    await createVerifiedUser(page, request);

    const first = uniqueWorkspaceName("Engineering");
    const second = uniqueWorkspaceName("Design");

    await createWorkspace(page, first);
    await createWorkspace(page, second);

    const search = page.getByRole("searchbox", {
      name: "Search workspaces",
    });

    await search.fill(first);

    await expect(
      page.getByRole("heading", {
        name: first,
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        name: second,
        exact: true,
      }),
    ).toHaveCount(0);

    await search.fill("nonexistent-workspace");

    await expect(
      page.getByRole("heading", {
        name: "No matching workspaces",
      }),
    ).toBeVisible();

    await page
      .getByRole("button", {
        name: "Clear search",
        exact: true,
      })
      .click();

    await expect(
      page.getByRole("heading", {
        name: second,
        exact: true,
      }),
    ).toBeVisible();

    await openWorkspace(page, first);

    await page
      .getByRole("button", {
        name: "Switch workspace",
        exact: true,
      })
      .click();

    await page
      .getByRole("menuitem", {
        name: second,
      })
      .click();

    await expect(
      page.getByRole("heading", {
        name: second,
        exact: true,
        level: 1,
      }),
    ).toBeVisible();
  });

  test("invites a member and accepts the invitation", async ({ page, memberPage, request }) => {
    const { workspaceName, memberName } = await setupCollaboration(page, memberPage, request);

    await expect(page.getByText(memberName, { exact: true })).toBeVisible();

    await expect(
      memberPage.getByRole("heading", {
        name: workspaceName,
        exact: true,
        level: 1,
      }),
    ).toBeVisible();

    await memberPage.goto("/dashboard/invitations");

    const invitation = memberPage.getByRole("article").filter({
      has: memberPage.getByRole("heading", {
        name: workspaceName,
        exact: true,
      }),
    });

    await expect(
      invitation.getByText("accepted", {
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      invitation.getByRole("button", {
        name: "Accept invitation",
      }),
    ).toHaveCount(0);

    await openWorkspaces(memberPage);

    await expect(
      memberPage.getByRole("heading", {
        name: workspaceName,
        exact: true,
      }),
    ).toBeVisible();
  });

  test("restricts management actions for regular members", async ({
    page,
    memberPage,
    request,
  }) => {
    await setupCollaboration(page, memberPage, request);

    await expect(
      memberPage.getByRole("button", {
        name: "Leave workspace",
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      memberPage.getByRole("button", {
        name: "Edit workspace",
        exact: true,
      }),
    ).toHaveCount(0);

    await expect(
      memberPage.getByRole("button", {
        name: "Invite member",
        exact: true,
      }),
    ).toHaveCount(0);

    await expect(
      memberPage.getByRole("heading", {
        name: "Outgoing invitations",
      }),
    ).toHaveCount(0);

    await expect(
      memberPage.getByRole("button", {
        name: /^Actions for /,
      }),
    ).toHaveCount(0);
  });

  test("updates member permissions in realtime after role changes", async ({
    page,
    memberPage,
    request,
  }) => {
    const { memberName } = await setupCollaboration(page, memberPage, request);

    await performMemberAction(page, memberName, "Promote to admin");

    await expect(
      memberPage.getByRole("button", {
        name: "Edit workspace",
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      memberPage.getByRole("button", {
        name: "Invite member",
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      memberPage.getByRole("heading", {
        name: "Outgoing invitations",
      }),
    ).toBeVisible();

    await memberPage
      .getByRole("button", {
        name: "Invite member",
        exact: true,
      })
      .click();

    const dialog = memberPage.getByRole("dialog");

    await expect(
      dialog.getByRole("radio", {
        name: /^Member/,
      }),
    ).toBeVisible();

    await expect(
      dialog.getByRole("radio", {
        name: /^Admin/,
      }),
    ).toHaveCount(0);

    await dialog
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await performMemberAction(page, memberName, "Demote to member");

    await expect(
      memberPage.getByRole("button", {
        name: "Edit workspace",
        exact: true,
      }),
    ).toHaveCount(0);

    await expect(
      memberPage.getByRole("button", {
        name: "Invite member",
        exact: true,
      }),
    ).toHaveCount(0);

    await expect(
      memberPage.getByRole("heading", {
        name: "Outgoing invitations",
      }),
    ).toHaveCount(0);
  });

  test("revokes a pending invitation", async ({ page, memberPage, request }) => {
    const { workspaceName } = await setupWorkspace(page, request);

    const recipient = await createVerifiedUser(memberPage, request, "recipient");

    await inviteMember(page, recipient.email);

    await memberPage.goto("/dashboard/invitations");

    const invitation = memberPage.getByRole("article").filter({
      has: memberPage.getByRole("heading", {
        name: workspaceName,
        exact: true,
      }),
    });

    await expect(
      invitation.getByRole("button", {
        name: "Accept invitation",
      }),
    ).toBeVisible();

    await page
      .getByRole("button", {
        name: `Actions for ${recipient.email}`,
        exact: true,
      })
      .click();

    await page
      .getByRole("menuitem", {
        name: "Revoke invitation",
        exact: true,
      })
      .click();

    const dialog = page.getByRole("dialog");

    await dialog
      .getByRole("button", {
        name: "Revoke invitation",
        exact: true,
      })
      .click();

    await expect(dialog).not.toBeVisible();

    await expect(
      invitation.getByText("revoked", {
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      invitation.getByRole("button", {
        name: "Accept invitation",
      }),
    ).toHaveCount(0);
  });

  test("removes a member and revokes workspace access", async ({ page, memberPage, request }) => {
    const { memberName, workspaceName, workspaceURL } = await setupCollaboration(
      page,
      memberPage,
      request,
    );

    await performMemberAction(page, memberName, "Remove member");

    await expect(
      page.getByText(memberName, {
        exact: true,
      }),
    ).toHaveCount(0);

    await expect(
      memberPage.getByRole("heading", {
        name: "Workspace unavailable",
      }),
    ).toBeVisible();

    await openWorkspaces(memberPage);

    await expect(
      memberPage.getByRole("heading", {
        name: workspaceName,
        exact: true,
      }),
    ).toHaveCount(0);

    await memberPage.goto(workspaceURL);

    await expect(
      memberPage.getByRole("heading", {
        name: "Workspace unavailable",
      }),
    ).toBeVisible();
  });

  test("allows a member to leave a workspace", async ({ page, memberPage, request }) => {
    const { memberName, workspaceName, workspaceURL } = await setupCollaboration(
      page,
      memberPage,
      request,
    );

    await memberPage
      .getByRole("button", {
        name: "Leave workspace",
        exact: true,
      })
      .click();

    const dialog = memberPage.getByRole("dialog");

    await dialog
      .getByRole("button", {
        name: "Confirm",
        exact: true,
      })
      .click();

    await expect(memberPage).toHaveURL(/\/dashboard\/workspaces$/);

    await expect(
      page.getByText(memberName, {
        exact: true,
      }),
    ).toHaveCount(0);

    await expect(
      memberPage.getByRole("heading", {
        name: workspaceName,
        exact: true,
      }),
    ).toHaveCount(0);

    await memberPage.goto(workspaceURL);

    await expect(
      memberPage.getByRole("heading", {
        name: "Workspace unavailable",
      }),
    ).toBeVisible();
  });
});
