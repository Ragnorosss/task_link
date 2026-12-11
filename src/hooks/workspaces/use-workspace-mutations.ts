"use client";

import { useCallback } from "react";

import { useAsyncMutation } from "@/hooks/use-async-mutation";

import { workspaceService } from "@/lib/firebase/workspace.service";

import type { CreateWorkspaceInput, UpdateWorkspaceInput } from "@/types/workspace";

export function useWorkspaceMutations() {
  const { execute, ...mutation } = useAsyncMutation();

  const createWorkspace = useCallback(
    (data: CreateWorkspaceInput) => {
      return execute(() => workspaceService.create(data));
    },
    [execute],
  );

  const updateWorkspace = useCallback(
    (workspaceId: string, data: UpdateWorkspaceInput) => {
      return execute(() => workspaceService.update(workspaceId, data));
    },
    [execute],
  );

  return {
    ...mutation,
    createWorkspace,
    updateWorkspace,
  };
}
