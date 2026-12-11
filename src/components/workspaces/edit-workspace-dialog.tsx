"use client";

import { useId, useState } from "react";
import { LoaderCircle, Pencil } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { useWorkspaceMutations } from "@/hooks/workspaces/use-workspace-mutations";

import { createWorkspaceSchema, type CreateWorkspaceFormValues } from "@/schemas/workspace.schema";

import type { Workspace } from "@/types/workspace";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface EditWorkspaceDialogProps {
  workspace: Workspace;
}

export function EditWorkspaceDialog({ workspace }: EditWorkspaceDialogProps) {
  const [open, setOpen] = useState(false);

  const nameId = useId();
  const descriptionId = useId();

  const { updateWorkspace, isPending, reset: resetMutation } = useWorkspaceMutations();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty, dirtyFields },
  } = useForm<CreateWorkspaceFormValues>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: {
      name: workspace.name,
      description: workspace.description,
    },
  });

  const isBusy = isPending || isSubmitting;

  function handleOpenChange(nextOpen: boolean) {
    if (isBusy) return;

    reset({
      name: workspace.name,
      description: workspace.description,
    });

    resetMutation();
    setOpen(nextOpen);
  }

  async function onSubmit(values: CreateWorkspaceFormValues) {
    const changes: Partial<CreateWorkspaceFormValues> = {};

    if (dirtyFields.name && values.name !== workspace.name) {
      changes.name = values.name;
    }

    if (dirtyFields.description && values.description !== workspace.description) {
      changes.description = values.description;
    }

    try {
      await updateWorkspace(workspace.id, changes);

      toast.success("Workspace updated successfully.");

      reset(values);
      setOpen(false);
    } catch {
      setError("root", {
        message: "Unable to update the workspace. Please try again.",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="lg" className="h-11 gap-2" />}>
        <Pencil className="size-4" />
        Edit workspace
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit workspace</DialogTitle>

          <DialogDescription>Update your workspace name and description.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor={nameId}>Workspace name</Label>

            <Input
              id={nameId}
              maxLength={60}
              disabled={isBusy}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${nameId}-error` : undefined}
              {...register("name")}
            />

            {errors.name && (
              <p id={`${nameId}-error`} role="alert" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={descriptionId}>Description</Label>

            <Textarea
              id={descriptionId}
              rows={4}
              maxLength={500}
              disabled={isBusy}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? `${descriptionId}-error` : undefined}
              {...register("description")}
            />

            {errors.description && (
              <p id={`${descriptionId}-error`} role="alert" className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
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

            <Button type="submit" disabled={isBusy || !isDirty}>
              {isBusy && (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}

              {isBusy ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
