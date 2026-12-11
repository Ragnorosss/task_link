import Link from "next/link";
import { ArrowUpRight, UsersRound, FolderKanban } from "lucide-react";
import { getWorkspaceHref, getWorkspaceInitials } from "@/lib/workspace.utils";
import type { Workspace } from "@/types/workspace";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

interface WorkspaceCardProps {
  workspace: Workspace;
  currentUserId: string;
}

export function WorkspaceCard({ workspace, currentUserId }: WorkspaceCardProps) {
  const isOwner = workspace.ownerId === currentUserId;

  const initials = getWorkspaceInitials(workspace.name);

  return (
    <Link
      href={getWorkspaceHref(workspace.id)}
      className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full gap-0 overflow-hidden shadow-none transition-colors duration-200 hover:border-primary/40 motion-safe:transition-all motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-md">
        <CardHeader className="flex flex-row items-start justify-between gap-4 p-5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-heading text-lg font-bold text-primary">
            {initials}
          </div>

          <Badge variant={isOwner ? "default" : "secondary"}>{isOwner ? "Owner" : "Joined"}</Badge>
        </CardHeader>

        <CardContent className="flex-1 px-5 pb-5">
          <h2 className="truncate font-heading text-lg font-bold tracking-tight">
            {workspace.name}
          </h2>

          <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
            {workspace.description || "No description provided."}
          </p>
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t px-5 py-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UsersRound className="size-4" />

            <span>
              {workspace.memberIds.length} {workspace.memberIds.length === 1 ? "member" : "members"}
            </span>
          </div>

          <div className="flex items-center gap-3 text-muted-foreground">
            <FolderKanban className="size-4" />

            <ArrowUpRight className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 group-hover:text-primary" />
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
