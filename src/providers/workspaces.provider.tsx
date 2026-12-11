"use client";

import { createContext, useContext, type ReactNode } from "react";

import { useWorkspaces } from "@/hooks/workspaces/use-workspaces";

import { useWorkspaceProfileSync } from "@/hooks/workspaces/use-workspace-profile-sync";

type WorkspacesContextValue = ReturnType<typeof useWorkspaces>;

const WorkspacesContext = createContext<WorkspacesContextValue | null>(null);

interface WorkspacesProviderProps {
  children: ReactNode;
}

export function WorkspacesProvider({ children }: WorkspacesProviderProps) {
  const value = useWorkspaces();

  useWorkspaceProfileSync(
    value.workspaces.map((workspace) => workspace.id),
    !value.isLoading && !value.error,
  );

  return <WorkspacesContext.Provider value={value}>{children}</WorkspacesContext.Provider>;
}

export function useWorkspacesContext(): WorkspacesContextValue {
  const context = useContext(WorkspacesContext);

  if (!context) {
    throw new Error("useWorkspacesContext must be used within WorkspacesProvider");
  }

  return context;
}
