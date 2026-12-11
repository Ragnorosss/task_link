import { beforeEach, describe, expect, it, vi } from "vitest";

import { workspaceService } from "./workspace.service";

const mocks = vi.hoisted(() => ({
  auth: {
    currentUser: null as {
      uid: string;
      emailVerified: boolean;
    } | null,
  },

  db: {},
  onSnapshot: vi.fn(),
  unsubscribe: vi.fn(),
  getProfileSnapshot: vi.fn(),
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),

  writeBatch: vi.fn(),
  batchSet: vi.fn(),
  batchCommit: vi.fn(),

  updateDoc: vi.fn(),
  serverTimestamp: vi.fn(),
}));

vi.mock("@/lib/config/firebas.config", () => ({
  auth: mocks.auth,
  db: mocks.db,
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  onSnapshot: mocks.onSnapshot,
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  query: mocks.query,
  where: mocks.where,
  writeBatch: mocks.writeBatch,
  updateDoc: mocks.updateDoc,
  serverTimestamp: mocks.serverTimestamp,
}));
vi.mock("./user.service", () => ({
  userService: {
    getProfileSnapshot: mocks.getProfileSnapshot,
  },
}));
const USER_ID = "user-123";
const WORKSPACE_ID = "workspace-123";

const collectionReference = {
  path: "workspaces",
};

const workspaceReference = {
  id: WORKSPACE_ID,
  path: `workspaces/${WORKSPACE_ID}`,
};

const memberReference = {
  path: `workspaces/${WORKSPACE_ID}/members/${USER_ID}`,
};

const timestamp = {
  type: "serverTimestamp",
};

const workspaceInput = {
  name: "Development Team",
  description: "TaskLink workspace",
};
const profileSnapshot = {
  displayName: "Test User",
  photoURL: "https://example.com/avatar.png",
};
const storedWorkspace = {
  ...workspaceInput,
  ownerId: USER_ID,
  memberIds: [USER_ID],
  createdAt: timestamp,
  updatedAt: timestamp,
};

