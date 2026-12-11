"use client";

import { useId, useState } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  createWorkspaceInvitationSchema,
  type CreateWorkspaceInvitationFormValues,
} from "@/schemas/workspace-invitation.schema";

import { useWorkspaceInvitationMutations } from "@/hooks/workspaces/use-workspace-invitation-mutations";

import { canInviteWorkspaceMember } from "@/lib/permissions/workspace.permissions";

import type { WorkspaceRole } from "@/types/workspace";

interface InviteMemberDialogProps {
  workspaceId: string;
  role: WorkspaceRole;
}

const defaultValues: CreateWorkspaceInvitationFormValues = {
  email: "",
  role: "member",
};

export function InviteMemberDialog({ workspaceId, role }: InviteMemberDialogProps) {
  const id = useId();

  const [open, setOpen] = useState(false);

  const { createInvitation, isPending, reset: resetMutation } = useWorkspaceInvitationMutations();

  const form = useForm<CreateWorkspaceInvitationFormValues>({
    resolver: zodResolver(createWorkspaceInvitationSchema),
    defaultValues,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = form;

  const isBusy = isPending || isSubmitting;

  const canInviteMember = canInviteWorkspaceMember(role, "member");

  const canInviteAdmin = canInviteWorkspaceMember(role, "admin");

  function handleOpenChange(nextOpen: boolean) {
    if (isBusy) return;

    reset(defaultValues);
    resetMutation();

    setOpen(nextOpen);
  }

  async function onSubmit(values: CreateWorkspaceInvitationFormValues) {
    clearErrors("root");

    if (!canInviteWorkspaceMember(role, values.role)) {
      setError("root", {
        message: "You cannot invite users with this role.",
      });

      return;
    }

    try {
      await createInvitation(workspaceId, values);

      toast.success("Invitation created successfully.");

      reset(defaultValues);
      setOpen(false);
    } catch (error) {
      setError("root", {
        message: error instanceof Error ? error.message : "Unable to create invitation.",
      });
    }
  }

  if (!canInviteMember) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button>
            <UserPlus className="size-4" />
            Invite member
          </Button>
        }
      />

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite a team member</DialogTitle>

          <DialogDescription>
            Invite someone to collaborate in this workspace. The invitation will be valid for seven
            days.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor={`${id}-email`}>Email address</Label>

            <Input
              id={`${id}-email`}
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              disabled={isBusy}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${id}-email-error` : undefined}
              {...register("email")}
            />

            {errors.email && (
              <p id={`${id}-email-error`} className="text-sm text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <fieldset disabled={isBusy} className="space-y-3">
            <legend className="mb-2 text-sm font-medium">Workspace role</legend>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors has-checked:border-primary has-checked:bg-accent">
              <input
                type="radio"
                value="member"
                className="mt-1 accent-primary"
                {...register("role")}
              />

              <span className="space-y-1">
                <span className="block text-sm font-medium">Member</span>

                <span className="block text-xs leading-relaxed text-muted-foreground">
                  Can participate in workspace collaboration without managing members or
                  invitations.
                </span>
              </span>
            </label>

            {canInviteAdmin && (
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors has-checked:border-primary has-checked:bg-accent">
                <input
                  type="radio"
                  value="admin"
                  className="mt-1 accent-primary"
                  {...register("role")}
                />

                <span className="space-y-1">
                  <span className="block text-sm font-medium">Admin</span>

                  <span className="block text-xs leading-relaxed text-muted-foreground">
                    Can manage workspace settings, invite members and remove regular members.
                  </span>
                </span>
              </label>
            )}

            {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
          </fieldset>

          {errors.root?.message && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {errors.root.message}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={isBusy}>
              {isBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <UserPlus className="size-4" />
              )}
              Create invitation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
