import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AuthGuard } from "@/components/auth/auth-guard";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";

import { WorkspacesProvider } from "@/providers/workspaces.provider";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <WorkspacesProvider>
        <SidebarProvider>
          <AppSidebar />

          <SidebarInset className="min-w-0 bg-background">
            <SiteHeader />

            <main className="flex-1 p-5 md:p-8 lg:p-10">{children}</main>
          </SidebarInset>
        </SidebarProvider>
      </WorkspacesProvider>
    </AuthGuard>
  );
}
