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
}

export type CreateWorkspaceInput = Pick<Workspace, "name" | "description">;

export type UpdateWorkspaceInput = Partial<CreateWorkspaceInput>;
