import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: {
    currentUser: null as {
      uid: string;
      emailVerified: boolean;
    } | null,
  },
  updateDoc: vi.fn(),
  getProfileSnapshot: vi.fn(),
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  writeBatch: vi.fn(),
  batchDelete: vi.fn(),
  batchUpdate: vi.fn(),
  batchSet: vi.fn(),
  batchCommit: vi.fn(),
  arrayRemove: vi.fn(),
  serverTimestamp: vi.fn(),
  onSnapshot: vi.fn(),
}));

vi.mock("@/lib/config/firebas.config", () => ({
  auth: mocks.auth,
  db: {},
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  updateDoc: mocks.updateDoc,
  getDoc: mocks.getDoc,
  writeBatch: mocks.writeBatch,
  arrayRemove: mocks.arrayRemove,
  serverTimestamp: mocks.serverTimestamp,
  getDocs: mocks.getDocs,
  onSnapshot: mocks.onSnapshot,
}));
vi.mock("./user.service", () => ({
  userService: {
    getProfileSnapshot: mocks.getProfileSnapshot,
  },
}));
import { workspaceMemberService } from "./workspace-member.service";

const WORKSPACE_ID = "workspace-123";
const USER_ID = "user-123";

const member = {
  userId: USER_ID,
  role: "owner",
  joinedAt: { seconds: 1760000000, nanoseconds: 0 },
};
const profileSnapshot = {
  displayName: "Test User",
  photoURL: "https://example.com/avatar.png",
};
describe("WorkspaceMemberService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getProfileSnapshot.mockResolvedValue(profileSnapshot);

    mocks.updateDoc.mockResolvedValue(undefined);
    mocks.auth.currentUser = {
      uid: USER_ID,
      emailVerified: true,
    };

    mocks.collection.mockReturnValue("members-reference");
    mocks.doc.mockReturnValue("member-reference");
    mocks.writeBatch.mockReturnValue({
      delete: mocks.batchDelete,
      update: mocks.batchUpdate,
      set: mocks.batchSet,
      commit: mocks.batchCommit,
    });

    mocks.batchCommit.mockResolvedValue(undefined);

    mocks.serverTimestamp.mockReturnValue("server-timestamp");

    mocks.arrayRemove.mockImplementation((uid: string) => ({
      operation: "arrayRemove",
      uid,
    }));
  });
  describe("syncCurrentProfile", () => {
    it("synchronizes a legacy membership", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => member,
      });

      await workspaceMemberService.syncCurrentProfile(WORKSPACE_ID);

      expect(mocks.getProfileSnapshot).toHaveBeenCalledWith(USER_ID);

      expect(mocks.updateDoc).toHaveBeenCalledWith("member-reference", profileSnapshot);
    });

    it("updates outdated profile data", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({
          ...member,
          displayName: "Old Name",
          photoURL: null,
        }),
      });

      await workspaceMemberService.syncCurrentProfile(WORKSPACE_ID);

      expect(mocks.updateDoc).toHaveBeenCalledWith("member-reference", profileSnapshot);
    });

    it("does not write unchanged profile data", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({
          ...member,
          ...profileSnapshot,
        }),
      });

      await workspaceMemberService.syncCurrentProfile(WORKSPACE_ID);

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("supports removing a profile photo", async () => {
      mocks.getProfileSnapshot.mockResolvedValueOnce({
        ...profileSnapshot,
        photoURL: null,
      });

      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({
          ...member,
          ...profileSnapshot,
        }),
      });

      await workspaceMemberService.syncCurrentProfile(WORKSPACE_ID);

      expect(mocks.updateDoc).toHaveBeenCalledWith("member-reference", {
        displayName: "Test User",
        photoURL: null,
      });
    });

    it("rejects missing memberships", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => false,
      });

      await expect(workspaceMemberService.syncCurrentProfile(WORKSPACE_ID)).rejects.toThrow(
        "Workspace member not found.",
      );

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("rejects unauthenticated users", async () => {
      mocks.auth.currentUser = null;

      await expect(workspaceMemberService.syncCurrentProfile(WORKSPACE_ID)).rejects.toThrow(
        "User is not authenticated.",
      );

      expect(mocks.getProfileSnapshot).not.toHaveBeenCalled();

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("rejects unverified users", async () => {
      mocks.auth.currentUser = {
        uid: USER_ID,
        emailVerified: false,
      };

      await expect(workspaceMemberService.syncCurrentProfile(WORKSPACE_ID)).rejects.toThrow(
        "Email verification is required.",
      );

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("propagates profile read errors", async () => {
      const error = new Error("Profile unavailable");

      mocks.getProfileSnapshot.mockRejectedValueOnce(error);

      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => member,
      });

      await expect(workspaceMemberService.syncCurrentProfile(WORKSPACE_ID)).rejects.toBe(error);

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("propagates Firestore update errors", async () => {
      const error = new Error("Permission denied");

      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => member,
      });

      mocks.updateDoc.mockRejectedValueOnce(error);

      await expect(workspaceMemberService.syncCurrentProfile(WORKSPACE_ID)).rejects.toBe(error);
    });
  });
  describe("Authentication", () => {
    it("rejects unauthenticated users", async () => {
      mocks.auth.currentUser = null;

      await expect(workspaceMemberService.getAll(WORKSPACE_ID)).rejects.toThrow(
        "User is not authenticated.",
      );

      expect(mocks.getDocs).not.toHaveBeenCalled();
    });

    it("rejects unverified users", async () => {
      mocks.auth.currentUser = {
        uid: USER_ID,
        emailVerified: false,
      };

      await expect(workspaceMemberService.getAll(WORKSPACE_ID)).rejects.toThrow(
        "Email verification is required.",
      );

      expect(mocks.getDocs).not.toHaveBeenCalled();
    });
  });

  describe("getAll", () => {
    it("returns workspace members", async () => {
      mocks.getDocs.mockResolvedValue({
        docs: [
          {
            data: () => member,
          },
        ],
      });

      const result = await workspaceMemberService.getAll(WORKSPACE_ID);

      expect(result).toEqual([member]);

      expect(mocks.collection).toHaveBeenCalledWith({}, "workspaces", WORKSPACE_ID, "members");
    });

    it("returns an empty member list", async () => {
      mocks.getDocs.mockResolvedValue({
        docs: [],
      });

      await expect(workspaceMemberService.getAll(WORKSPACE_ID)).resolves.toEqual([]);
    });

    it("propagates Firestore errors", async () => {
      const error = new Error("Permission denied");

      mocks.getDocs.mockRejectedValue(error);

      await expect(workspaceMemberService.getAll(WORKSPACE_ID)).rejects.toBe(error);
    });
  });

  describe("getById", () => {
    it("returns a specific member", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => member,
      });

      await expect(workspaceMemberService.getById(WORKSPACE_ID, USER_ID)).resolves.toEqual(member);

      expect(mocks.doc).toHaveBeenCalledWith("members-reference", USER_ID);
    });

    it("returns null for a missing member", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => false,
      });

      await expect(workspaceMemberService.getById(WORKSPACE_ID, USER_ID)).resolves.toBeNull();
    });
  });

  describe("getCurrentRole", () => {
    it.each(["owner", "admin", "member"] as const)("returns the current role: %s", async (role) => {
      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({
          ...member,
          role,
        }),
      });

      await expect(workspaceMemberService.getCurrentRole(WORKSPACE_ID)).resolves.toBe(role);
    });

    it("returns null when membership is missing", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => false,
      });

      await expect(workspaceMemberService.getCurrentRole(WORKSPACE_ID)).resolves.toBeNull();
    });
  });

  describe("subscribeAll", () => {
    it("returns the Firestore unsubscribe function", () => {
      const unsubscribe = vi.fn();

      mocks.onSnapshot.mockReturnValue(unsubscribe);

      const result = workspaceMemberService.subscribeAll(WORKSPACE_ID, vi.fn(), vi.fn());

      expect(result).toBe(unsubscribe);
    });

    it("provides realtime member updates", () => {
      const onChange = vi.fn();

      workspaceMemberService.subscribeAll(WORKSPACE_ID, onChange, vi.fn());

      const callback = mocks.onSnapshot.mock.calls[0]![1];

      callback({
        docs: [
          {
            data: () => member,
          },
        ],
      });

      expect(onChange).toHaveBeenCalledWith([member]);
    });

    it("provides subscription errors", () => {
      const onError = vi.fn();

      workspaceMemberService.subscribeAll(WORKSPACE_ID, vi.fn(), onError);

      const error = new Error("Permission denied");

      const callback = mocks.onSnapshot.mock.calls[0]![2];

      callback(error);

      expect(onError).toHaveBeenCalledWith(error);
    });

    it("rejects unauthenticated subscriptions", () => {
      mocks.auth.currentUser = null;

      expect(() => workspaceMemberService.subscribeAll(WORKSPACE_ID, vi.fn(), vi.fn())).toThrow(
        "User is not authenticated.",
      );

      expect(mocks.onSnapshot).not.toHaveBeenCalled();
    });
  });
  describe("remove", () => {
    const TARGET_UID = "target-123";

    it("removes a member using an atomic batch", async () => {
      mocks.getDoc
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => member,
        })
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => ({
            ...member,
            userId: TARGET_UID,
            role: "member",
          }),
        });

      mocks.doc
        .mockReturnValueOnce("actor-reference")
        .mockReturnValueOnce("target-reference")
        .mockReturnValueOnce("workspace-reference")
        .mockReturnValueOnce("target-reference")
        .mockReturnValueOnce("removal-reference");

      await workspaceMemberService.remove(WORKSPACE_ID, TARGET_UID);

      expect(mocks.writeBatch).toHaveBeenCalledOnce();

      expect(mocks.batchDelete).toHaveBeenCalledWith("target-reference");

      expect(mocks.batchUpdate).toHaveBeenCalledWith("workspace-reference", {
        memberIds: {
          operation: "arrayRemove",
          uid: TARGET_UID,
        },
        updatedAt: "server-timestamp",
      });

      expect(mocks.doc).toHaveBeenCalledWith(
        "workspace-reference",
        "membershipRemovals",
        TARGET_UID,
      );

      expect(mocks.batchSet).toHaveBeenCalledWith("removal-reference", {
        userId: TARGET_UID,
        removedAt: "server-timestamp",
        removedBy: USER_ID,
      });

      expect(mocks.batchCommit).toHaveBeenCalledOnce();
    });

    it("rejects removing yourself", async () => {
      await expect(workspaceMemberService.remove(WORKSPACE_ID, USER_ID)).rejects.toThrow(
        "Use the leave workspace action instead.",
      );

      expect(mocks.writeBatch).not.toHaveBeenCalled();
    });

    it("rejects removing another admin as admin", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({
          ...member,
          role: "admin",
        }),
      });

      await expect(workspaceMemberService.remove(WORKSPACE_ID, TARGET_UID)).rejects.toThrow(
        "You do not have permission to remove this member.",
      );

      expect(mocks.writeBatch).not.toHaveBeenCalled();
    });
  });

  describe("leave", () => {
    it.each(["admin", "member"] as const)(
      "allows %s to leave using an atomic batch",
      async (role) => {
        mocks.getDoc.mockResolvedValue({
          exists: () => true,
          data: () => ({
            ...member,
            role,
          }),
        });

        mocks.doc
          .mockReturnValueOnce("member-reference")
          .mockReturnValueOnce("workspace-reference")
          .mockReturnValueOnce("member-reference")
          .mockReturnValueOnce("removal-reference");

        await workspaceMemberService.leave(WORKSPACE_ID);

        expect(mocks.writeBatch).toHaveBeenCalledOnce();

        expect(mocks.batchDelete).toHaveBeenCalledWith("member-reference");

        expect(mocks.batchUpdate).toHaveBeenCalledWith("workspace-reference", {
          memberIds: {
            operation: "arrayRemove",
            uid: USER_ID,
          },
          updatedAt: "server-timestamp",
        });

        expect(mocks.batchSet).toHaveBeenCalledWith("removal-reference", {
          userId: USER_ID,
          removedAt: "server-timestamp",
          removedBy: USER_ID,
        });

        expect(mocks.batchCommit).toHaveBeenCalledOnce();
      },
    );

    it("prevents the owner from leaving", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => member,
      });

      await expect(workspaceMemberService.leave(WORKSPACE_ID)).rejects.toThrow(
        "You cannot leave this workspace.",
      );

      expect(mocks.writeBatch).not.toHaveBeenCalled();
    });

    it("propagates batch commit errors", async () => {
      const error = new Error("Permission denied");

      mocks.getDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({
          ...member,
          role: "member",
        }),
      });

      mocks.batchCommit.mockRejectedValueOnce(error);

      await expect(workspaceMemberService.leave(WORKSPACE_ID)).rejects.toBe(error);
    });
  });

  describe("updateRole", () => {
    const TARGET_UID = "target-123";

    it("allows the owner to promote a member", async () => {
      mocks.getDoc
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => member,
        })
        .mockResolvedValueOnce({
          exists: () => true,
          data: () => ({
            ...member,
            userId: TARGET_UID,
            role: "member",
          }),
        });

      await workspaceMemberService.updateRole(WORKSPACE_ID, TARGET_UID, "admin");

      expect(mocks.updateDoc).toHaveBeenCalledWith("member-reference", {
        role: "admin",
      });
    });

    it("rejects changing your own role", async () => {
      await expect(
        workspaceMemberService.updateRole(WORKSPACE_ID, USER_ID, "admin"),
      ).rejects.toThrow("You cannot change your own role.");

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });
  });
});
