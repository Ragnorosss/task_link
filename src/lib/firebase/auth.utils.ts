import { auth } from "@/lib/config/firebas.config";

export function requireVerifiedUser() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User is not authenticated.");
  }

  if (!user.emailVerified) {
    throw new Error("Email verification is required.");
  }

  return user;
}
