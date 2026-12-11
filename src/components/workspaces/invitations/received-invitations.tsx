"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Inbox, Mail, Loader2, AlertCircle } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { Reveal } from "@/components/motion/reveal";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

import { useWorkspaceInvitations } from "@/hooks/workspaces/use-workspace-invitations";

import { useWorkspaceInvitationMutations } from "@/hooks/workspaces/use-workspace-invitation-mutations";

import { getInvitationStatus } from "@/lib/permissions/workspace-invitation.utils";

import { getWorkspaceHref } from "@/lib/workspace.utils";
import { useInvitationClock } from "@/hooks/workspaces/use-invitation-clock";
export function ReceivedInvitations() {
  const router = useRouter();
  const now = useInvitationClock();
  const { invitations, isLoading, error } = useWorkspaceInvitations({
    type: "received",
  });

  const { acceptInvitation, isPending } = useWorkspaceInvitationMutations();

  const [activeId, setActiveId] = useState<string | null>(null);

  const sortedInvitations = [...invitations].sort(
    (a, b) => b.createdAt.toMillis() - a.createdAt.toMillis(),
  );

  async function handleAccept(invitationId: string) {
    setActiveId(invitationId);

    try {
      const workspaceId = await acceptInvitation(invitationId);

      toast.success("You have joined the workspace.");

      router.push(getWorkspaceHref(workspaceId));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to accept invitation.");
    } finally {
      setActiveId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <Reveal direction="up">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Invitations</h1>

          <p className="text-sm text-muted-foreground">
            Review and accept invitations to workspaces.
          </p>
        </div>
      </Reveal>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="flex items-start gap-3 rounded-xl border bg-card p-5">
          <AlertCircle className="size-5 shrink-0 text-destructive" />

          <div className="space-y-1">
            <p className="font-medium">Unable to load invitations</p>

            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        </div>
      ) : sortedInvitations.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed bg-card p-8 text-center">
          <div className="mb-4 rounded-2xl bg-accent p-4 text-primary">
            <Inbox className="size-7" />
          </div>

          <h2 className="text-lg font-semibold">No invitations yet</h2>

          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Invitations sent to your email address will appear here.
          </p>
        </div>
      ) : (
        <Stagger className="space-y-3">
          {sortedInvitations.map((invitation) => {
            const status = getInvitationStatus(invitation, now);
            const isActive = activeId === invitation.id && isPending;

            return (
              <StaggerItem key={invitation.id}>
                <article className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
                    <Mail className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words font-semibold">
                        {invitation.workspaceName || "Workspace invitation"}
                      </h2>

                      <Badge variant="outline">{status}</Badge>
                    </div>

                    <p className="text-sm capitalize text-muted-foreground">
                      Invited as {invitation.role}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Expires {invitation.expiresAt.toDate().toLocaleDateString("en-GB")}
                    </p>
                  </div>

                  {status === "pending" && (
                    <Button disabled={isPending} onClick={() => handleAccept(invitation.id)}>
                      {isActive && <Loader2 className="size-4 animate-spin" />}
                      Accept invitation
                    </Button>
                  )}
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}
