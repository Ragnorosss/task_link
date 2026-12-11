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
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  arrayRemove,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";

import { readFileSync } from "node:fs";

const PROJECT_ID = "demo-tasklink";
const WORKSPACE_ID = "workspace-123";
const INVITATION_ID = "invitation-123";

const OWNER_UID = "owner-123";
const ADMIN_UID = "admin-123";
const MEMBER_UID = "member-123";
const RECIPIENT_UID = "recipient-123";
const OUTSIDER_UID = "outsider-123";

const RECIPIENT_EMAIL = `${RECIPIENT_UID}@example.com`;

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

function workspaceRef(db: TestFirestore) {
  return doc(db, "workspaces", WORKSPACE_ID);
}

function memberRef(db: TestFirestore, uid: string) {
  return doc(db, "workspaces", WORKSPACE_ID, "members", uid);
}
function removalRef(db: TestFirestore, uid: string) {
  return doc(db, "workspaces", WORKSPACE_ID, "membershipRemovals", uid);
}

function removeMembership(db: TestFirestore, uid: string, actorUid = OWNER_UID) {
  const batch = writeBatch(db);

  batch.delete(memberRef(db, uid));

  batch.update(workspaceRef(db), {
    memberIds: arrayRemove(uid),
    updatedAt: serverTimestamp(),
  });

  batch.set(removalRef(db, uid), {
    userId: uid,
    removedBy: actorUid,
    removedAt: serverTimestamp(),
  });

  return batch.commit();
}
function invitationRef(db: TestFirestore) {
  return doc(db, "workspaceInvitations", INVITATION_ID);
}

function invitationData(overrides: Record<string, unknown> = {}) {
  return {
    workspaceId: WORKSPACE_ID,
    workspaceName: "Development Team",
    email: RECIPIENT_EMAIL,
    role: "member",
    invitedBy: OWNER_UID,
    status: "pending",
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + 6 * 24 * 60 * 60 * 1000),
    acceptedAt: null,
    acceptedBy: null,
    ...overrides,
  };
}

async function seedWorkspace() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const batch = writeBatch(db);

    batch.set(workspaceRef(db), {
      name: "Development Team",
      description: "TaskLink workspace",
      ownerId: OWNER_UID,
      memberIds: [OWNER_UID, ADMIN_UID, MEMBER_UID],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const uid of [OWNER_UID, ADMIN_UID, MEMBER_UID, RECIPIENT_UID, OUTSIDER_UID]) {
      batch.set(doc(db, "users", uid), createUserProfileFixture(uid));
    }
    const members = [
      [OWNER_UID, "owner"],
      [ADMIN_UID, "admin"],
      [MEMBER_UID, "member"],
    ] as const;

    for (const [uid, role] of members) {
      batch.set(memberRef(db, uid), {
        userId: uid,
        role,
        joinedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  });
}

async function seedInvitation(overrides: Record<string, unknown> = {}) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(invitationRef(context.firestore()), invitationData(overrides));
  });
}

interface AcceptOptions {
  role?: "owner" | "admin" | "member";
  includeInvitation?: boolean;
  includeMember?: boolean;
  includeWorkspace?: boolean;
  extraMemberId?: string;
}

function acceptInvitation(db: TestFirestore, uid = RECIPIENT_UID, options: AcceptOptions = {}) {
  const {
    role = "member",
    includeInvitation = true,
    includeMember = true,
    includeWorkspace = true,
    extraMemberId,
  } = options;

  const batch = writeBatch(db);

  if (includeInvitation) {
    batch.update(invitationRef(db), {
      status: "accepted",
      acceptedBy: uid,
      acceptedAt: serverTimestamp(),
    });
  }

  if (includeMember) {
    batch.set(memberRef(db, uid), {
      userId: uid,
      role,
      joinedAt: serverTimestamp(),
      invitationId: INVITATION_ID,
      ...createProfileSnapshotFixture(uid),
    });
  }

  if (includeWorkspace) {
    batch.update(workspaceRef(db), {
      memberIds: extraMemberId ? arrayUnion(uid, extraMemberId) : arrayUnion(uid),

      updatedAt: serverTimestamp(),
    });
  }

  return batch.commit();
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
  await seedWorkspace();
});

