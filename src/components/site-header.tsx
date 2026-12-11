"use client";

import { usePathname } from "next/navigation";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function SiteHeader() {
  const pathname = usePathname();

  const title = pathname.startsWith("/dashboard/workspaces") ? "Workspaces" : "Overview";

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-5 lg:px-8">
      <SidebarTrigger className="-ml-1" />

      <Separator orientation="vertical" className="h-5" />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Dashboard</span>

        <span className="text-muted-foreground">/</span>

        <span className="font-medium">{title}</span>
      </nav>
    </header>
  );
}