describe("WorkspaceService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getProfileSnapshot.mockResolvedValue(profileSnapshot);
    mocks.auth.currentUser = {
      uid: USER_ID,
      emailVerified: true,
    };
    mocks.onSnapshot.mockReturnValue(mocks.unsubscribe);
    mocks.collection.mockReturnValue(collectionReference);

    mocks.doc.mockReturnValue(workspaceReference);

    mocks.serverTimestamp.mockReturnValue(timestamp);

    mocks.writeBatch.mockReturnValue({
      set: mocks.batchSet,
      commit: mocks.batchCommit,
    });

    mocks.batchCommit.mockResolvedValue(undefined);
    mocks.updateDoc.mockResolvedValue(undefined);
  });

  describe("create", () => {
    it("does not create a workspace when the profile is missing", async () => {
      mocks.getProfileSnapshot.mockRejectedValueOnce(new Error("User profile not found."));

      await expect(workspaceService.create(workspaceInput)).rejects.toThrow(
        "User profile not found.",
      );

      expect(mocks.writeBatch).not.toHaveBeenCalled();
      expect(mocks.batchSet).not.toHaveBeenCalled();
      expect(mocks.batchCommit).not.toHaveBeenCalled();
    });

    it("supports profiles without a photo", async () => {
      mocks.getProfileSnapshot.mockResolvedValueOnce({
        displayName: "Test User",
        photoURL: null,
      });

      mocks.doc.mockReturnValueOnce(workspaceReference).mockReturnValueOnce(memberReference);

      await workspaceService.create(workspaceInput);

      expect(mocks.batchSet).toHaveBeenNthCalledWith(2, memberReference, {
        userId: USER_ID,
        role: "owner",
        joinedAt: timestamp,
        displayName: "Test User",
        photoURL: null,
      });
    });
    it("creates a workspace and owner membership atomically", async () => {
      mocks.doc.mockReturnValueOnce(workspaceReference).mockReturnValueOnce(memberReference);

      const result = await workspaceService.create(workspaceInput);

      expect(result).toBe(WORKSPACE_ID);

      expect(mocks.getProfileSnapshot).toHaveBeenCalledWith(USER_ID);

      expect(mocks.writeBatch).toHaveBeenCalledWith(mocks.db);

      expect(mocks.batchSet).toHaveBeenNthCalledWith(1, workspaceReference, storedWorkspace);

      expect(mocks.batchSet).toHaveBeenNthCalledWith(2, memberReference, {
        userId: USER_ID,
        role: "owner",
        joinedAt: timestamp,
        ...profileSnapshot,
      });

      expect(mocks.batchCommit).toHaveBeenCalledOnce();
    });

    it("rejects unauthenticated users", async () => {
      mocks.auth.currentUser = null;

      await expect(workspaceService.create(workspaceInput)).rejects.toThrow(
        "User is not authenticated.",
      );

      expect(mocks.writeBatch).not.toHaveBeenCalled();
    });

    it("rejects unverified users", async () => {
      mocks.auth.currentUser = {
        uid: USER_ID,
        emailVerified: false,
      };

      await expect(workspaceService.create(workspaceInput)).rejects.toThrow(
        "Email verification is required.",
      );

      expect(mocks.writeBatch).not.toHaveBeenCalled();
    });

    it("rejects invalid workspace names", async () => {
      await expect(
        workspaceService.create({
          ...workspaceInput,
          name: "A",
        }),
      ).rejects.toThrow();

      expect(mocks.writeBatch).not.toHaveBeenCalled();
    });

    it("rejects invalid descriptions", async () => {
      await expect(
        workspaceService.create({
          ...workspaceInput,
          description: "a".repeat(501),
        }),
      ).rejects.toThrow();

      expect(mocks.writeBatch).not.toHaveBeenCalled();
    });

    it("trims workspace input", async () => {
      await workspaceService.create({
        name: "  Development Team  ",
        description: "  TaskLink workspace  ",
      });

      expect(mocks.batchSet).toHaveBeenNthCalledWith(1, workspaceReference, storedWorkspace);
    });

    it("propagates batch commit errors", async () => {
      const error = new Error("Unable to create workspace");

      mocks.batchCommit.mockRejectedValueOnce(error);

      await expect(workspaceService.create(workspaceInput)).rejects.toBe(error);
    });
  });

  describe("getById", () => {
    it("returns the requested workspace", async () => {
      mocks.getDoc.mockResolvedValue({
        id: WORKSPACE_ID,
        exists: () => true,
        data: () => storedWorkspace,
      });

      await expect(workspaceService.getById(WORKSPACE_ID)).resolves.toEqual({
        ...storedWorkspace,
        id: WORKSPACE_ID,
      });
    });

    it("returns null if the snapshot does not exist", async () => {
      mocks.getDoc.mockResolvedValue({
        exists: () => false,
      });

      await expect(workspaceService.getById(WORKSPACE_ID)).resolves.toBeNull();
    });

    it("rejects unauthenticated requests", async () => {
      mocks.auth.currentUser = null;

      await expect(workspaceService.getById(WORKSPACE_ID)).rejects.toThrow(
        "User is not authenticated.",
      );

      expect(mocks.getDoc).not.toHaveBeenCalled();
    });

    it("propagates Firestore errors", async () => {
      const error = new Error("Permission denied");

      mocks.getDoc.mockRejectedValueOnce(error);

      await expect(workspaceService.getById(WORKSPACE_ID)).rejects.toBe(error);
    });
  });

  describe("getAll", () => {
    it("returns workspaces for the current user", async () => {
      const membershipFilter = {};
      const workspaceQuery = {};

      mocks.where.mockReturnValue(membershipFilter);
      mocks.query.mockReturnValue(workspaceQuery);

      mocks.getDocs.mockResolvedValue({
        docs: [
          {
            id: WORKSPACE_ID,
            data: () => storedWorkspace,
          },
        ],
      });

      const result = await workspaceService.getAll();

      expect(mocks.where).toHaveBeenCalledWith("memberIds", "array-contains", USER_ID);

      expect(mocks.query).toHaveBeenCalledWith(collectionReference, membershipFilter);

      expect(mocks.getDocs).toHaveBeenCalledWith(workspaceQuery);

      expect(result).toEqual([
        {
          ...storedWorkspace,
          id: WORKSPACE_ID,
        },
      ]);
    });

    it("returns an empty array when no workspaces exist", async () => {
      mocks.getDocs.mockResolvedValue({
        docs: [],
      });

      await expect(workspaceService.getAll()).resolves.toEqual([]);
    });

    it("rejects unauthenticated requests", async () => {
      mocks.auth.currentUser = null;

      await expect(workspaceService.getAll()).rejects.toThrow("User is not authenticated.");

      expect(mocks.getDocs).not.toHaveBeenCalled();
    });

    it("rejects unverified users", async () => {
      mocks.auth.currentUser = {
        uid: USER_ID,
        emailVerified: false,
      };

      await expect(workspaceService.getAll()).rejects.toThrow("Email verification is required.");

      expect(mocks.getDocs).not.toHaveBeenCalled();
    });

    it("propagates query errors", async () => {
      const error = new Error("Unable to load workspaces");

      mocks.getDocs.mockRejectedValueOnce(error);

      await expect(workspaceService.getAll()).rejects.toBe(error);
    });
  });

  describe("update", () => {
    it("updates workspace details", async () => {
      await workspaceService.update(WORKSPACE_ID, {
        name: "Updated Workspace",
      });

      expect(mocks.updateDoc).toHaveBeenCalledWith(workspaceReference, {
        name: "Updated Workspace",
        updatedAt: timestamp,
      });
    });

    it("supports partial updates", async () => {
      await workspaceService.update(WORKSPACE_ID, {
        description: "New description",
      });

      expect(mocks.updateDoc).toHaveBeenCalledWith(workspaceReference, {
        description: "New description",
        updatedAt: timestamp,
      });
    });

    it("rejects empty updates", async () => {
      await expect(workspaceService.update(WORKSPACE_ID, {})).rejects.toThrow();

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("rejects invalid workspace details", async () => {
      await expect(
        workspaceService.update(WORKSPACE_ID, {
          name: "",
        }),
      ).rejects.toThrow();

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("rejects unauthenticated requests", async () => {
      mocks.auth.currentUser = null;

      await expect(workspaceService.update(WORKSPACE_ID, workspaceInput)).rejects.toThrow(
        "User is not authenticated.",
      );

      expect(mocks.updateDoc).not.toHaveBeenCalled();
    });

    it("propagates update errors", async () => {
      const error = new Error("Permission denied");

      mocks.updateDoc.mockRejectedValueOnce(error);

      await expect(workspaceService.update(WORKSPACE_ID, workspaceInput)).rejects.toBe(error);
    });
  });

  describe("subscribeAll", () => {
    it("subscribes to workspaces of the current user", () => {
      const filter = {};
      const workspaceQuery = {};

      mocks.where.mockReturnValue(filter);
      mocks.query.mockReturnValue(workspaceQuery);

      const onChange = vi.fn();
      const onError = vi.fn();

      const unsubscribe = workspaceService.subscribeAll(onChange, onError);

      expect(mocks.where).toHaveBeenCalledWith("memberIds", "array-contains", USER_ID);

      expect(mocks.query).toHaveBeenCalledWith(collectionReference, filter);

      expect(mocks.onSnapshot).toHaveBeenCalledWith(workspaceQuery, expect.any(Function), onError);

      expect(unsubscribe).toBe(mocks.unsubscribe);
    });

    it("emits workspace snapshots", () => {
      const onChange = vi.fn();

      workspaceService.subscribeAll(onChange, vi.fn());

      const callback = mocks.onSnapshot.mock.calls[0][1];

      callback({
        docs: [
          {
            id: WORKSPACE_ID,
            data: () => storedWorkspace,
          },
        ],
      });

      expect(onChange).toHaveBeenCalledWith([
        {
          ...storedWorkspace,
          id: WORKSPACE_ID,
        },
      ]);
    });

    it("emits an empty workspace list", () => {
      const onChange = vi.fn();

      workspaceService.subscribeAll(onChange, vi.fn());

      const callback = mocks.onSnapshot.mock.calls[0][1];

      callback({ docs: [] });

      expect(onChange).toHaveBeenCalledWith([]);
    });

    it("forwards subscription errors", () => {
      const onError = vi.fn();
      const error = new Error("Permission denied");

      workspaceService.subscribeAll(vi.fn(), onError);

      const callback = mocks.onSnapshot.mock.calls[0][2];

      callback(error);

      expect(onError).toHaveBeenCalledWith(error);
    });

    it("rejects unauthenticated users", () => {
      mocks.auth.currentUser = null;

      expect(() => workspaceService.subscribeAll(vi.fn(), vi.fn())).toThrow(
        "User is not authenticated.",
      );

      expect(mocks.onSnapshot).not.toHaveBeenCalled();
    });

    it("rejects unverified users", () => {
      mocks.auth.currentUser = {
        uid: USER_ID,
        emailVerified: false,
      };

      expect(() => workspaceService.subscribeAll(vi.fn(), vi.fn())).toThrow(
        "Email verification is required.",
      );

      expect(mocks.onSnapshot).not.toHaveBeenCalled();
    });
  });

  describe("subscribeById", () => {
    it("subscribes to a workspace document", () => {
      const onChange = vi.fn();
      const onError = vi.fn();

      const unsubscribe = workspaceService.subscribeById(WORKSPACE_ID, onChange, onError);

      expect(mocks.onSnapshot).toHaveBeenCalledWith(
        workspaceReference,
        expect.any(Function),
        onError,
      );

      expect(unsubscribe).toBe(mocks.unsubscribe);
    });

    it("emits workspace document updates", () => {
      const onChange = vi.fn();

      workspaceService.subscribeById(WORKSPACE_ID, onChange, vi.fn());

      const callback = mocks.onSnapshot.mock.calls[0][1];

      callback({
        id: WORKSPACE_ID,
        exists: () => true,
        data: () => storedWorkspace,
      });

      expect(onChange).toHaveBeenCalledWith({
        ...storedWorkspace,
        id: WORKSPACE_ID,
      });
    });

    it("emits null when the supplied snapshot does not exist", () => {
      const onChange = vi.fn();

      workspaceService.subscribeById(WORKSPACE_ID, onChange, vi.fn());

      const callback = mocks.onSnapshot.mock.calls[0][1];

      callback({
        exists: () => false,
      });

      expect(onChange).toHaveBeenCalledWith(null);
    });

    it("forwards subscription errors", () => {
      const onError = vi.fn();
      const error = new Error("Permission denied");

      workspaceService.subscribeById(WORKSPACE_ID, vi.fn(), onError);

      const callback = mocks.onSnapshot.mock.calls[0][2];

      callback(error);

      expect(onError).toHaveBeenCalledWith(error);
    });

    it("rejects unauthenticated users", () => {
      mocks.auth.currentUser = null;

      expect(() => workspaceService.subscribeById(WORKSPACE_ID, vi.fn(), vi.fn())).toThrow(
        "User is not authenticated.",
      );

      expect(mocks.onSnapshot).not.toHaveBeenCalled();
    });
  });
});
