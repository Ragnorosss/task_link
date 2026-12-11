import { serverTimestamp } from "firebase/firestore";

export function createProfileSnapshotFixture(uid: string) {
  return {
    displayName: `User ${uid}`,
    photoURL: null,
  };
}

export function createUserProfileFixture(uid: string) {
  return {
    uid,
    email: `${uid}@example.com`,
    ...createProfileSnapshotFixture(uid),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}
