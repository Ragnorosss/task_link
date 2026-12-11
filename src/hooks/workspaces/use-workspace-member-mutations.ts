"use client";

import { useCallback } from "react";

import { useAsyncMutation } from "@/hooks/use-async-mutation";

import { workspaceMemberService } from "@/lib/firebase/workspace-member.service";

import type { WorkspaceRole } from "@/types/workspace";

export function useWorkspaceMemberMutations() {
  const { execute, ...mutation } = useAsyncMutation();

  const updateRole = useCallback(
    (workspaceId: string, userId: string, role: Exclude<WorkspaceRole, "owner">) => {
      return execute(() => workspaceMemberService.updateRole(workspaceId, userId, role));
    },
    [execute],
  );

  const removeMember = useCallback(
    (workspaceId: string, userId: string) => {
      return execute(() => workspaceMemberService.remove(workspaceId, userId));
    },
    [execute],
  );

  const leaveWorkspace = useCallback(
    (workspaceId: string) => {
      return execute(() => workspaceMemberService.leave(workspaceId));
    },
    [execute],
  );

  return {
    ...mutation,
    updateRole,
    removeMember,
    leaveWorkspace,
  };
}
