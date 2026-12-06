"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";

import { authService } from "@/lib/firebase/auth.service";
import { useAuth } from "@/providers/auth.provider";

export function VerifyEmailForm() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const [isSending, setIsSending] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [cooldown, setCooldown] = useState(0);

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      router.replace("/signin");
      return;
    }

    if (user.emailVerified) {
      router.replace("/dashboard");
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timeout = window.setTimeout(() => {
      setCooldown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [cooldown]);

  const handleSendEmail = async () => {
    setIsSending(true);
    setError(null);
    setMessage(null);

    try {
      await authService.sendVerificationEmail();

      setMessage("Verification email sent. Check your inbox.");
      setCooldown(60);
    } catch (error) {
      if (error instanceof FirebaseError && error.code === "auth/too-many-requests") {
        setCooldown(60);
        setError("Too many requests. Please try again later.");
      } else {
        setError("Unable to send verification email.");
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleCheckVerification = async () => {
    setIsChecking(true);
    setError(null);
    setMessage(null);

    try {
      const isVerified = await authService.checkEmailVerification();

      if (isVerified) {
        window.location.replace("/dashboard");
        return;
      }

      setError("Your email address has not been verified yet.");
    } catch {
      setError("Unable to check verification status.");
    } finally {
      setIsChecking(false);
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setError(null);
    setMessage(null);

    try {
      await authService.logout();
      router.replace("/signin");
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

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

  if (!user || user.emailVerified) {
    return null;
  }

  const isBusy = isSending || isChecking || isSigningOut;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Verify your email</h1>

        <p className="text-sm leading-6 text-neutral-500">
          Verify your email address to access your TaskLink account.
        </p>

        <p className="break-all text-sm font-medium">{user.email}</p>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleCheckVerification}
          disabled={isBusy}
          className="h-11 w-full rounded-lg bg-indigo-600 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          {isChecking ? "Checking..." : "I've verified my email"}
        </button>

        <button
          type="button"
          onClick={handleSendEmail}
          disabled={isBusy || cooldown > 0}
          className="h-11 w-full rounded-lg border border-neutral-300 text-sm font-medium transition-colors hover:bg-neutral-50 disabled:opacity-50"
        >
          {isSending
            ? "Sending..."
            : cooldown > 0
              ? `Send again in ${cooldown}s`
              : "Send verification email"}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isBusy}
          className="w-full py-3 text-sm text-neutral-500 hover:text-neutral-900 disabled:opacity-50"
        >
          {isSigningOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );
}
