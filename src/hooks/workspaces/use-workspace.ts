"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/providers/auth.provider";
import { workspaceService } from "@/lib/firebase/workspace.service";

import type { Workspace } from "@/types/workspace";

interface WorkspaceState {
  key: string | null;
  data: Workspace | null;
  isLoading: boolean;
  error: string | null;
}

const initialState: WorkspaceState = {
  key: null,
  data: null,
  isLoading: true,
  error: null,
};

export function useWorkspace(workspaceId: string | null) {
  const { user, isLoading: isAuthLoading } = useAuth();

  const userId = user?.uid;
  const isVerified = user?.emailVerified ?? false;

  const key =
    userId && workspaceId && isVerified && !isAuthLoading ? `${userId}:${workspaceId}` : null;

  const [state, setState] = useState(initialState);

  useEffect(() => {
    if (!key || !workspaceId) {
      return;
    }

    let active = true;

    const unsubscribe = workspaceService.subscribeById(
      workspaceId,
      (workspace) => {
        if (!active) return;

        setState({
          key,
          data: workspace,
          isLoading: false,
          error: null,
        });
      },
      (error) => {
        if (!active) return;

        setState({
          key,
          data: null,
          isLoading: false,
          error: error.message,
        });
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [key, workspaceId]);

  const isCurrentWorkspace = key !== null && state.key === key;

  return {
    workspace: isCurrentWorkspace ? state.data : null,

    isLoading: isAuthLoading || (key !== null && (!isCurrentWorkspace || state.isLoading)),

    error: isCurrentWorkspace ? state.error : null,
  };
}
