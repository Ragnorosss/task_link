import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Workspaces",
};

export default function WorkspacesPage() {
  return (
    <section className="mx-auto max-w-7xl">
      <p className="font-mono text-xs tracking-widest text-primary uppercase">Your organization</p>

      <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
        Workspaces
      </h1>

      <p className="mt-3 text-sm text-muted-foreground">
        Organize your projects, teams and responsibilities.
      </p>
    </section>
  );
}
