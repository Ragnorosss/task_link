import type { Metadata } from "next";

import { SignInForm } from "@/components/auth/signin-form";
import { GuestGuard } from "@/components/auth/guest-guard";

export const metadata: Metadata = {
  title: "Sign in | TaskLink",
  description: "Sign in to your TaskLink account.",
};

export default function SignInPage() {
  return (
    <GuestGuard>
      <SignInForm />
    </GuestGuard>
  );
}
