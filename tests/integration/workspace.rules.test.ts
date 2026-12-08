import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
  type RulesTestContext,
} from "@firebase/rules-unit-testing";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  query,
  where,
} from "firebase/firestore";

import { readFileSync } from "node:fs";

const PROJECT_ID = "demo-tasklink";

const WORKSPACE_ID = "workspace-123";

const OWNER_UID = "owner-123";
const ADMIN_UID = "admin-123";
const MEMBER_UID = "member-123";
const OUTSIDER_UID = "outsider-123";
type TestFirestore = ReturnType<RulesTestContext["firestore"]>;
let testEnv: RulesTestEnvironment;

function getUserDb(uid: string, verified = true) {
  return testEnv
    .authenticatedContext(uid, {
      email: `${uid}@example.com`,
      email_verified: verified,
    })
    .firestore();
}

function getGuestDb() {
  return testEnv.unauthenticatedContext().firestore();
}

function workspaceRef(db: TestFirestore) {
  return doc(db, "workspaces", WORKSPACE_ID);
}

function memberRef(db: TestFirestore, uid: string) {
  return doc(db, "workspaces", WORKSPACE_ID, "members", uid);
}

function workspaceData(uid = OWNER_UID) {
  return {
    name: "Development Team",
    description: "TaskLink workspace",
    ownerId: uid,
    memberIds: [uid],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function memberData(uid: string, role: "owner" | "admin" | "member") {
  return {
    userId: uid,
    role,
    joinedAt: serverTimestamp(),
  };
}

function createWorkspace(
  db: TestFirestore,
  uid = OWNER_UID,
  overrides: Record<string, unknown> = {},
) {
  const batch = writeBatch(db);

  batch.set(workspaceRef(db), {
    ...workspaceData(uid),
    ...overrides,
  });

  batch.set(memberRef(db, uid), memberData(uid, "owner"));

  return batch.commit();
}

async function seedWorkspace() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();

    const batch = writeBatch(db);

    batch.set(workspaceRef(db), {
      ...workspaceData(),
      memberIds: [OWNER_UID, ADMIN_UID, MEMBER_UID],
    });

    batch.set(memberRef(db, OWNER_UID), memberData(OWNER_UID, "owner"));

    batch.set(memberRef(db, ADMIN_UID), memberData(ADMIN_UID, "admin"));

    batch.set(memberRef(db, MEMBER_UID), memberData(MEMBER_UID, "member"));

    await batch.commit();
  });
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv?.cleanup();
});

