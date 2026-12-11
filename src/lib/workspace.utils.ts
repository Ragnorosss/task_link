export function getWorkspaceInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase() || "W"
  );
}

export function getWorkspaceHref(workspaceId: string): string {
  return `/dashboard/workspaces/${encodeURIComponent(workspaceId)}`;
}
