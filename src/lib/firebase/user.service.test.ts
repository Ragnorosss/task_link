import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "firebase/auth";

import { userService } from "./user.service";

const mocks = vi.hoisted(() => ({
  doc: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(),

  transaction: {
    get: vi.fn(),
    set: vi.fn(),
  },

  reference: {
    id: "user-123",
  },

  timestamp: {
    seconds: 1700000000,
    nanoseconds: 0,
  },
}));

vi.mock("firebase/firestore", () => ({
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  updateDoc: mocks.updateDoc,
  runTransaction: mocks.runTransaction,
  serverTimestamp: mocks.serverTimestamp,
}));

vi.mock("@/lib/config/firebas.config", () => ({
  db: {},
}));

const mockUser = {
  uid: "user-123",
  email: "user@example.com",
  displayName: "Test User",
  photoURL: null,
} as User;

const mockProfile = {
  uid: "user-123",
  email: "user@example.com",
  displayName: "Test User",
  photoURL: null,
  createdAt: mocks.timestamp,
  updatedAt: mocks.timestamp,
};

beforeEach(() => {
  mocks.doc.mockReturnValue(mocks.reference);
  mocks.serverTimestamp.mockReturnValue(mocks.timestamp);

  mocks.runTransaction.mockImplementation(
    async (_db: unknown, callback: (transaction: typeof mocks.transaction) => Promise<void>) => {
      await callback(mocks.transaction);
    },
  );
});

describe("UserService", () => {
  describe("createProfile", () => {
    it("creates a new user profile", async () => {
      mocks.transaction.get.mockResolvedValueOnce({
        exists: () => false,
      });

      await userService.createProfile(mockUser);

      expect(mocks.transaction.set).toHaveBeenCalledWith(mocks.reference, mockProfile);
    });
    describe("getProfileSnapshot", () => {
      it("returns only workspace-safe profile fields", async () => {
        mocks.getDoc.mockResolvedValueOnce({
          exists: () => true,
          data: () => mockProfile,
        });

        await expect(userService.getProfileSnapshot("user-123")).resolves.toEqual({
          displayName: "Test User",
          photoURL: null,
        });
      });

      it("preserves the profile photo URL", async () => {
        const photoURL = "https://example.com/avatar.png";

        mocks.getDoc.mockResolvedValueOnce({
          exists: () => true,
          data: () => ({
            ...mockProfile,
            photoURL,
          }),
        });

        await expect(userService.getProfileSnapshot("user-123")).resolves.toEqual({
          displayName: "Test User",
          photoURL,
        });
      });

      it("rejects missing user profiles", async () => {
        mocks.getDoc.mockResolvedValueOnce({
          exists: () => false,
        });

        await expect(userService.getProfileSnapshot("user-123")).rejects.toThrow(
          "User profile not found.",
        );
      });

      it("propagates Firestore read errors", async () => {
        const error = new Error("Permission denied");

        mocks.getDoc.mockRejectedValueOnce(error);

        await expect(userService.getProfileSnapshot("user-123")).rejects.toBe(error);
      });
    });
    it("does not overwrite an existing profile", async () => {
      mocks.transaction.get.mockResolvedValueOnce({
        exists: () => true,
      });

      await userService.createProfile(mockUser);

      expect(mocks.transaction.set).not.toHaveBeenCalled();
    });

    it("rejects users without an email address", async () => {
      const user = {
        ...mockUser,
        email: null,
      } as User;

      await expect(userService.createProfile(user)).rejects.toThrow("User email is required");

      expect(mocks.runTransaction).not.toHaveBeenCalled();
    });

    it("uses the email username as a fallback display name", async () => {
      mocks.transaction.get.mockResolvedValueOnce({
        exists: () => false,
      });

      const user = {
        ...mockUser,
        displayName: null,
      } as User;

      await userService.createProfile(user);

      expect(mocks.transaction.set).toHaveBeenCalledWith(
        mocks.reference,
        expect.objectContaining({
          displayName: "user",
        }),
      );
    });
  });

  describe("getProfile", () => {
    it("returns an existing profile", async () => {
      mocks.getDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => mockProfile,
      });

      await expect(userService.getProfile("user-123")).resolves.toEqual(mockProfile);
    });

    it("returns null when the profile does not exist", async () => {
      mocks.getDoc.mockResolvedValueOnce({
        exists: () => false,
      });

      await expect(userService.getProfile("user-123")).resolves.toBeNull();
    });
  });

  describe("updateProfile", () => {
    it("updates profile data and the updatedAt timestamp", async () => {
      await userService.updateProfile("user-123", {
        displayName: "Updated User",
      });

      expect(mocks.updateDoc).toHaveBeenCalledWith(mocks.reference, {
        displayName: "Updated User",
        updatedAt: mocks.timestamp,
      });
    });

    it("propagates Firestore update errors", async () => {
      const error = new Error("Permission denied");

      mocks.updateDoc.mockRejectedValueOnce(error);

      await expect(
        userService.updateProfile("user-123", {
          displayName: "Updated User",
        }),
      ).rejects.toBe(error);
    });
  });
});
