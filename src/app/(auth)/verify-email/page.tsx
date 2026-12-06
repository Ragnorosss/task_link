import type { Metadata } from "next";

import { VerifyEmailForm } from "@/components/auth/verify-email-form";

export const metadata: Metadata = {
  title: "Verify Email | TaskLink",
  description: "Verify your TaskLink email address.",
};

export default function VerifyEmailPage() {
  return <VerifyEmailForm />;
}
