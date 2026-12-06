import { describe, expect, it, vi } from "vitest";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";

import { auth } from "@/lib/config/firebas.config";
import { authService } from "./auth.service";

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
}));

vi.mock("@/lib/config/firebas.config", () => ({
  auth: {},
}));

describe("AuthService", () => {
  const email = "user@example.com";
  const password = "Password123";

  describe("register", () => {
    it("registers a user through Firebase Authentication", async () => {
      await authService.register(email, password);

      expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(auth, email, password);
    });

    it("propagates registration errors", async () => {
      const error = new Error("Registration failed");

      vi.mocked(createUserWithEmailAndPassword).mockRejectedValueOnce(error);

      await expect(authService.register(email, password)).rejects.toBe(error);
    });
  });

  describe("login", () => {
    it("signs in a user through Firebase Authentication", async () => {
      await authService.login(email, password);

      expect(signInWithEmailAndPassword).toHaveBeenCalledWith(auth, email, password);
    });

    it("propagates authentication errors", async () => {
      const error = new Error("Invalid credentials");

      vi.mocked(signInWithEmailAndPassword).mockRejectedValueOnce(error);

      await expect(authService.login(email, password)).rejects.toBe(error);
    });
  });

  describe("logout", () => {
    it("signs out the current user", async () => {
      await authService.logout();

      expect(signOut).toHaveBeenCalledWith(auth);
    });

    it("propagates sign-out errors", async () => {
      const error = new Error("Sign out failed");

      vi.mocked(signOut).mockRejectedValueOnce(error);

      await expect(authService.logout()).rejects.toBe(error);
    });
  });

  describe("resetPassword", () => {
    it("sends a password reset email", async () => {
      await authService.resetPassword(email);

      expect(sendPasswordResetEmail).toHaveBeenCalledWith(auth, email);
    });

    it("propagates password reset errors", async () => {
      const error = new Error("Password reset failed");

      vi.mocked(sendPasswordResetEmail).mockRejectedValueOnce(error);

      await expect(authService.resetPassword(email)).rejects.toBe(error);
    });
  });
});
