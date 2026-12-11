"use client";

import { useState } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { useWorkspaceMutations } from "@/hooks/workspaces/use-workspace-mutations";

import { createWorkspaceSchema, type CreateWorkspaceFormValues } from "@/schemas/workspace.schema";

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

const defaultValues: CreateWorkspaceFormValues = {
  name: "",
  description: "",
};

export function CreateWorkspaceDialog() {
  const [open, setOpen] = useState(false);

  const { createWorkspace, isPending, reset: resetMutation } = useWorkspaceMutations();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateWorkspaceFormValues>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues,
  });

  const isBusy = isPending || isSubmitting;

  function handleOpenChange(nextOpen: boolean) {
    if (isBusy) return;

    setOpen(nextOpen);

    if (!nextOpen) {
      reset();
      resetMutation();
    }
  }

  async function onSubmit(values: CreateWorkspaceFormValues) {
    try {
      await createWorkspace(values);

      toast.success("Workspace created successfully.");

      reset();
      setOpen(false);
    } catch {
      setError("root", {
        message: "Unable to create the workspace. Please try again.",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button size="lg" className="h-11 gap-2 px-5" />}>
        <Plus className="size-4" />
        New workspace
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create workspace</DialogTitle>

          <DialogDescription>
            Create a dedicated space for your projects, tasks and team members.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="workspace-name">Workspace name</Label>

            <Input
              id="workspace-name"
              placeholder="e.g. Design studio"
              maxLength={60}
              disabled={isBusy}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "workspace-name-error" : undefined}
              {...register("name")}
            />

            {errors.name && (
              <p id="workspace-name-error" role="alert" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="workspace-description">
              Description
              <span className="text-muted-foreground">(optional)</span>
            </Label>

            <Textarea
              id="workspace-description"
              placeholder="What is this workspace for?"
              rows={4}
              maxLength={500}
              disabled={isBusy}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? "workspace-description-error" : undefined}
              {...register("description")}
            />

            {errors.description && (
              <p id="workspace-description-error" role="alert" className="text-xs text-destructive">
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

            <Button type="submit" disabled={isBusy}>
              {isBusy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}

              {isBusy ? "Creating..." : "Create workspace"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
