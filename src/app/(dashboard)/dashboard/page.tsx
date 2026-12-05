import type { Metadata } from "next";

import { SignOutButton } from "@/components/auth/signout-button";

export const metadata: Metadata = {
  title: "Dashboard | TaskLink",
};

export default function DashboardPage() {
  return (
    <main className="min-h-dvh bg-neutral-50 text-neutral-900">
      <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-8 py-4">
        <span className="text-xl font-semibold tracking-tight">
          TaskLink<span className="text-indigo-600">.</span>
        </span>

        <SignOutButton />
      </header>

      <section className="mx-auto max-w-7xl px-8 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Your workspaces</h1>

        <p className="mt-2 text-sm text-neutral-500">Manage your projects, boards and tasks.</p>
      </section>
    </main>
  );
}
