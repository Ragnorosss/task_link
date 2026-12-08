"use client";

import { useCallback, useRef, useState } from "react";

import { workspaceService } from "@/lib/firebase/workspace.service";

import type { CreateWorkspaceInput, UpdateWorkspaceInput } from "@/types/workspace";

type MutationStatus = "idle" | "pending" | "success" | "error";

interface MutationState {
  status: MutationStatus;
  error: string | null;
}

const initialState: MutationState = {
  status: "idle",
  error: null,
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

export function useWorkspaceMutations() {
  const [state, setState] = useState(initialState);

  const pendingRef = useRef(false);

  const execute = useCallback(async <T>(operation: () => Promise<T>): Promise<T> => {
    if (pendingRef.current) {
      throw new Error("Another operation is in progress.");
    }

    pendingRef.current = true;

    setState({
      status: "pending",
      error: null,
    });

    try {
      const result = await operation();

      setState({
        status: "success",
        error: null,
      });

      return result;
    } catch (error) {
      setState({
        status: "error",
        error: getErrorMessage(error),
      });

      throw error;
    } finally {
      pendingRef.current = false;
    }
  }, []);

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

  const reset = useCallback(() => {
    if (!pendingRef.current) {
      setState(initialState);
    }
  }, []);

  return {
    createWorkspace,
    updateWorkspace,
    reset,

    status: state.status,
    error: state.error,

    isPending: state.status === "pending",
    isSuccess: state.status === "success",
    isError: state.status === "error",
  };
}
