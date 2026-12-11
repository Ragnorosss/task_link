"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/providers/auth.provider";

import { workspaceInvitationService } from "@/lib/firebase/workspace-invitation.service";

import { hasWorkspacePermission } from "@/lib/permissions/workspace.permissions";

import type { WorkspaceRole } from "@/types/workspace";
import type { WorkspaceInvitation } from "@/types/workspace-invitation";

type InvitationScope =
  | {
      type: "received";
    }
  | {
      type: "workspace";
      workspaceId: string;
      role: WorkspaceRole | null;
    };

interface InvitationsState {
  key: string | null;
  invitations: WorkspaceInvitation[];
  isLoading: boolean;
  error: string | null;
}

const initialState: InvitationsState = {
  key: null,
  invitations: [],
  isLoading: false,
  error: null,
};

export function useWorkspaceInvitations(scope: InvitationScope) {
  const { user, isLoading: isAuthLoading } = useAuth();

  const uid = user?.uid;
  const email = user?.email;
  const isVerified = user?.emailVerified === true;

  const type = scope.type;

  const workspaceId = scope.type === "workspace" ? scope.workspaceId : null;

  const canRead =
    scope.type === "received"
      ? Boolean(email)
      : Boolean(workspaceId) && hasWorkspacePermission(scope.role, "invitations:read");

  const key =
    uid && isVerified && canRead && !isAuthLoading
      ? JSON.stringify([uid, email, type, workspaceId])
      : null;

  const [state, setState] = useState<InvitationsState>(initialState);

  useEffect(() => {
    if (!key) return;

    let active = true;

    function handleChange(invitations: WorkspaceInvitation[]) {
      if (!active) return;

      setState({
        key,
        invitations,
        isLoading: false,
        error: null,
      });
    }

    function handleError(error: unknown) {
      if (!active) return;

      setState({
        key,
        invitations: [],
        isLoading: false,
        error: error instanceof Error ? error.message : "Unable to load invitations.",
      });
    }

    try {
      const unsubscribe =
        type === "received"
          ? workspaceInvitationService.subscribeReceived(handleChange, handleError)
          : workspaceInvitationService.subscribeByWorkspace(
              workspaceId!,
              handleChange,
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
  }, [key, type, workspaceId]);

  const currentState =
    key && state.key === key
      ? state
      : {
          ...initialState,
          isLoading: Boolean(key),
        };

  return {
    invitations: currentState.invitations,
    isLoading: isAuthLoading || currentState.isLoading,
    error: currentState.error,
    canRead,
  };
}
