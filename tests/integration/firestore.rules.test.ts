import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

import { readFileSync } from "node:fs";

const PROJECT_ID = "demo-tasklink";

const OWNER_UID = "owner-123";
const OTHER_UID = "other-456";

const OWNER_EMAIL = "owner@example.com";
const OTHER_EMAIL = "other@example.com";

let testEnv: RulesTestEnvironment;

function createProfileData(uid = OWNER_UID, email = OWNER_EMAIL) {
  return {
    uid,
    email,
    displayName: "Test User",
    photoURL: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function getOwnerDb() {
  return testEnv
    .authenticatedContext(OWNER_UID, {
      email: OWNER_EMAIL,
      email_verified: true,
    })
    .firestore();
}

function getOtherUserDb() {
  return testEnv
    .authenticatedContext(OTHER_UID, {
      email: OTHER_EMAIL,
      email_verified: true,
    })
    .firestore();
}

function getGuestDb() {
  return testEnv.unauthenticatedContext().firestore();
}

async function seedProfile() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();

    await setDoc(doc(db, "users", OWNER_UID), createProfileData());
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

describe("Firestore user profile security rules", () => {
  describe("Create profile", () => {
    it("allows a user to create their own profile", async () => {
      const db = getOwnerDb();

      await assertSucceeds(setDoc(doc(db, "users", OWNER_UID), createProfileData()));
    });

    it("allows an unverified user to create their own profile", async () => {
      const db = testEnv
        .authenticatedContext(OWNER_UID, {
          email: OWNER_EMAIL,
          email_verified: false,
        })
        .firestore();

      await assertSucceeds(setDoc(doc(db, "users", OWNER_UID), createProfileData()));
    });

    it("denies profile creation for unauthenticated users", async () => {
      const db = getGuestDb();

      await assertFails(setDoc(doc(db, "users", OWNER_UID), createProfileData()));
    });

    it("denies creating a profile for another user", async () => {
      const db = getOwnerDb();

      await assertFails(
        setDoc(doc(db, "users", OTHER_UID), createProfileData(OTHER_UID, OTHER_EMAIL)),
      );
    });

    it("denies a mismatched profile UID", async () => {
      const db = getOwnerDb();

      await assertFails(
        setDoc(doc(db, "users", OWNER_UID), {
          ...createProfileData(),
          uid: OTHER_UID,
        }),
      );
    });

    it("denies a mismatched email address", async () => {
      const db = getOwnerDb();

      await assertFails(
        setDoc(doc(db, "users", OWNER_UID), {
          ...createProfileData(),
          email: OTHER_EMAIL,
        }),
      );
    });

    it("denies unexpected profile fields", async () => {
      const db = getOwnerDb();

      await assertFails(
        setDoc(doc(db, "users", OWNER_UID), {
          ...createProfileData(),
          role: "admin",
        }),
      );
    });

    it("denies invalid display name types", async () => {
      const db = getOwnerDb();

      await assertFails(
        setDoc(doc(db, "users", OWNER_UID), {
          ...createProfileData(),
          displayName: 123,
        }),
      );
    });
  });

  describe("Read profile", () => {
    beforeEach(async () => {
      await seedProfile();
    });

    it("allows users to read their own profile", async () => {
      const db = getOwnerDb();

      const snapshot = await assertSucceeds(getDoc(doc(db, "users", OWNER_UID)));

      expect(snapshot.exists()).toBe(true);
      expect(snapshot.data()?.uid).toBe(OWNER_UID);
    });

    it("denies reading another user's profile", async () => {
      const db = getOtherUserDb();

      await assertFails(getDoc(doc(db, "users", OWNER_UID)));
    });

    it("denies reading profiles without authentication", async () => {
      const db = getGuestDb();

      await assertFails(getDoc(doc(db, "users", OWNER_UID)));
    });

    it("denies listing all user profiles", async () => {
      const db = getOwnerDb();

      await assertFails(getDocs(collection(db, "users")));
    });
  });

  describe("Update profile", () => {
    beforeEach(async () => {
      await seedProfile();
    });

    it("allows updating the display name", async () => {
      const db = getOwnerDb();

      const reference = doc(db, "users", OWNER_UID);

      await assertSucceeds(
        updateDoc(reference, {
          displayName: "Updated Name",
          updatedAt: serverTimestamp(),
        }),
      );

      const snapshot = await getDoc(reference);

      expect(snapshot.data()?.displayName).toBe("Updated Name");
    });

    it("allows updating the profile photo", async () => {
      const db = getOwnerDb();

      await assertSucceeds(
        updateDoc(doc(db, "users", OWNER_UID), {
          photoURL: "https://example.com/avatar.png",
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("allows removing the profile photo", async () => {
      const db = getOwnerDb();

      const reference = doc(db, "users", OWNER_UID);

      await assertSucceeds(
        updateDoc(reference, {
          photoURL: "https://example.com/avatar.png",
          updatedAt: serverTimestamp(),
        }),
      );

      await assertSucceeds(
        updateDoc(reference, {
          photoURL: null,
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies changing the profile UID", async () => {
      const db = getOwnerDb();

      await assertFails(
        updateDoc(doc(db, "users", OWNER_UID), {
          uid: OTHER_UID,
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies changing the email address", async () => {
      const db = getOwnerDb();

      await assertFails(
        updateDoc(doc(db, "users", OWNER_UID), {
          email: OTHER_EMAIL,
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies privilege escalation through profile updates", async () => {
      const db = getOwnerDb();

      await assertFails(
        updateDoc(doc(db, "users", OWNER_UID), {
          role: "admin",
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies updating another user's profile", async () => {
      const db = getOtherUserDb();

      await assertFails(
        updateDoc(doc(db, "users", OWNER_UID), {
          displayName: "Unauthorized change",
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies updating a profile without authentication", async () => {
      const db = getGuestDb();

      await assertFails(
        updateDoc(doc(db, "users", OWNER_UID), {
          displayName: "Unauthorized change",
          updatedAt: serverTimestamp(),
        }),
      );
    });
  });

  describe("Delete profile", () => {
    beforeEach(async () => {
      await seedProfile();
    });

    it("denies deleting your own profile directly", async () => {
      const db = getOwnerDb();

      await assertFails(deleteDoc(doc(db, "users", OWNER_UID)));
    });

    it("denies deleting another user's profile", async () => {
      const db = getOtherUserDb();

      await assertFails(deleteDoc(doc(db, "users", OWNER_UID)));
    });
  });

  describe("Unknown collections", () => {
    it("denies reading unknown collections", async () => {
      const db = getOwnerDb();

      await assertFails(getDoc(doc(db, "unknown", "document-123")));
    });

    it("denies writing to unknown collections", async () => {
      const db = getOwnerDb();

      await assertFails(
        setDoc(doc(db, "unknown", "document-123"), {
          value: "unauthorized",
        }),
      );
    });
  });
});
