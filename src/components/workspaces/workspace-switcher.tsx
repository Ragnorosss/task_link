"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Check, ChevronsUpDown, Layers, Settings2 } from "lucide-react";

import { useWorkspacesContext } from "@/providers/workspaces.provider";
import { getWorkspaceHref, getWorkspaceInitials } from "@/lib/workspace.utils";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

import { Skeleton } from "@/components/ui/skeleton";

export function WorkspaceSwitcher() {
  const params = useParams<{ workspaceId?: string }>();

  const { isMobile, setOpenMobile } = useSidebar();

  const { workspaces, isLoading, error } = useWorkspacesContext();

  const activeWorkspace = workspaces.find((workspace) => workspace.id === params.workspaceId);

  const sortedWorkspaces = [...workspaces].sort((a, b) => a.name.localeCompare(b.name));

  function closeMobileSidebar() {
    if (isMobile) {
      setOpenMobile(false);
    }
  }

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Loading workspace switcher"
        className="flex items-center gap-3 rounded-lg border p-2"
      >
        <Skeleton className="size-9 shrink-0 rounded-lg" />

        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="h-14 rounded-lg border bg-background aria-expanded:bg-muted"
                aria-label="Switch workspace"
              />
            }
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-heading text-sm font-bold text-primary">
              {activeWorkspace ? (
                getWorkspaceInitials(activeWorkspace.name)
              ) : (
                <Layers className="size-5" />
              )}
            </div>

            <div className="grid flex-1 text-left leading-tight">
              <span className="truncate text-sm font-semibold">
                {activeWorkspace?.name ?? "Workspaces"}
              </span>

              <span className="truncate text-xs text-muted-foreground">
                {activeWorkspace ? "Current workspace" : "Select a workspace"}
              </span>
            </div>

            <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={8}
            className="min-w-64"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>Your workspaces</DropdownMenuLabel>

              {error ? (
                <div role="alert" className="px-2 py-4 text-sm text-destructive">
                  Unable to load workspaces.
                </div>
              ) : sortedWorkspaces.length === 0 ? (
                <div className="px-2 py-4 text-sm text-muted-foreground">No workspaces yet.</div>
              ) : (
                sortedWorkspaces.map((workspace) => (
                  <DropdownMenuItem
                    key={workspace.id}
                    className="gap-3 p-2"
                    render={
                      <Link
                        href={getWorkspaceHref(workspace.id)}
                        onClick={closeMobileSidebar}
                        aria-current={activeWorkspace?.id === workspace.id ? "page" : undefined}
                      />
                    }
                  >
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                      {getWorkspaceInitials(workspace.name)}
                    </div>

                    <span className="flex-1 truncate">{workspace.name}</span>

                    {activeWorkspace?.id === workspace.id && (
                      <Check className="size-4 text-primary" />
                    )}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              render={<Link href="/dashboard/workspaces" onClick={closeMobileSidebar} />}
            >
              <Settings2 className="size-4" />
              Manage workspaces
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
