import { Timestamp } from "firebase/firestore";

import type { Workspace } from "@/types/workspace";

export function createWorkspaceFixture(overrides: Partial<Workspace> = {}): Workspace {
  const timestamp = Timestamp.fromMillis(1760000000000);

  return {
    id: "workspace-123",
    name: "Development Team",
    description: "TaskLink workspace",
    ownerId: "user-123",
    memberIds: ["user-123"],
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}
