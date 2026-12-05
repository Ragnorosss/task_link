import type { Metadata } from "next";

import { SignInForm } from "@/components/auth/signin-form";

export const metadata: Metadata = {
  title: "Sign in | TaskLink",
  description: "Sign in to your TaskLink account.",
};

export default function SignInPage() {
  return <SignInForm />;
}
