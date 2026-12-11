"use client";

import { useState } from "react";
import { Search, AlertCircle } from "lucide-react";

import { useAuth } from "@/providers/auth.provider";
import { useWorkspacesContext } from "@/providers/workspaces.provider";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { WorkspaceCard } from "./workspace-card";
import { WorkspaceEmptyState } from "./workspace-empty-state";
import { CreateWorkspaceDialog } from "./create-workspace-dialog";

export function WorkspaceList() {
  const { user } = useAuth();
  const { workspaces, isLoading, error } = useWorkspacesContext();

  const [search, setSearch] = useState("");

  const normalizedSearch = search.trim().toLowerCase();

  const filteredWorkspaces = workspaces
    .filter((workspace) => {
      return (
        workspace.name.toLowerCase().includes(normalizedSearch) ||
        workspace.description.toLowerCase().includes(normalizedSearch)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <section className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs tracking-widest text-primary uppercase">
            Your organization
          </p>

          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            Workspaces
          </h1>

          <p className="mt-3 text-sm text-muted-foreground">
            Organize your projects, teams and responsibilities.
          </p>
        </div>

        <CreateWorkspaceDialog />
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-label="Loading workspaces"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-4 rounded-xl border border-destructive/20 bg-card p-10 text-center"
        >
          <AlertCircle className="size-8 text-destructive" />

          <h2 className="font-heading text-lg font-bold">Unable to load workspaces</h2>

          <p className="text-sm text-muted-foreground">Something went wrong. Please try again.</p>

          <Button variant="outline" onClick={() => window.location.reload()}>
            Try again
          </Button>
        </div>
      ) : workspaces.length === 0 ? (
        <WorkspaceEmptyState />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              {workspaces.length} {workspaces.length === 1 ? "workspace" : "workspaces"}
            </p>

            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />

              <Input
                type="search"
                aria-label="Search workspaces"
                placeholder="Search workspaces..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                }}
                className="pl-9"
              />
            </div>
          </div>

          {filteredWorkspaces.length === 0 ? (
            <div className="rounded-xl border border-dashed p-12 text-center">
              <h2 className="font-heading text-lg font-bold">No matching workspaces</h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Try searching for a different name.
              </p>

              <Button variant="outline" className="mt-5" onClick={() => setSearch("")}>
                Clear search
              </Button>
            </div>
          ) : (
            <Stagger stagger={0.06} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredWorkspaces.map((workspace) => (
                <StaggerItem key={workspace.id} className="min-w-0">
                  <WorkspaceCard workspace={workspace} currentUserId={user?.uid ?? ""} />
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </>
      )}
    </section>
  );
}
