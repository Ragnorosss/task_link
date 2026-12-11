import type {
  WorkspaceInvitation,
  WorkspaceInvitationEffectiveStatus,
} from "@/types/workspace-invitation";

export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const INVITATION_CLOCK_SKEW_MS = 60 * 1000;

export function getInvitationExpiresAtMillis(now = Date.now()): number {
  return now + INVITATION_TTL_MS - INVITATION_CLOCK_SKEW_MS;
}
type InvitationState = Pick<WorkspaceInvitation, "status" | "expiresAt">;

export function getInvitationStatus(
  invitation: InvitationState,
  now = Date.now(),
): WorkspaceInvitationEffectiveStatus {
  if (invitation.status === "pending" && invitation.expiresAt.toMillis() <= now) {
    return "expired";
  }

  return invitation.status;
}

export function isInvitationActive(invitation: InvitationState, now = Date.now()): boolean {
  return getInvitationStatus(invitation, now) === "pending";
}
