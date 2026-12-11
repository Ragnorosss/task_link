"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/providers/auth.provider";

import { workspaceMemberService } from "@/lib/firebase/workspace-member.service";

import type { WorkspaceMember } from "@/types/workspace";

interface MembersState {
  key: string | null;
  members: WorkspaceMember[];
  isLoading: boolean;
  error: string | null;
}

const initialState: MembersState = {
  key: null,
  members: [],
  isLoading: false,
  error: null,
};

export function useWorkspaceMembers(workspaceId: string | null) {
  const { user, isLoading: isAuthLoading } = useAuth();

  const uid = user?.uid;
  const isVerified = user?.emailVerified === true;

  const key = uid && isVerified && workspaceId ? JSON.stringify([uid, workspaceId]) : null;

  const [state, setState] = useState<MembersState>(initialState);

  useEffect(() => {
    if (!workspaceId || !key) return;

    let active = true;

    function handleError(error: unknown) {
      if (!active) return;

      setState({
        key,
        members: [],
        isLoading: false,
        error: error instanceof Error ? error.message : "Unable to load workspace members.",
      });
    }

    try {
      const unsubscribe = workspaceMemberService.subscribeAll(
        workspaceId,
        (members) => {
          if (!active) return;

          setState({
            key,
            members,
            isLoading: false,
            error: null,
          });
        },
        handleError,
      );

      return () => {
        active = false;
        unsubscribe();
      };
    } catch (error) {
      handleError(error);
    }

    return () => {
      active = false;
    };
  }, [workspaceId, key]);

  const currentState =
    key && state.key === key
      ? state
      : {
          ...initialState,
          isLoading: Boolean(key),
        };

  const currentMember = currentState.members.find((member) => member.userId === uid) ?? null;

  return {
    members: currentState.members,
    currentMember,
    role: currentMember?.role ?? null,

    isLoading: isAuthLoading || currentState.isLoading,

    error: currentState.error,
  };
}