describe("Workspace security rules", () => {
  describe("Create workspace", () => {
    it("allows a verified user to create a workspace", async () => {
      const db = getUserDb(OWNER_UID);

      await assertSucceeds(createWorkspace(db));

      const workspace = await getDoc(workspaceRef(db));
      const member = await getDoc(memberRef(db, OWNER_UID));

      expect(workspace.exists()).toBe(true);
      expect(member.data()?.role).toBe("owner");
    });

    it("denies unauthenticated workspace creation", async () => {
      await assertFails(createWorkspace(getGuestDb()));
    });

    it("denies workspace creation for unverified users", async () => {
      const db = getUserDb(OWNER_UID, false);

      await assertFails(createWorkspace(db));
    });

    it("denies creating a workspace without owner membership", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(setDoc(workspaceRef(db), workspaceData()));
    });

    it("denies creating an owner membership without a workspace", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(setDoc(memberRef(db, OWNER_UID), memberData(OWNER_UID, "owner")));
    });

    it("denies creating a workspace for another owner", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        createWorkspace(db, OWNER_UID, {
          ownerId: OUTSIDER_UID,
        }),
      );
    });

    it("denies adding unexpected members during creation", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        createWorkspace(db, OWNER_UID, {
          memberIds: [OWNER_UID, OUTSIDER_UID],
        }),
      );
    });

    it("denies invalid workspace names", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        createWorkspace(db, OWNER_UID, {
          name: "A",
        }),
      );
    });

    it("denies descriptions exceeding the maximum length", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        createWorkspace(db, OWNER_UID, {
          description: "a".repeat(501),
        }),
      );
    });

    it("denies unexpected workspace fields", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        createWorkspace(db, OWNER_UID, {
          unexpected: true,
        }),
      );
    });
  });

  describe("Read workspaces", () => {
    beforeEach(async () => {
      await seedWorkspace();
    });

    it.each([OWNER_UID, ADMIN_UID, MEMBER_UID])("allows workspace access for %s", async (uid) => {
      const db = getUserDb(uid);

      await assertSucceeds(getDoc(workspaceRef(db)));
    });

    it("denies access to outsiders", async () => {
      const db = getUserDb(OUTSIDER_UID);

      await assertFails(getDoc(workspaceRef(db)));
    });

    it("denies access to guests", async () => {
      await assertFails(getDoc(workspaceRef(getGuestDb())));
    });

    it("denies access to unverified members", async () => {
      const db = getUserDb(MEMBER_UID, false);

      await assertFails(getDoc(workspaceRef(db)));
    });

    it("allows querying workspaces by current membership", async () => {
      const db = getUserDb(MEMBER_UID);

      const workspaceQuery = query(
        collection(db, "workspaces"),
        where("memberIds", "array-contains", MEMBER_UID),
      );

      const snapshot = await assertSucceeds(getDocs(workspaceQuery));

      expect(snapshot.size).toBe(1);
    });

    it("denies unrestricted workspace queries", async () => {
      const db = getUserDb(MEMBER_UID);

      await assertFails(getDocs(collection(db, "workspaces")));
    });

    it("denies queries using another user's membership", async () => {
      const db = getUserDb(OUTSIDER_UID);

      const workspaceQuery = query(
        collection(db, "workspaces"),
        where("memberIds", "array-contains", OWNER_UID),
      );

      await assertFails(getDocs(workspaceQuery));
    });
  });

  describe("Update workspace", () => {
    beforeEach(async () => {
      await seedWorkspace();
    });

    it.each([OWNER_UID, ADMIN_UID])("allows updating workspace details for %s", async (uid) => {
      const db = getUserDb(uid);

      await assertSucceeds(
        updateDoc(workspaceRef(db), {
          name: "Updated Workspace",
          description: "Updated description",
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it.each([MEMBER_UID, OUTSIDER_UID])("denies workspace updates for %s", async (uid) => {
      const db = getUserDb(uid);

      await assertFails(
        updateDoc(workspaceRef(db), {
          name: "Unauthorized update",
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies changing workspace ownership", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        updateDoc(workspaceRef(db), {
          ownerId: MEMBER_UID,
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies direct membership changes", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        updateDoc(workspaceRef(db), {
          memberIds: [OWNER_UID, OUTSIDER_UID],
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies changing the creation timestamp", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        updateDoc(workspaceRef(db), {
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies updates with invalid field values", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        updateDoc(workspaceRef(db), {
          name: "",
          updatedAt: serverTimestamp(),
        }),
      );
    });
  });

  describe("Workspace members", () => {
    beforeEach(async () => {
      await seedWorkspace();
    });

    it("allows members to read workspace memberships", async () => {
      const db = getUserDb(MEMBER_UID);

      const snapshot = await assertSucceeds(
        getDocs(collection(db, "workspaces", WORKSPACE_ID, "members")),
      );

      expect(snapshot.size).toBe(3);
    });

    it("denies outsiders access to memberships", async () => {
      const db = getUserDb(OUTSIDER_UID);

      await assertFails(getDoc(memberRef(db, OWNER_UID)));
    });

    it("denies privilege escalation", async () => {
      const db = getUserDb(MEMBER_UID);

      await assertFails(
        updateDoc(memberRef(db, MEMBER_UID), {
          role: "owner",
        }),
      );
    });

    it("denies unauthorized membership creation", async () => {
      const db = getUserDb(OUTSIDER_UID);

      await assertFails(setDoc(memberRef(db, OUTSIDER_UID), memberData(OUTSIDER_UID, "owner")));
    });

    it("denies direct membership deletion", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(deleteDoc(memberRef(db, MEMBER_UID)));
    });
  });

  describe("Delete workspace", () => {
    beforeEach(async () => {
      await seedWorkspace();
    });

    it("denies direct workspace deletion", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(deleteDoc(workspaceRef(db)));
    });
  });
});
