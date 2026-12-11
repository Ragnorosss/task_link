import type { Metadata } from "next";

import { WorkspaceDetails } from "@/components/workspaces/workspace-details";

export const metadata: Metadata = {
  title: "Workspace",
};

interface WorkspacePageProps {
  params: Promise<{
    workspaceId: string;
  }>;
}

export default async function WorkspacePage({ params }: WorkspacePageProps) {
  const { workspaceId } = await params;

  return <WorkspaceDetails workspaceId={workspaceId} />;
}
