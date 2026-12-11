"use client";

import Link from "next/link";
import { ArrowLeft, UsersRound, FolderKanban } from "lucide-react";
import { WorkspaceMembers } from "@/components/workspaces/members/workspace-members";
import { InviteMemberDialog } from "@/components/workspaces/invitations/invite-member-dialog";
import { WorkspaceInvitations } from "@/components/workspaces/invitations/workspace-invitations";
import { useWorkspace } from "@/hooks/workspaces/use-workspace";
import { useWorkspaceMembers } from "@/hooks/workspaces/use-workspace-members";

import { hasWorkspacePermission } from "@/lib/permissions/workspace.permissions";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { EditWorkspaceDialog } from "./edit-workspace-dialog";

interface WorkspaceDetailsProps {
  workspaceId: string;
}

export function WorkspaceDetails({ workspaceId }: WorkspaceDetailsProps) {
  const { workspace, isLoading, error } = useWorkspace(workspaceId);

  const {
    members,
    role,
    isLoading: isMembersLoading,
    error: membersError,
  } = useWorkspaceMembers(workspaceId);

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading workspace" className="mx-auto max-w-7xl space-y-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-12 w-64 max-w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-5 text-center">
        <h1 className="font-heading text-2xl font-bold">Workspace unavailable</h1>

        <p role="alert" className="text-sm text-muted-foreground">
          This workspace may not exist, or you may not have permission to access it.
        </p>

        <Link
          href="/dashboard/workspaces"
          className={buttonVariants({
            variant: "outline",
          })}
        >
          Back to workspaces
        </Link>
      </div>
    );
  }

  const isRoleReady = !isMembersLoading && !membersError && role !== null;

  const canEditWorkspace = isRoleReady && hasWorkspacePermission(role, "workspace:update");

  const canInviteMembers = isRoleReady && hasWorkspacePermission(role, "members:invite");
  const canReadInvitations = isRoleReady && hasWorkspacePermission(role, "invitations:read");
  return (
    <section className="mx-auto max-w-7xl space-y-8">
      <Link
        href="/dashboard/workspaces"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4" />
        Back to workspaces
      </Link>

      <div className="flex flex-col items-start justify-between gap-5 sm:flex-row">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight break-words sm:text-4xl">
              {workspace.name}
            </h1>

            {isMembersLoading ? (
              <Skeleton className="h-5 w-16 rounded-full" />
            ) : (
              isRoleReady && (
                <Badge variant={role === "owner" ? "default" : "secondary"} className="capitalize">
                  {role}
                </Badge>
              )
            )}
          </div>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed break-words text-muted-foreground">
            {workspace.description || "No description provided."}
          </p>
        </div>

        {(canEditWorkspace || canInviteMembers) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {canEditWorkspace && <EditWorkspaceDialog workspace={workspace} />}

            {canInviteMembers && role && (
              <InviteMemberDialog
                key={`${workspace.id}:${role}`}
                workspaceId={workspace.id}
                role={role}
              />
            )}
          </div>
        )}
      </div>

      {membersError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
        >
          Unable to load workspace permissions. Management actions are currently unavailable.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="shadow-none">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Members</span>

              <UsersRound className="size-5 text-primary" />
            </div>

            <p className="text-3xl font-semibold">{workspace.memberIds.length}</p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Projects</span>

              <FolderKanban className="size-5 text-primary" />
            </div>

            <p className="text-sm text-muted-foreground">Coming soon</p>
          </CardContent>
        </Card>
      </div>
      {isMembersLoading && <Skeleton className="h-52 w-full rounded-xl" />}

      {isRoleReady && role && (
        <WorkspaceMembers
          key={`${workspace.id}:${role}`}
          workspaceId={workspace.id}
          members={members}
          role={role}
        />
      )}
      {canReadInvitations && role && (
        <WorkspaceInvitations
          key={`invitations:${workspace.id}:${role}`}
          workspaceId={workspace.id}
          role={role}
        />
      )}
    </section>
  );
}
