export const SITE_CONFIG = {
  name: "TaskLink",
  title: "TaskLink — Great work starts with clarity",
  description:
    "A connected workspace for managing projects, organizing tasks and collaborating with your team.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  keywords: [
    "TaskLink",
    "Task management",
    "Project management",
    "Team collaboration",
    "Kanban board",
    "Workspace",
    "Productivity",
  ],
} as const;
