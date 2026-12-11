import { describe, expect, it } from "vitest";

import {
  hasWorkspacePermission,
  canRemoveWorkspaceMember,
  canUpdateWorkspaceMemberRole,
  canInviteWorkspaceMember,
  isWorkspaceRole,
} from "./workspace.permissions";
import type { WorkspaceRole } from "@/types/workspace";

describe("Workspace permissions", () => {
  describe("General permissions", () => {
    it.each(["owner", "admin", "member"] as const)("allows workspace access for %s", (role) => {
      expect(hasWorkspacePermission(role, "workspace:read")).toBe(true);
    });

    it.each(["owner", "admin"] as const)("allows workspace updates for %s", (role) => {
      expect(hasWorkspacePermission(role, "workspace:update")).toBe(true);
    });

    it("denies workspace updates for members", () => {
      expect(hasWorkspacePermission("member", "workspace:update")).toBe(false);
    });

    it.each([null, undefined])("denies access without a role", (role) => {
      expect(hasWorkspacePermission(role, "workspace:read")).toBe(false);
    });

    it("allows only owners to delete workspaces", () => {
      expect(hasWorkspacePermission("owner", "workspace:delete")).toBe(true);

      expect(hasWorkspacePermission("admin", "workspace:delete")).toBe(false);

      expect(hasWorkspacePermission("member", "workspace:delete")).toBe(false);
    });

    it("denies owners leaving without ownership transfer", () => {
      expect(hasWorkspacePermission("owner", "workspace:leave")).toBe(false);
    });

    it.each(["admin", "member"] as const)("allows %s to leave a workspace", (role) => {
      expect(hasWorkspacePermission(role, "workspace:leave")).toBe(true);
    });
  });

  describe("Member removal", () => {
    it.each([
      ["owner", "owner", false],
      ["owner", "admin", true],
      ["owner", "member", true],

      ["admin", "owner", false],
      ["admin", "admin", false],
      ["admin", "member", true],

      ["member", "owner", false],
      ["member", "admin", false],
      ["member", "member", false],
    ] as const)("%s removing %s returns %s", (actor, target, expected) => {
      expect(canRemoveWorkspaceMember(actor, target)).toBe(expected);
    });
  });

  describe("Role management", () => {
    it("allows owners to promote members", () => {
      expect(canUpdateWorkspaceMemberRole("owner", "member", "admin")).toBe(true);
    });

    it("allows owners to demote admins", () => {
      expect(canUpdateWorkspaceMemberRole("owner", "admin", "member")).toBe(true);
    });

    it("denies admins changing roles", () => {
      expect(canUpdateWorkspaceMemberRole("admin", "member", "admin")).toBe(false);
    });

    it("denies members changing roles", () => {
      expect(canUpdateWorkspaceMemberRole("member", "member", "admin")).toBe(false);
    });

    it("denies direct owner role assignment", () => {
      expect(canUpdateWorkspaceMemberRole("owner", "admin", "owner")).toBe(false);
    });

    it("denies changing the owner role directly", () => {
      expect(canUpdateWorkspaceMemberRole("owner", "owner", "admin")).toBe(false);
    });

    it("denies redundant role updates", () => {
      expect(canUpdateWorkspaceMemberRole("owner", "admin", "admin")).toBe(false);
    });
  });

  describe("Invitations", () => {
    it.each([
      ["owner", "owner", false],
      ["owner", "admin", true],
      ["owner", "member", true],

      ["admin", "owner", false],
      ["admin", "admin", false],
      ["admin", "member", true],

      ["member", "owner", false],
      ["member", "admin", false],
      ["member", "member", false],
    ] as const)("%s inviting %s returns %s", (actor, invitedRole, expected) => {
      expect(canInviteWorkspaceMember(actor, invitedRole)).toBe(expected);
    });
  });
});
describe("Runtime role validation", () => {
  it.each(["owner", "admin", "member"])("recognizes a valid role: %s", (role) => {
    expect(isWorkspaceRole(role)).toBe(true);
  });

  it.each([
    "superadmin",
    "guest",
    "constructor",
    "toString",
    "__proto__",
    "",
    null,
    undefined,
    123,
    {},
  ])("rejects an invalid role: %s", (role) => {
    expect(isWorkspaceRole(role)).toBe(false);
  });

  it.each(["superadmin", "constructor", "toString", "__proto__"])(
    "denies permissions for invalid role: %s",
    (role) => {
      expect(hasWorkspacePermission(role as WorkspaceRole, "workspace:read")).toBe(false);
    },
  );

  it("denies removing members with unknown roles", () => {
    expect(canRemoveWorkspaceMember("owner", "guest" as WorkspaceRole)).toBe(false);
  });

  it("denies inviting unknown roles", () => {
    expect(canInviteWorkspaceMember("owner", "superadmin" as WorkspaceRole)).toBe(false);
  });

  it("denies assigning unknown roles", () => {
    expect(canUpdateWorkspaceMemberRole("owner", "member", "superadmin" as WorkspaceRole)).toBe(
      false,
    );
  });

  it("denies changing unknown target roles", () => {
    expect(canUpdateWorkspaceMemberRole("owner", "guest" as WorkspaceRole, "admin")).toBe(false);
  });
});
