import type { WorkspaceRole } from "@/types/workspace";

export type WorkspacePermission =
  | "workspace:read"
  | "workspace:update"
  | "workspace:delete"
  | "workspace:leave"
  | "workspace:transfer-ownership"
  | "members:read"
  | "members:invite"
  | "members:remove"
  | "members:update-role"
  | "invitations:read"
  | "invitations:revoke";

export const WORKSPACE_PERMISSIONS = {
  owner: [
    "workspace:read",
    "workspace:update",
    "workspace:delete",
    "workspace:transfer-ownership",
    "members:read",
    "members:invite",
    "members:remove",
    "members:update-role",
    "invitations:read",
    "invitations:revoke",
  ],

  admin: [
    "workspace:read",
    "workspace:update",
    "workspace:leave",
    "members:read",
    "members:invite",
    "members:remove",
    "invitations:read",
    "invitations:revoke",
  ],

  member: ["workspace:read", "workspace:leave", "members:read"],
} as const satisfies Record<WorkspaceRole, readonly WorkspacePermission[]>;

export function isWorkspaceRole(value: unknown): value is WorkspaceRole {
  return value === "owner" || value === "admin" || value === "member";
}

export function hasWorkspacePermission(
  role: WorkspaceRole | null | undefined,
  permission: WorkspacePermission,
): boolean {
  if (!isWorkspaceRole(role)) {
    return false;
  }

  const permissions: readonly WorkspacePermission[] = WORKSPACE_PERMISSIONS[role];

  return permissions.includes(permission);
}

export function canRemoveWorkspaceMember(
  actorRole: WorkspaceRole,
  targetRole: WorkspaceRole,
): boolean {
  if (!isWorkspaceRole(actorRole) || !isWorkspaceRole(targetRole)) {
    return false;
  }

  if (!hasWorkspacePermission(actorRole, "members:remove")) {
    return false;
  }

  if (targetRole === "owner") {
    return false;
  }

  if (actorRole === "owner") {
    return true;
  }

  return actorRole === "admin" && targetRole === "member";
}

export function canUpdateWorkspaceMemberRole(
  actorRole: WorkspaceRole,
  targetRole: WorkspaceRole,
  nextRole: WorkspaceRole,
): boolean {
  return (
    isWorkspaceRole(actorRole) &&
    isWorkspaceRole(targetRole) &&
    isWorkspaceRole(nextRole) &&
    hasWorkspacePermission(actorRole, "members:update-role") &&
    targetRole !== "owner" &&
    nextRole !== "owner" &&
    targetRole !== nextRole
  );
}

export function canInviteWorkspaceMember(
  actorRole: WorkspaceRole,
  invitedRole: WorkspaceRole,
): boolean {
  if (!isWorkspaceRole(actorRole) || !isWorkspaceRole(invitedRole)) {
    return false;
  }

  if (!hasWorkspacePermission(actorRole, "members:invite")) {
    return false;
  }

  if (invitedRole === "owner") {
    return false;
  }

  if (actorRole === "owner") {
    return true;
  }

  return actorRole === "admin" && invitedRole === "member";
}
