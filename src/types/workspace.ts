import type { Timestamp } from "firebase/firestore";

export type WorkspaceRole = "owner" | "admin" | "member";

export interface Workspace {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  memberIds: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WorkspaceMember {
  userId: string;
  role: WorkspaceRole;
  joinedAt: Timestamp;
  invitationId?: string;
}
export interface WorkspaceMember {
  userId: string;
  role: WorkspaceRole;
  joinedAt: Timestamp;
  invitationId?: string;
  displayName?: string;
  photoURL?: string | null;
}
export type CreateWorkspaceInput = Pick<Workspace, "name" | "description">;

export type UpdateWorkspaceInput = Partial<CreateWorkspaceInput>;
