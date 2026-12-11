"use client";

import type { ComponentProps } from "react";

import { LayoutDashboard, Layers, ListTodo, FolderKanban, Settings } from "lucide-react";
import { WorkspaceSwitcher } from "@/components/workspaces/workspace-switcher";
import { Logo } from "@/components/brand/logo";
import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import { useAuth } from "@/providers/auth.provider";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";

const navigation = [
  {
    title: "Overview",
    url: "/dashboard",
    icon: <LayoutDashboard />,
  },
  {
    title: "Workspaces",
    url: "/dashboard/workspaces",
    icon: <Layers />,
  },
  {
    title: "My tasks",
    url: "/dashboard/tasks",
    icon: <ListTodo />,
    disabled: true,
  },
  {
    title: "Projects",
    url: "/dashboard/projects",
    icon: <FolderKanban />,
    disabled: true,
  },
  {
    title: "Settings",
    url: "/dashboard/settings",
    icon: <Settings />,
    disabled: true,
  },
];

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  const { user } = useAuth();

  const email = user?.email ?? "";

  const name = user?.displayName || email.split("@")[0] || "User";

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="gap-5 px-3 py-5">
        <div className="space-y-2 px-2">
          <Logo />

          <p className="text-xs text-muted-foreground">Your productivity workspace</p>
        </div>

        <WorkspaceSwitcher />
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent className="py-3">
        <NavMain items={navigation} />
      </SidebarContent>

      <SidebarFooter className="p-3">
        {user && (
          <NavUser
            user={{
              name,
              email,
              avatar: user.photoURL ?? "",
            }}
          />
        )}
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
