import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Sign up | TaskLink",
  description: "Create your TaskLink account.",
};

export default function SignUpPage() {
  return <SignUpForm />;
}
