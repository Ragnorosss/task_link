"use client";

import Link from "next/link";
import { ArrowUpRight, Layers, UsersRound, Crown } from "lucide-react";

import { useAuth } from "@/providers/auth.provider";
import { useWorkspacesContext } from "@/providers/workspaces.provider";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

import { Card, CardContent } from "@/components/ui/card";

import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";

export function DashboardOverview() {
  const { user } = useAuth();
  const { workspaces, isLoading, error } = useWorkspacesContext();

  const name = user?.displayName?.split(" ")[0] || user?.email?.split("@")[0] || "there";

  const ownedWorkspaces = workspaces.filter((workspace) => workspace.ownerId === user?.uid).length;

  const statistics = [
    {
      label: "Total workspaces",
      value: workspaces.length,
      icon: Layers,
    },
    {
      label: "Owned workspaces",
      value: ownedWorkspaces,
      icon: Crown,
    },
    {
      label: "Joined workspaces",
      value: workspaces.length - ownedWorkspaces,
      icon: UsersRound,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div>
        <p className="font-mono text-xs tracking-widest text-primary uppercase">Your overview</p>

        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
          Welcome back, {name}.
        </h1>

        <p className="mt-3 text-sm text-muted-foreground">
          Here is what is happening with your work.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 p-5 text-sm text-destructive"
        >
          Unable to load your workspaces.
        </div>
      ) : (
        <Stagger stagger={0.1} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statistics.map(({ label, value, icon: Icon }) => (
            <StaggerItem key={label}>
              <Card className="h-full shadow-none">
                <CardContent className="space-y-5 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">{label}</span>

                    <Icon className="size-5 text-primary" />
                  </div>

                  {isLoading ? (
                    <Skeleton className="h-9 w-16" />
                  ) : (
                    <p className="text-4xl font-semibold tracking-tight tabular-nums">{value}</p>
                  )}
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      <Card className="shadow-none">
        <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-xl font-bold">Your workspaces</h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Create and manage your dedicated project spaces.
            </p>
          </div>

          <Link href="/dashboard/workspaces" className={buttonVariants({ variant: "outline" })}>
            View workspaces
            <ArrowUpRight className="size-4" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