afterAll(async () => {
  await testEnv?.cleanup();
});
it("stores the correct workspace name", async () => {
  const db = getUserDb(OWNER_UID);

  await assertSucceeds(setDoc(invitationRef(db), invitationData()));

  const snapshot = await getDoc(invitationRef(db));

  expect(snapshot.data()?.workspaceName).toBe("Development Team");
});

it("denies spoofing the workspace name", async () => {
  const db = getUserDb(OWNER_UID);

  await assertFails(
    setDoc(
      invitationRef(db),
      invitationData({
        workspaceName: "Another Workspace",
      }),
    ),
  );
});

it.each(["", "A", "a".repeat(61), null, 123])("denies invalid workspace name: %s", async (name) => {
  const db = getUserDb(OWNER_UID);

  await assertFails(
    setDoc(
      invitationRef(db),
      invitationData({
        workspaceName: name,
      }),
    ),
  );
});

it("denies creating invitations without workspaceName", async () => {
  const db = getUserDb(OWNER_UID);

  const { workspaceName, ...legacyInvitation } = invitationData();

  expect(workspaceName).toBe("Development Team");

  await assertFails(setDoc(invitationRef(db), legacyInvitation));
});

describe("Workspace invitation security rules", () => {
  describe("Create invitation", () => {
    it.each(["member", "admin"] as const)("allows owners to invite %s", async (role) => {
      const db = getUserDb(OWNER_UID);

      await assertSucceeds(setDoc(invitationRef(db), invitationData({ role })));
    });

    it("allows admins to invite members", async () => {
      const db = getUserDb(ADMIN_UID);

      await assertSucceeds(
        setDoc(
          invitationRef(db),
          invitationData({
            invitedBy: ADMIN_UID,
          }),
        ),
      );
    });

    it("denies admins inviting admins", async () => {
      const db = getUserDb(ADMIN_UID);

      await assertFails(
        setDoc(
          invitationRef(db),
          invitationData({
            invitedBy: ADMIN_UID,
            role: "admin",
          }),
        ),
      );
    });

    it.each([MEMBER_UID, OUTSIDER_UID])("denies invitation creation for %s", async (uid) => {
      const db = getUserDb(uid);

      await assertFails(setDoc(invitationRef(db), invitationData({ invitedBy: uid })));
    });

    it("denies unauthenticated invitation creation", async () => {
      const db = testEnv.unauthenticatedContext().firestore();

      await assertFails(setDoc(invitationRef(db), invitationData()));
    });

    it("denies unverified invitation creation", async () => {
      const db = getUserDb(OWNER_UID, false);

      await assertFails(setDoc(invitationRef(db), invitationData()));
    });

    it("denies invitations with owner role", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(setDoc(invitationRef(db), invitationData({ role: "owner" })));
    });

    it("denies spoofing the inviter UID", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        setDoc(
          invitationRef(db),
          invitationData({
            invitedBy: OUTSIDER_UID,
          }),
        ),
      );
    });

    it("denies self invitations", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        setDoc(
          invitationRef(db),
          invitationData({
            email: `${OWNER_UID}@example.com`,
          }),
        ),
      );
    });

    it("denies expiration beyond seven days", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        setDoc(
          invitationRef(db),
          invitationData({
            expiresAt: Timestamp.fromMillis(Date.now() + 8 * 86400000),
          }),
        ),
      );
    });

    it("denies already expired invitations", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        setDoc(
          invitationRef(db),
          invitationData({
            expiresAt: Timestamp.fromMillis(Date.now() - 60000),
          }),
        ),
      );
    });

    it("denies creating accepted invitations", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        setDoc(
          invitationRef(db),
          invitationData({
            status: "accepted",
          }),
        ),
      );
    });
  });

  describe("Read invitations", () => {
    beforeEach(async () => {
      await seedInvitation();
    });

    it.each([OWNER_UID, ADMIN_UID, RECIPIENT_UID])(
      "allows reading invitations for %s",
      async (uid) => {
        await assertSucceeds(getDoc(invitationRef(getUserDb(uid))));
      },
    );

    it.each([MEMBER_UID, OUTSIDER_UID])("denies reading invitations for %s", async (uid) => {
      await assertFails(getDoc(invitationRef(getUserDb(uid))));
    });

    it("allows recipients to query their invitations", async () => {
      const db = getUserDb(RECIPIENT_UID);

      const invitationQuery = query(
        collection(db, "workspaceInvitations"),
        where("email", "==", RECIPIENT_EMAIL),
      );

      const snapshot = await assertSucceeds(getDocs(invitationQuery));

      expect(snapshot.size).toBe(1);
    });

    it("allows owners to query workspace invitations", async () => {
      const db = getUserDb(OWNER_UID);

      const invitationQuery = query(
        collection(db, "workspaceInvitations"),
        where("workspaceId", "==", WORKSPACE_ID),
      );

      const snapshot = await assertSucceeds(getDocs(invitationQuery));

      expect(snapshot.size).toBe(1);
    });

    it("denies unrestricted invitation queries", async () => {
      const db = getUserDb(RECIPIENT_UID);

      await assertFails(getDocs(collection(db, "workspaceInvitations")));
    });
  });

  describe("Accept invitation", () => {
    beforeEach(async () => {
      await seedInvitation();
    });
    it("denies old invitations after member removal", async () => {
      await seedInvitation({
        email: `${MEMBER_UID}@example.com`,
        createdAt: Timestamp.fromMillis(Date.now() - 60000),
      });

      await assertSucceeds(removeMembership(getUserDb(OWNER_UID), MEMBER_UID));

      await assertFails(acceptInvitation(getUserDb(MEMBER_UID), MEMBER_UID));
    });

    it("denies old invitations after voluntary leave", async () => {
      await seedInvitation({
        email: `${MEMBER_UID}@example.com`,
        createdAt: Timestamp.fromMillis(Date.now() - 60000),
      });

      await assertSucceeds(removeMembership(getUserDb(MEMBER_UID), MEMBER_UID, MEMBER_UID));

      await assertFails(acceptInvitation(getUserDb(MEMBER_UID), MEMBER_UID));
    });

    it("allows new invitations after member removal", async () => {
      await assertSucceeds(removeMembership(getUserDb(OWNER_UID), MEMBER_UID));

      await seedInvitation({
        email: `${MEMBER_UID}@example.com`,
      });

      const db = getUserDb(MEMBER_UID);

      await assertSucceeds(acceptInvitation(db, MEMBER_UID));

      const snapshot = await getDoc(memberRef(db, MEMBER_UID));

      expect(snapshot.exists()).toBe(true);
      expect(snapshot.data()?.role).toBe("member");
    });

    it("allows new invitations after voluntary leave", async () => {
      await assertSucceeds(removeMembership(getUserDb(MEMBER_UID), MEMBER_UID, MEMBER_UID));

      await seedInvitation({
        email: `${MEMBER_UID}@example.com`,
      });

      await assertSucceeds(acceptInvitation(getUserDb(MEMBER_UID), MEMBER_UID));
    });

    it("preserves removal records after rejoining", async () => {
      await assertSucceeds(removeMembership(getUserDb(OWNER_UID), MEMBER_UID));

      await seedInvitation({
        email: `${MEMBER_UID}@example.com`,
      });

      await assertSucceeds(acceptInvitation(getUserDb(MEMBER_UID), MEMBER_UID));

      await testEnv.withSecurityRulesDisabled(async (context) => {
        const snapshot = await getDoc(removalRef(context.firestore(), MEMBER_UID));

        expect(snapshot.exists()).toBe(true);
        expect(snapshot.data()?.removedBy).toBe(OWNER_UID);
      });
    });

    it("supports removing a previously removed member again", async () => {
      const ownerDb = getUserDb(OWNER_UID);
      const memberDb = getUserDb(MEMBER_UID);

      await assertSucceeds(removeMembership(ownerDb, MEMBER_UID));

      await seedInvitation({
        email: `${MEMBER_UID}@example.com`,
      });

      await assertSucceeds(acceptInvitation(memberDb, MEMBER_UID));

      await assertSucceeds(removeMembership(memberDb, MEMBER_UID, MEMBER_UID));

      await testEnv.withSecurityRulesDisabled(async (context) => {
        const snapshot = await getDoc(removalRef(context.firestore(), MEMBER_UID));

        expect(snapshot.exists()).toBe(true);
        expect(snapshot.data()?.removedBy).toBe(MEMBER_UID);
      });
    });
    it("allows accepting legacy invitations without workspaceName", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        const { workspaceName, ...legacyInvitation } = invitationData();

        expect(workspaceName).toBe("Development Team");

        await setDoc(invitationRef(context.firestore()), legacyInvitation);
      });

      const db = getUserDb(RECIPIENT_UID);

      await assertSucceeds(acceptInvitation(db));

      const snapshot = await getDoc(invitationRef(db));

      expect(snapshot.data()?.status).toBe("accepted");
    });

    it("allows accepting invitations from active admins", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        await setDoc(
          invitationRef(context.firestore()),
          invitationData({
            invitedBy: ADMIN_UID,
            role: "member",
          }),
        );
      });

      const db = getUserDb(RECIPIENT_UID);

      await assertSucceeds(acceptInvitation(db));

      const snapshot = await getDoc(invitationRef(db));

      expect(snapshot.data()?.status).toBe("accepted");
    });
    it("denies accepting invitations from demoted admins", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        await setDoc(
          invitationRef(context.firestore()),
          invitationData({
            invitedBy: ADMIN_UID,
            role: "member",
          }),
        );
      });

      const ownerDb = getUserDb(OWNER_UID);

      await assertSucceeds(
        updateDoc(memberRef(ownerDb, ADMIN_UID), {
          role: "member",
        }),
      );

      await assertFails(acceptInvitation(getUserDb(RECIPIENT_UID)));
    });
    it("denies accepting invitations from removed admins", async () => {
      await seedInvitation({
        invitedBy: ADMIN_UID,
        role: "member",
      });

      await assertSucceeds(removeMembership(getUserDb(OWNER_UID), ADMIN_UID));

      await assertFails(acceptInvitation(getUserDb(RECIPIENT_UID)));
    });

    it("allows atomic invitation acceptance", async () => {
      const db = getUserDb(RECIPIENT_UID);

      await assertSucceeds(acceptInvitation(db));

      const workspace = await getDoc(workspaceRef(db));

      const member = await getDoc(memberRef(db, RECIPIENT_UID));

      const invitation = await getDoc(invitationRef(db));

      expect(workspace.data()?.memberIds).toContain(RECIPIENT_UID);

      expect(member.data()?.role).toBe("member");
      expect(member.data()).toMatchObject(createProfileSnapshotFixture(RECIPIENT_UID));

      expect(member.data()).not.toHaveProperty("email");
      expect(invitation.data()?.status).toBe("accepted");

      expect(invitation.data()?.acceptedBy).toBe(RECIPIENT_UID);
    });

    it("denies accepting admin invitations issued by admins", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        await setDoc(
          invitationRef(context.firestore()),
          invitationData({
            invitedBy: ADMIN_UID,
            role: "admin",
          }),
        );
      });

      await assertFails(
        acceptInvitation(getUserDb(RECIPIENT_UID), RECIPIENT_UID, {
          role: "admin",
        }),
      );
    });

    it("allows accepting an admin invitation", async () => {
      await seedInvitation({ role: "admin" });

      const db = getUserDb(RECIPIENT_UID);

      await assertSucceeds(
        acceptInvitation(db, RECIPIENT_UID, {
          role: "admin",
        }),
      );

      const member = await getDoc(memberRef(db, RECIPIENT_UID));

      expect(member.data()?.role).toBe("admin");
    });

    it("denies acceptance by another email", async () => {
      const db = getUserDb(OUTSIDER_UID);

      await assertFails(acceptInvitation(db, OUTSIDER_UID));
    });

    it("denies acceptance by unverified users", async () => {
      const db = getUserDb(RECIPIENT_UID, false);

      await assertFails(acceptInvitation(db));
    });

    it("denies expired invitations", async () => {
      await seedInvitation({
        expiresAt: Timestamp.fromMillis(Date.now() - 60000),
      });

      await assertFails(acceptInvitation(getUserDb(RECIPIENT_UID)));
    });

    it("denies revoked invitations", async () => {
      await seedInvitation({
        status: "revoked",
      });

      await assertFails(acceptInvitation(getUserDb(RECIPIENT_UID)));
    });

    it("denies repeated acceptance", async () => {
      const db = getUserDb(RECIPIENT_UID);

      await assertSucceeds(acceptInvitation(db));

      await assertFails(acceptInvitation(db));
    });

    it("denies privilege escalation to admin", async () => {
      const db = getUserDb(RECIPIENT_UID);

      await assertFails(
        acceptInvitation(db, RECIPIENT_UID, {
          role: "admin",
        }),
      );
    });

    it("denies privilege escalation to owner", async () => {
      const db = getUserDb(RECIPIENT_UID);

      await assertFails(
        acceptInvitation(db, RECIPIENT_UID, {
          role: "owner",
        }),
      );
    });

    it("denies acceptance without invitation update", async () => {
      await assertFails(
        acceptInvitation(getUserDb(RECIPIENT_UID), RECIPIENT_UID, { includeInvitation: false }),
      );
    });

    it("denies acceptance without membership creation", async () => {
      await assertFails(
        acceptInvitation(getUserDb(RECIPIENT_UID), RECIPIENT_UID, { includeMember: false }),
      );
    });

    it("denies acceptance without workspace update", async () => {
      await assertFails(
        acceptInvitation(getUserDb(RECIPIENT_UID), RECIPIENT_UID, { includeWorkspace: false }),
      );
    });

    it("denies adding additional users during acceptance", async () => {
      await assertFails(
        acceptInvitation(getUserDb(RECIPIENT_UID), RECIPIENT_UID, { extraMemberId: OUTSIDER_UID }),
      );
    });

    it("denies overwriting an existing membership", async () => {
      await seedInvitation({
        email: `${MEMBER_UID}@example.com`,
        role: "admin",
      });

      await assertFails(acceptInvitation(getUserDb(MEMBER_UID), MEMBER_UID, { role: "admin" }));
    });

    it("preserves all documents when a batch fails", async () => {
      await assertFails(
        acceptInvitation(getUserDb(RECIPIENT_UID), RECIPIENT_UID, { role: "owner" }),
      );

      await testEnv.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore();

        const workspace = await getDoc(workspaceRef(db));

        const invitation = await getDoc(invitationRef(db));

        const member = await getDoc(memberRef(db, RECIPIENT_UID));

        expect(workspace.data()?.memberIds).not.toContain(RECIPIENT_UID);

        expect(invitation.data()?.status).toBe("pending");

        expect(member.exists()).toBe(false);
      });
    });
  });

  describe("Revoke invitation", () => {
    beforeEach(async () => {
      await seedInvitation();
    });
    it("denies changing the invitation workspace name", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        updateDoc(invitationRef(db), {
          workspaceName: "Modified Workspace",
        }),
      );
    });

    it("denies changing workspace name during revocation", async () => {
      const db = getUserDb(OWNER_UID);

      await assertFails(
        updateDoc(invitationRef(db), {
          status: "revoked",
          workspaceName: "Modified Workspace",
        }),
      );
    });
    it.each([OWNER_UID, ADMIN_UID])("allows revocation by %s", async (uid) => {
      await assertSucceeds(
        updateDoc(invitationRef(getUserDb(uid)), {
          status: "revoked",
        }),
      );
    });

    it.each([MEMBER_UID, RECIPIENT_UID, OUTSIDER_UID])("denies revocation by %s", async (uid) => {
      await assertFails(
        updateDoc(invitationRef(getUserDb(uid)), {
          status: "revoked",
        }),
      );
    });

    it("denies admins revoking admin invitations", async () => {
      await seedInvitation({
        invitedBy: OWNER_UID,
        role: "admin",
      });

      const db = getUserDb(ADMIN_UID);

      const snapshot = await getDoc(invitationRef(db));

      expect(snapshot.data()?.role).toBe("admin");
      expect(snapshot.data()?.status).toBe("pending");
      expect(snapshot.data()?.invitedBy).toBe(OWNER_UID);

      await assertFails(
        updateDoc(invitationRef(db), {
          status: "revoked",
        }),
      );
    });

    it("denies changing invitation email", async () => {
      await assertFails(
        updateDoc(invitationRef(getUserDb(OWNER_UID)), { email: "other@example.com" }),
      );
    });

    it("denies changing invitation role", async () => {
      await assertFails(updateDoc(invitationRef(getUserDb(OWNER_UID)), { role: "admin" }));
    });

    it("denies deleting invitation documents", async () => {
      await assertFails(deleteDoc(invitationRef(getUserDb(OWNER_UID))));
    });
  });
});
