import { Layers } from "lucide-react";

import { CreateWorkspaceDialog } from "./create-workspace-dialog";

export function WorkspaceEmptyState() {
  return (
    <div className="flex min-h-85 flex-col items-center justify-center rounded-xl border border-dashed bg-card p-8 text-center">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10">
        <Layers className="size-8 text-primary" strokeWidth={1.5} />
      </div>

      <h2 className="mt-6 font-heading text-xl font-bold">Create your first workspace</h2>

      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Workspaces bring your projects, tasks and team members together in one organized place.
      </p>

      <div className="mt-6">
        <CreateWorkspaceDialog />
      </div>
    </div>
  );
}
