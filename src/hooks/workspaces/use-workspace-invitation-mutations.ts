"use client";

import { useCallback } from "react";

import { useAsyncMutation } from "@/hooks/use-async-mutation";

import { workspaceInvitationService } from "@/lib/firebase/workspace-invitation.service";

import type { CreateWorkspaceInvitationInput } from "@/types/workspace-invitation";

export function useWorkspaceInvitationMutations() {
  const { execute, ...mutation } = useAsyncMutation();

  const createInvitation = useCallback(
    (workspaceId: string, data: CreateWorkspaceInvitationInput) => {
      return execute(() => workspaceInvitationService.create(workspaceId, data));
    },
    [execute],
  );

  const acceptInvitation = useCallback(
    (invitationId: string) => {
      return execute(() => workspaceInvitationService.accept(invitationId));
    },
    [execute],
  );

  const revokeInvitation = useCallback(
    (invitationId: string) => {
      return execute(() => workspaceInvitationService.revoke(invitationId));
    },
    [execute],
  );

  return {
    ...mutation,
    createInvitation,
    acceptInvitation,
    revokeInvitation,
  };
}
