"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  UsersRound,
  MoreHorizontal,
  ShieldCheck,
  ShieldMinus,
  UserMinus,
  LogOut,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { useAuth } from "@/providers/auth.provider";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

import { Card, CardContent } from "@/components/ui/card";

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

import { useWorkspaceMemberMutations } from "@/hooks/workspaces/use-workspace-member-mutations";

import {
  canRemoveWorkspaceMember,
  canUpdateWorkspaceMemberRole,
  hasWorkspacePermission,
} from "@/lib/permissions/workspace.permissions";

import type { WorkspaceMember, WorkspaceRole } from "@/types/workspace";

interface WorkspaceMembersProps {
  workspaceId: string;
  members: WorkspaceMember[];
  role: WorkspaceRole;
}

type MemberAction =
  | {
      type: "update-role";
      userId: string;
      nextRole: "admin" | "member";
    }
  | {
      type: "remove";
      userId: string;
    }
  | {
      type: "leave";
    };

const roleOrder: Record<WorkspaceRole, number> = {
  owner: 0,
  admin: 1,
  member: 2,
};

export function WorkspaceMembers({ workspaceId, members, role }: WorkspaceMembersProps) {
  const router = useRouter();
  const { user, profile } = useAuth();

  const { updateRole, removeMember, leaveWorkspace, isPending } = useWorkspaceMemberMutations();

  const [action, setAction] = useState<MemberAction | null>(null);

  const sortedMembers = [...members].sort(
    (a, b) =>
      roleOrder[a.role] - roleOrder[b.role] || a.joinedAt.toMillis() - b.joinedAt.toMillis(),
  );

  const canLeave = hasWorkspacePermission(role, "workspace:leave");

  function getMemberName(member: WorkspaceMember) {
    if (member.userId === user?.uid) {
      return profile?.displayName || user?.displayName || member.displayName || "You";
    }

    return member.displayName?.trim() || `User ${member.userId.slice(0, 8)}`;
  }

  async function handleConfirm() {
    if (!action || isPending) return;

    try {
      switch (action.type) {
        case "update-role":
          await updateRole(workspaceId, action.userId, action.nextRole);

          toast.success("Member role updated.");
          break;

        case "remove":
          await removeMember(workspaceId, action.userId);

          toast.success("Member removed.");
          break;

        case "leave":
          await leaveWorkspace(workspaceId);

          toast.success("You have left the workspace.");

          router.replace("/dashboard/workspaces");
          break;
      }

      setAction(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to complete the action.");
    }
  }

  const dialogTitle =
    action?.type === "update-role"
      ? "Change member role?"
      : action?.type === "remove"
        ? "Remove team member?"
        : "Leave workspace?";

  const dialogDescription =
    action?.type === "update-role"
      ? `Change this member's role to ${action.nextRole}? Their permissions will be updated immediately.`
      : action?.type === "remove"
        ? "This member will lose access to the workspace."
        : "You will lose access to this workspace and its content.";

  return (
    <>
      <Card className="shadow-none">
        <CardContent className="space-y-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <UsersRound className="size-5 text-primary" />

                <h2 className="font-heading text-xl font-semibold">Team members</h2>

                <Badge variant="secondary">{members.length}</Badge>
              </div>

              <p className="text-sm text-muted-foreground">
                Manage workspace members and their permissions.
              </p>
            </div>

            {canLeave && (
              <Button
                variant="outline"
                disabled={isPending}
                onClick={() => setAction({ type: "leave" })}
                className="text-destructive hover:text-destructive"
              >
                <LogOut className="size-4" />
                Leave workspace
              </Button>
            )}
          </div>

          <div className="divide-y rounded-lg border">
            {sortedMembers.map((member) => {
              const isCurrentUser = member.userId === user?.uid;

              const name = getMemberName(member);
              const nextRole = member.role === "admin" ? "member" : "admin";

              const photoURL =
                isCurrentUser && profile?.uid === member.userId
                  ? profile.photoURL
                  : member.photoURL;

              const canChangeRole =
                !isCurrentUser && canUpdateWorkspaceMemberRole(role, member.role, nextRole);

              const canRemove = !isCurrentUser && canRemoveWorkspaceMember(role, member.role);

              const hasActions = canChangeRole || canRemove;

              return (
                <div key={member.userId} className="flex items-center gap-3 p-4">
                  <Avatar className="size-10">
                    {photoURL && (
                      <AvatarImage src={photoURL} alt={name} referrerPolicy="no-referrer" />
                    )}

                    <AvatarFallback className="bg-accent font-medium text-primary">
                      {name
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part.charAt(0))
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">{name}</p>

                      {isCurrentUser && (
                        <span className="text-xs text-muted-foreground">(You)</span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Joined {member.joinedAt.toDate().toLocaleDateString("en-GB")}
                    </p>
                  </div>

                  <Badge
                    variant={member.role === "owner" ? "default" : "secondary"}
                    className="capitalize"
                  >
                    {member.role}
                  </Badge>

                  {hasActions && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isPending}
                            aria-label={`Actions for ${name}`}
                          />
                        }
                      >
                        <MoreHorizontal className="size-4" />
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end">
                        {canChangeRole && (
                          <DropdownMenuItem
                            onClick={() =>
                              setAction({
                                type: "update-role",
                                userId: member.userId,
                                nextRole,
                              })
                            }
                          >
                            {nextRole === "admin" ? (
                              <ShieldCheck className="size-4" />
                            ) : (
                              <ShieldMinus className="size-4" />
                            )}

                            {nextRole === "admin" ? "Promote to admin" : "Demote to member"}
                          </DropdownMenuItem>
                        )}

                        {canRemove && (
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() =>
                              setAction({
                                type: "remove",
                                userId: member.userId,
                              })
                            }
                          >
                            <UserMinus className="size-4" />
                            Remove member
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setAction(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>

            <DialogDescription>{dialogDescription}</DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" disabled={isPending} onClick={() => setAction(null)}>
              Cancel
            </Button>

            <Button
              variant={action?.type === "update-role" ? "default" : "destructive"}
              disabled={isPending}
              onClick={handleConfirm}
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
