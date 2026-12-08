"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/providers/auth.provider";
import { workspaceService } from "@/lib/firebase/workspace.service";

import type { Workspace } from "@/types/workspace";

interface WorkspacesState {
  userId: string | null;
  data: Workspace[];
  isLoading: boolean;
  error: string | null;
}

const initialState: WorkspacesState = {
  userId: null,
  data: [],
  isLoading: true,
  error: null,
};

export function useWorkspaces() {
  const { user, isLoading: isAuthLoading } = useAuth();

  const userId = user?.uid;
  const isVerified = user?.emailVerified ?? false;

  const [state, setState] = useState(initialState);

  useEffect(() => {
    if (isAuthLoading || !userId || !isVerified) {
      return;
    }

    let active = true;

    const unsubscribe = workspaceService.subscribeAll(
      (workspaces) => {
        if (!active) return;

        setState({
          userId,
          data: workspaces,
          isLoading: false,
          error: null,
        });
      },
      (error) => {
        if (!active) return;

        setState({
          userId,
          data: [],
          isLoading: false,
          error: error.message,
        });
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId, isVerified, isAuthLoading]);

  const isCurrentUser = !isAuthLoading && isVerified && Boolean(userId) && state.userId === userId;

  return {
    workspaces: isCurrentUser ? state.data : [],
    isLoading:
      isAuthLoading || (Boolean(userId) && isVerified && (!isCurrentUser || state.isLoading)),
    error: isCurrentUser ? state.error : null,
  };
}
