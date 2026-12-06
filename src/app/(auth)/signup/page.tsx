import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/signup-form";
import { GuestGuard } from "@/components/auth/guest-guard";

export const metadata: Metadata = {
  title: "Sign up | TaskLink",
  description: "Create your TaskLink account.",
};

export default function SignUpPage() {
  return (
    <GuestGuard>
      <SignUpForm />
    </GuestGuard>
  );
}
