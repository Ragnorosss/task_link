import type { User } from "firebase/auth";

import { doc, getDoc, runTransaction, updateDoc, serverTimestamp } from "firebase/firestore";

import { db } from "@/lib/config/firebas.config";

import type { UserProfile, UpdateUserProfile } from "@/types/user";

const USERS_COLLECTION = "users";

export const userService = {
  async createProfile(user: User): Promise<void> {
    if (!user.email) {
      throw new Error("User email is required");
    }

    const reference = doc(db, USERS_COLLECTION, user.uid);

    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(reference);

      if (snapshot.exists()) {
        return;
      }

      transaction.set(reference, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName ?? user.email?.split("@")[0] ?? "User",
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  },

  async getProfile(uid: string): Promise<UserProfile | null> {
    const reference = doc(db, USERS_COLLECTION, uid);
    const snapshot = await getDoc(reference);

    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.data() as UserProfile;
  },

  async updateProfile(uid: string, data: Partial<UpdateUserProfile>): Promise<void> {
    const reference = doc(db, USERS_COLLECTION, uid);

    await updateDoc(reference, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  },

  async getProfileSnapshot(uid: string): Promise<UpdateUserProfile> {
    const profile = await userService.getProfile(uid);

    if (!profile) {
      throw new Error("User profile not found.");
    }

    return {
      displayName: profile.displayName,
      photoURL: profile.photoURL,
    };
  },
};
