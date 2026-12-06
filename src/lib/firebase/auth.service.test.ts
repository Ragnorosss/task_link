import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  sendEmailVerification,
  type User,
} from "firebase/auth";

import { auth } from "@/lib/config/firebas.config";
import { authService } from "./auth.service";

const { authMock } = vi.hoisted(() => ({
  authMock: {
    currentUser: null as User | null,
  },
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  sendEmailVerification: vi.fn(),
  setPersistence: vi.fn(),
  browserLocalPersistence: { type: "LOCAL" },
  browserSessionPersistence: { type: "SESSION" },
}));

vi.mock("@/lib/config/firebas.config", () => ({
  auth: authMock,
}));

function createMockUser(emailVerified = false): User {
  return {
    uid: "user-123",
    email: "user@example.com",
    emailVerified,
    reload: vi.fn().mockResolvedValue(undefined),
    getIdToken: vi.fn().mockResolvedValue("mock-id-token"),
  } as unknown as User;
}

describe("AuthService", () => {
  const email = "user@example.com";
  const password = "Password123";

  beforeEach(() => {
    vi.resetAllMocks();

    authMock.currentUser = null;

    vi.mocked(setPersistence).mockResolvedValue(undefined);
    vi.mocked(sendEmailVerification).mockResolvedValue(undefined);
  });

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

    it("uses local persistence by default", async () => {
      await authService.login(email, password);

      expect(setPersistence).toHaveBeenCalledWith(auth, browserLocalPersistence);
    });

    it("uses local persistence when remember me is enabled", async () => {
      await authService.login(email, password, true);

      expect(setPersistence).toHaveBeenCalledWith(auth, browserLocalPersistence);
    });

    it("uses session persistence when remember me is disabled", async () => {
      await authService.login(email, password, false);

      expect(setPersistence).toHaveBeenCalledWith(auth, browserSessionPersistence);
    });

    it("waits for persistence before signing in", async () => {
      let resolvePersistence!: () => void;

      vi.mocked(setPersistence).mockReturnValueOnce(
        new Promise<void>((resolve) => {
          resolvePersistence = resolve;
        }),
      );

      const loginPromise = authService.login(email, password);

      expect(setPersistence).toHaveBeenCalledOnce();

      expect(signInWithEmailAndPassword).not.toHaveBeenCalled();

      resolvePersistence();

      await loginPromise;

      expect(signInWithEmailAndPassword).toHaveBeenCalledWith(auth, email, password);
    });

    it("does not sign in when persistence configuration fails", async () => {
      const error = new Error("Persistence failed");

      vi.mocked(setPersistence).mockRejectedValueOnce(error);

      await expect(authService.login(email, password)).rejects.toBe(error);

      expect(signInWithEmailAndPassword).not.toHaveBeenCalled();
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

  describe("sendVerificationEmail", () => {
    it("sends a verification email", async () => {
      const user = createMockUser();

      authMock.currentUser = user;

      await authService.sendVerificationEmail();

      expect(sendEmailVerification).toHaveBeenCalledWith(user);
    });

    it("rejects unauthenticated requests", async () => {
      await expect(authService.sendVerificationEmail()).rejects.toThrow(
        "User is not authenticated",
      );

      expect(sendEmailVerification).not.toHaveBeenCalled();
    });

    it("does not send an email to an already verified user", async () => {
      authMock.currentUser = createMockUser(true);

      await authService.sendVerificationEmail();

      expect(sendEmailVerification).not.toHaveBeenCalled();
    });

    it("propagates email delivery errors", async () => {
      authMock.currentUser = createMockUser();

      const error = new Error("Email delivery failed");

      vi.mocked(sendEmailVerification).mockRejectedValueOnce(error);

      await expect(authService.sendVerificationEmail()).rejects.toBe(error);
    });
  });

  describe("checkEmailVerification", () => {
    it("returns false when the user is unauthenticated", async () => {
      await expect(authService.checkEmailVerification()).resolves.toBe(false);
    });

    it("reloads an unverified user", async () => {
      const user = createMockUser();

      authMock.currentUser = user;

      await expect(authService.checkEmailVerification()).resolves.toBe(false);

      expect(user.reload).toHaveBeenCalledOnce();

      expect(user.getIdToken).not.toHaveBeenCalled();
    });

    it("refreshes the token for a verified user", async () => {
      const user = createMockUser(true);

      authMock.currentUser = user;

      await expect(authService.checkEmailVerification()).resolves.toBe(true);

      expect(user.reload).toHaveBeenCalledOnce();

      expect(user.getIdToken).toHaveBeenCalledWith(true);
    });

    it("detects verification after reloading the user", async () => {
      const verificationState = {
        emailVerified: false,
      };

      const user = {
        ...createMockUser(),

        get emailVerified() {
          return verificationState.emailVerified;
        },

        reload: vi.fn().mockImplementation(async () => {
          verificationState.emailVerified = true;
        }),
      };

      authMock.currentUser = user;

      await expect(authService.checkEmailVerification()).resolves.toBe(true);

      expect(user.reload).toHaveBeenCalledOnce();
      expect(user.getIdToken).toHaveBeenCalledWith(true);
    });

    it("returns false when the user signs out during verification", async () => {
      const user = createMockUser(true);

      authMock.currentUser = user;

      vi.mocked(user.reload).mockImplementationOnce(async () => {
        authMock.currentUser = null;
      });

      await expect(authService.checkEmailVerification()).resolves.toBe(false);

      expect(user.getIdToken).not.toHaveBeenCalled();
    });

    it("returns false when the current user changes during verification", async () => {
      const user = createMockUser(true);

      authMock.currentUser = user;

      vi.mocked(user.reload).mockImplementationOnce(async () => {
        authMock.currentUser = {
          ...createMockUser(true),
          uid: "another-user",
        };
      });

      await expect(authService.checkEmailVerification()).resolves.toBe(false);

      expect(user.getIdToken).not.toHaveBeenCalled();
    });

    it("propagates verification check errors", async () => {
      const user = createMockUser();

      authMock.currentUser = user;

      const error = new Error("Unable to reload user");

      vi.mocked(user.reload).mockRejectedValueOnce(error);

      await expect(authService.checkEmailVerification()).rejects.toBe(error);
    });

    it("propagates token refresh errors", async () => {
      const user = createMockUser(true);

      authMock.currentUser = user;

      const error = new Error("Unable to refresh token");

      vi.mocked(user.getIdToken).mockRejectedValueOnce(error);

      await expect(authService.checkEmailVerification()).rejects.toBe(error);
    });
  });
});
