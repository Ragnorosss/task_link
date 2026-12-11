import type { Timestamp } from "firebase/firestore";

import type { WorkspaceRole } from "@/types/workspace";

export type WorkspaceInvitationRole = Exclude<WorkspaceRole, "owner">;

export type WorkspaceInvitationStatus = "pending" | "accepted" | "revoked";

export type WorkspaceInvitationEffectiveStatus = WorkspaceInvitationStatus | "expired";

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceInvitationRole;
  invitedBy: string;
  status: WorkspaceInvitationStatus;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  acceptedAt: Timestamp | null;
  acceptedBy: string | null;
}

export type CreateWorkspaceInvitationInput = Pick<WorkspaceInvitation, "email" | "role">;
export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  workspaceName?: string;
  email: string;
  role: WorkspaceInvitationRole;
  invitedBy: string;
  status: WorkspaceInvitationStatus;
  createdAt: Timestamp;
  expiresAt: Timestamp;
  acceptedAt: Timestamp | null;
  acceptedBy: string | null;
}
