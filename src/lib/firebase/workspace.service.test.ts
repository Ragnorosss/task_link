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
  getDoc: mocks.getDoc,
  getDocs: mocks.getDocs,
  query: mocks.query,
  where: mocks.where,
  writeBatch: mocks.writeBatch,
  updateDoc: mocks.updateDoc,
  serverTimestamp: mocks.serverTimestamp,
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

    mocks.auth.currentUser = {
      uid: USER_ID,
      emailVerified: true,
    };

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
    it("creates a workspace and owner membership atomically", async () => {
      mocks.doc.mockReturnValueOnce(workspaceReference).mockReturnValueOnce(memberReference);

      const result = await workspaceService.create(workspaceInput);

      expect(result).toBe(WORKSPACE_ID);

      expect(mocks.writeBatch).toHaveBeenCalledWith(mocks.db);

      expect(mocks.batchSet).toHaveBeenNthCalledWith(1, workspaceReference, storedWorkspace);

      expect(mocks.batchSet).toHaveBeenNthCalledWith(2, memberReference, {
        userId: USER_ID,
        role: "owner",
        joinedAt: timestamp,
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
});
