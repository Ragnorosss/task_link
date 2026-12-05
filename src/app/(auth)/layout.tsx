import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-neutral-50 text-neutral-900">
      <header className="px-6 py-6 sm:px-10">
        <span className="text-xl font-semibold tracking-tight">
          TaskLink<span className="text-indigo-600">.</span>
        </span>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>

      <footer className="py-6 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} TaskLink. All rights reserved.
      </footer>
    </main>
  );
}
