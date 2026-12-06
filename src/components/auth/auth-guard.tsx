"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/providers/auth.provider";

interface AuthGuardProps {
  children: ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const { user, profile, isLoading, error } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace("/signin");
      return;
    }

    if (!user.emailVerified) {
      router.replace("/verify-email");
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div
          role="status"
          aria-label="Loading"
          className="size-7 animate-spin rounded-full border-2 border-neutral-200 border-t-indigo-600"
        />
      </div>
    );
  }

  if (!user || !user.emailVerified) {
    return null;
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
        <h1 className="text-xl font-semibold">Unable to load your profile</h1>

        <p className="text-sm text-neutral-500" role="alert">
          {error ?? "Your profile is unavailable."}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  return children;
}
