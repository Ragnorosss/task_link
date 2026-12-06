"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/providers/auth.provider";

interface GuestGuardProps {
  children: ReactNode;
}

export function GuestGuard({ children }: GuestGuardProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !user) return;

    router.replace(user.emailVerified ? "/dashboard" : "/verify-email");
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <div
          role="status"
          aria-label="Loading"
          className="size-7 animate-spin rounded-full border-2 border-neutral-200 border-t-indigo-600"
        />
      </div>
    );
  }

  if (user) {
    return null;
  }

  return children;
}
