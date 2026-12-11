"use client";

import { useState } from "react";

import { Mail, MailX, Loader2, AlertCircle, MoreHorizontal, Ban } from "lucide-react";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { useInvitationClock } from "@/hooks/workspaces/use-invitation-clock";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useWorkspaceInvitations } from "@/hooks/workspaces/use-workspace-invitations";

import { useWorkspaceInvitationMutations } from "@/hooks/workspaces/use-workspace-invitation-mutations";

import {
  canInviteWorkspaceMember,
  hasWorkspacePermission,
} from "@/lib/permissions/workspace.permissions";

import { getInvitationStatus } from "@/lib/permissions/workspace-invitation.utils";

import type { WorkspaceRole } from "@/types/workspace";

import type {
  WorkspaceInvitation,
  WorkspaceInvitationEffectiveStatus,
} from "@/types/workspace-invitation";

interface WorkspaceInvitationsProps {
  workspaceId: string;
  role: WorkspaceRole;
}

type InvitationFilter = "all" | WorkspaceInvitationEffectiveStatus;

const filters = [
  "all",
  "pending",
  "accepted",
  "expired",
  "revoked",
] as const satisfies readonly InvitationFilter[];

const statusClasses: Record<WorkspaceInvitationEffectiveStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  accepted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  expired: "border-border bg-muted text-muted-foreground",
  revoked: "border-border bg-muted text-muted-foreground",
};

export function WorkspaceInvitations({ workspaceId, role }: WorkspaceInvitationsProps) {
  const { invitations, isLoading, error, canRead } = useWorkspaceInvitations({
    type: "workspace",
    workspaceId,
    role,
  });

  const { revokeInvitation, isPending } = useWorkspaceInvitationMutations();

  const [filter, setFilter] = useState<InvitationFilter>("all");

  const [selectedInvitationId, setSelectedInvitationId] = useState<string | null>(null);

  const selectedInvitation = invitations.find(
    (invitation) => invitation.id === selectedInvitationId,
  );

  const now = useInvitationClock();

  const invitationItems = invitations
    .map((invitation) => ({
      invitation,
      status: getInvitationStatus(invitation, now),
    }))
    .sort((a, b) => b.invitation.createdAt.toMillis() - a.invitation.createdAt.toMillis());

  const visibleInvitations = invitationItems.filter(
    (item) => filter === "all" || item.status === filter,
  );

  function canRevoke(invitation: WorkspaceInvitation): boolean {
    return (
      invitation.status === "pending" &&
      hasWorkspacePermission(role, "invitations:revoke") &&
      canInviteWorkspaceMember(role, invitation.role)
    );
  }

  async function handleRevoke() {
    if (!selectedInvitation || isPending) return;

    if (!canRevoke(selectedInvitation)) {
      toast.error("This invitation can no longer be revoked.");

      setSelectedInvitationId(null);
      return;
    }

    try {
      await revokeInvitation(selectedInvitation.id);

      toast.success("Invitation revoked.");

      setSelectedInvitationId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to revoke invitation.");
    }
  }

  if (!canRead) return null;

  return (
    <>
      <Card className="shadow-none">
        <CardContent className="space-y-6 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
              <Mail className="size-5" />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-xl font-semibold">Outgoing invitations</h2>

                {!isLoading && !error && <Badge variant="secondary">{invitations.length}</Badge>}
              </div>

              <p className="text-sm text-muted-foreground">
                Track and manage workspace invitations.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <div role="alert" className="flex items-start gap-3 rounded-lg border p-4">
              <AlertCircle className="size-5 shrink-0 text-destructive" />

              <div className="space-y-1">
                <p className="text-sm font-medium">Unable to load invitations</p>

                <p className="text-sm text-muted-foreground">{error}</p>
              </div>
            </div>
          ) : invitations.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-5 py-10 text-center">
              <MailX className="mb-3 size-8 text-muted-foreground" />

              <h3 className="font-medium">No invitations yet</h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Invitations you create will appear here.
              </p>
            </div>
          ) : (
            <>
              <div role="group" aria-label="Filter invitations" className="flex flex-wrap gap-2">
                {filters.map((item) => {
                  const count =
                    item === "all"
                      ? invitationItems.length
                      : invitationItems.filter((entry) => entry.status === item).length;

                  return (
                    <Button
                      key={item}
                      variant={filter === item ? "secondary" : "ghost"}
                      size="sm"
                      aria-pressed={filter === item}
                      onClick={() => setFilter(item)}
                      className="capitalize"
                    >
                      {item}

                      <span className="text-xs text-muted-foreground">{count}</span>
                    </Button>
                  );
                })}
              </div>

              {visibleInvitations.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                  <p className="text-sm text-muted-foreground">No invitations match this filter.</p>
                </div>
              ) : (
                <div className="divide-y rounded-lg border">
                  {visibleInvitations.map(({ invitation, status }) => (
                    <div key={invitation.id} className="flex flex-wrap items-center gap-3 p-4">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                        <Mail className="size-4 text-muted-foreground" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="break-all text-sm font-medium">{invitation.email}</p>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="capitalize">{invitation.role}</span>

                          <span aria-hidden="true">·</span>

                          <span>
                            Expires {invitation.expiresAt.toDate().toLocaleDateString("en-GB")}
                          </span>
                        </div>
                      </div>

                      <Badge variant="outline" className={`capitalize ${statusClasses[status]}`}>
                        {status}
                      </Badge>

                      {canRevoke(invitation) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={isPending}
                                aria-label={`Actions for ${invitation.email}`}
                              />
                            }
                          >
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>

                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => setSelectedInvitationId(invitation.id)}
                            >
                              <Ban className="size-4" />
                              Revoke invitation
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selectedInvitation)}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setSelectedInvitationId(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Revoke invitation?</DialogTitle>

            <DialogDescription>
              The invitation for <strong className="break-all">{selectedInvitation?.email}</strong>{" "}
              will no longer be valid. You can create a new invitation later.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() => setSelectedInvitationId(null)}
            >
              Cancel
            </Button>

            <Button
              variant="destructive"
              disabled={isPending || !selectedInvitation || !canRevoke(selectedInvitation)}
              onClick={handleRevoke}
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Revoke invitation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
