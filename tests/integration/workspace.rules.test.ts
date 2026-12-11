import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
  type RulesTestContext,
} from "@firebase/rules-unit-testing";
import {
  createProfileSnapshotFixture,
  createUserProfileFixture,
} from "../fixtures/user-profile.fixture";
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
  arrayRemove,
  Timestamp,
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
function removalRef(db: TestFirestore, uid: string) {
  return doc(db, "workspaces", WORKSPACE_ID, "membershipRemovals", uid);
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
    ...createProfileSnapshotFixture(uid),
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
function removeMembership(
  db: TestFirestore,
  uid: string,
  actorUid = OWNER_UID,
  overrides: Record<string, unknown> = {},
) {
  const batch = writeBatch(db);

  batch.delete(memberRef(db, uid));

  batch.update(workspaceRef(db), {
    memberIds: arrayRemove(uid),
    updatedAt: serverTimestamp(),
  });

  batch.set(removalRef(db, uid), {
    userId: uid,
    removedAt: serverTimestamp(),
    removedBy: actorUid,
    ...overrides,
  });

  return batch.commit();
}
describe("Workspace member profiles", () => {
  beforeEach(async () => {
    await seedWorkspace();
  });

  it("allows members to read teammate profile snapshots", async () => {
    const db = getUserDb(MEMBER_UID);

    const snapshot = await assertSucceeds(getDoc(memberRef(db, OWNER_UID)));

    expect(snapshot.data()).toMatchObject(createProfileSnapshotFixture(OWNER_UID));

    expect(snapshot.data()).not.toHaveProperty("email");
  });

  it("preserves private user profile access", async () => {
    const db = getUserDb(MEMBER_UID);

    await assertFails(getDoc(doc(db, "users", OWNER_UID)));
  });

  it("allows synchronizing an updated own profile", async () => {
    const db = getUserDb(MEMBER_UID);

    const profile = {
      displayName: "Updated Member",
      photoURL: "https://example.com/avatar.png",
    };

    await assertSucceeds(
      updateDoc(doc(db, "users", MEMBER_UID), {
        ...profile,
        updatedAt: serverTimestamp(),
      }),
    );

    await assertSucceeds(updateDoc(memberRef(db, MEMBER_UID), profile));

    const snapshot = await getDoc(memberRef(db, MEMBER_UID));

    expect(snapshot.data()).toMatchObject(profile);
  });

  it("allows synchronizing legacy memberships", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(memberRef(context.firestore(), MEMBER_UID), {
        userId: MEMBER_UID,
        role: "member",
        joinedAt: serverTimestamp(),
      });
    });

    const db = getUserDb(MEMBER_UID);

    await assertSucceeds(
      updateDoc(memberRef(db, MEMBER_UID), createProfileSnapshotFixture(MEMBER_UID)),
    );
  });

  it("denies spoofing the display name", async () => {
    const db = getUserDb(MEMBER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        displayName: "Forged Name",
      }),
    );
  });

  it("denies spoofing the profile photo", async () => {
    const db = getUserDb(MEMBER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        photoURL: "https://example.com/forged.png",
      }),
    );
  });

  it("denies updating another member profile", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        displayName: "Unauthorized Name",
      }),
    );
  });

  it("denies combining profile synchronization with role escalation", async () => {
    const db = getUserDb(MEMBER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        ...createProfileSnapshotFixture(MEMBER_UID),
        role: "admin",
      }),
    );
  });

  it("denies adding private fields to membership", async () => {
    const db = getUserDb(MEMBER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        email: `${MEMBER_UID}@example.com`,
      }),
    );
  });

  it("denies profile synchronization after removal", async () => {
    await assertSucceeds(removeMembership(getUserDb(OWNER_UID), MEMBER_UID));

    await assertFails(
      updateDoc(
        memberRef(getUserDb(MEMBER_UID), MEMBER_UID),
        createProfileSnapshotFixture(MEMBER_UID),
      ),
    );
  });
});
describe("Workspace role management", () => {
  beforeEach(async () => {
    await seedWorkspace();
  });

  it("allows owners to promote members to admin", async () => {
    const db = getUserDb(OWNER_UID);

    await assertSucceeds(
      updateDoc(memberRef(db, MEMBER_UID), {
        role: "admin",
      }),
    );

    const snapshot = await getDoc(memberRef(db, MEMBER_UID));

    expect(snapshot.data()?.role).toBe("admin");
  });

  it("allows owners to demote admins to member", async () => {
    const db = getUserDb(OWNER_UID);

    await assertSucceeds(
      updateDoc(memberRef(db, ADMIN_UID), {
        role: "member",
      }),
    );
  });

  it.each([ADMIN_UID, MEMBER_UID, OUTSIDER_UID])("denies role management for %s", async (uid) => {
    const db = getUserDb(uid);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        role: "admin",
      }),
    );
  });

  it("denies changing the owner role", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      updateDoc(memberRef(db, OWNER_UID), {
        role: "admin",
      }),
    );
  });

  it("denies assigning the owner role", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        role: "owner",
      }),
    );
  });

  it("denies unknown roles", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        role: "superadmin",
      }),
    );
  });

  it("denies modifying membership identity", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        role: "admin",
        userId: OUTSIDER_UID,
      }),
    );
  });

  it("denies modifying joinedAt during role updates", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      updateDoc(memberRef(db, MEMBER_UID), {
        role: "admin",
        joinedAt: serverTimestamp(),
      }),
    );
  });
});
describe("Workspace member removal", () => {
  beforeEach(async () => {
    await seedWorkspace();
  });

  it.each([ADMIN_UID, MEMBER_UID])("allows owners to remove %s", async (targetUid) => {
    const db = getUserDb(OWNER_UID);

    await assertSucceeds(removeMembership(db, targetUid));

    const workspace = await getDoc(workspaceRef(db));

    const member = await getDoc(memberRef(db, targetUid));

    expect(workspace.data()?.memberIds).not.toContain(targetUid);

    expect(member.exists()).toBe(false);
  });

  it("allows admins to remove members", async () => {
    await assertSucceeds(removeMembership(getUserDb(ADMIN_UID), MEMBER_UID, ADMIN_UID));
  });

  it.each([
    [ADMIN_UID, OWNER_UID],
    [MEMBER_UID, ADMIN_UID],
    [MEMBER_UID, OWNER_UID],
    [OUTSIDER_UID, MEMBER_UID],
    [OWNER_UID, OWNER_UID],
  ])("denies %s removing %s", async (actorUid, targetUid) => {
    await assertFails(removeMembership(getUserDb(actorUid), targetUid, actorUid));
  });

  it.each([ADMIN_UID, MEMBER_UID])("allows %s to leave the workspace", async (uid) => {
    await assertSucceeds(removeMembership(getUserDb(uid), uid, uid));

    const ownerDb = getUserDb(OWNER_UID);

    const workspace = await getDoc(workspaceRef(ownerDb));

    expect(workspace.data()?.memberIds).not.toContain(uid);
  });

  it("denies removing only the membership document", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(deleteDoc(memberRef(db, MEMBER_UID)));
  });

  it("denies removing only the memberIds entry", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      updateDoc(workspaceRef(db), {
        memberIds: arrayRemove(MEMBER_UID),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it("denies removing multiple users in one operation", async () => {
    const db = getUserDb(OWNER_UID);

    const batch = writeBatch(db);

    batch.delete(memberRef(db, MEMBER_UID));
    batch.delete(memberRef(db, ADMIN_UID));

    batch.update(workspaceRef(db), {
      memberIds: arrayRemove(MEMBER_UID, ADMIN_UID),
      updatedAt: serverTimestamp(),
    });

    await assertFails(batch.commit());
  });

  it("denies removal by unverified users", async () => {
    const db = getUserDb(OWNER_UID, false);

    await assertFails(removeMembership(db, MEMBER_UID));
  });

  it("revokes workspace access after removal", async () => {
    const ownerDb = getUserDb(OWNER_UID);
    const memberDb = getUserDb(MEMBER_UID);

    await assertSucceeds(removeMembership(ownerDb, MEMBER_UID));

    await assertFails(getDoc(workspaceRef(memberDb)));

    await assertFails(getDocs(collection(memberDb, "workspaces", WORKSPACE_ID, "members")));
  });

  it("preserves membership when removal fails", async () => {
    await assertFails(removeMembership(getUserDb(MEMBER_UID), ADMIN_UID, MEMBER_UID));

    const ownerDb = getUserDb(OWNER_UID);

    const member = await getDoc(memberRef(ownerDb, ADMIN_UID));

    const workspace = await getDoc(workspaceRef(ownerDb));

    expect(member.exists()).toBe(true);
    expect(workspace.data()?.memberIds).toContain(ADMIN_UID);

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const snapshot = await getDoc(removalRef(context.firestore(), ADMIN_UID));

      expect(snapshot.exists()).toBe(false);
    });
  });
});
describe("Membership removal records", () => {
  beforeEach(async () => {
    await seedWorkspace();
  });

  it("stores a removal record during member removal", async () => {
    await assertSucceeds(removeMembership(getUserDb(OWNER_UID), MEMBER_UID));

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const snapshot = await getDoc(removalRef(context.firestore(), MEMBER_UID));

      expect(snapshot.exists()).toBe(true);

      expect(snapshot.data()).toMatchObject({
        userId: MEMBER_UID,
        removedBy: OWNER_UID,
      });

      expect(snapshot.data()?.removedAt).toBeInstanceOf(Timestamp);
    });
  });

  it("stores a removal record when a member leaves", async () => {
    await assertSucceeds(removeMembership(getUserDb(MEMBER_UID), MEMBER_UID, MEMBER_UID));

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const snapshot = await getDoc(removalRef(context.firestore(), MEMBER_UID));

      expect(snapshot.data()).toMatchObject({
        userId: MEMBER_UID,
        removedBy: MEMBER_UID,
      });
    });
  });

  it("denies removal without a removal record", async () => {
    const db = getUserDb(OWNER_UID);
    const batch = writeBatch(db);

    batch.delete(memberRef(db, MEMBER_UID));

    batch.update(workspaceRef(db), {
      memberIds: arrayRemove(MEMBER_UID),
      updatedAt: serverTimestamp(),
    });

    await assertFails(batch.commit());
  });

  it("denies creating standalone removal records", async () => {
    const db = getUserDb(OWNER_UID);

    await assertFails(
      setDoc(removalRef(db, MEMBER_UID), {
        userId: MEMBER_UID,
        removedBy: OWNER_UID,
        removedAt: serverTimestamp(),
      }),
    );
  });

  it("denies spoofing the removal actor", async () => {
    await assertFails(
      removeMembership(getUserDb(OWNER_UID), MEMBER_UID, OWNER_UID, {
        removedBy: ADMIN_UID,
      }),
    );
  });

  it("denies spoofing the removed user", async () => {
    await assertFails(
      removeMembership(getUserDb(OWNER_UID), MEMBER_UID, OWNER_UID, {
        userId: OUTSIDER_UID,
      }),
    );
  });

  it("denies backdating removal records", async () => {
    await assertFails(
      removeMembership(getUserDb(OWNER_UID), MEMBER_UID, OWNER_UID, {
        removedAt: Timestamp.fromMillis(Date.now() - 86400000),
      }),
    );
  });

  it("denies unexpected removal record fields", async () => {
    await assertFails(
      removeMembership(getUserDb(OWNER_UID), MEMBER_UID, OWNER_UID, {
        unexpected: true,
      }),
    );
  });

  it("denies reading removal records", async () => {
    const db = getUserDb(OWNER_UID);

    await assertSucceeds(removeMembership(db, MEMBER_UID));

    await assertFails(getDoc(removalRef(db, MEMBER_UID)));
  });

  it("denies modifying existing removal records", async () => {
    const db = getUserDb(OWNER_UID);

    await assertSucceeds(removeMembership(db, MEMBER_UID));

    await assertFails(
      updateDoc(removalRef(db, MEMBER_UID), {
        removedAt: serverTimestamp(),
      }),
    );
  });

  it("denies deleting removal records", async () => {
    const db = getUserDb(OWNER_UID);

    await assertSucceeds(removeMembership(db, MEMBER_UID));

    await assertFails(deleteDoc(removalRef(db, MEMBER_UID)));
  });
});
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

  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const batch = writeBatch(db);

    for (const uid of [OWNER_UID, ADMIN_UID, MEMBER_UID, OUTSIDER_UID]) {
      batch.set(doc(db, "users", uid), createUserProfileFixture(uid));
    }

    await batch.commit();
  });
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
