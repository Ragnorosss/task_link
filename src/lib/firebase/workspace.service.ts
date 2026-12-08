import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";

import { auth, db } from "@/lib/config/firebas.config";

import { createWorkspaceSchema, updateWorkspaceSchema } from "@/schemas/workspace.schema";

import type { Workspace, CreateWorkspaceInput, UpdateWorkspaceInput } from "@/types/workspace";

const WORKSPACES_COLLECTION = "workspaces";
const MEMBERS_COLLECTION = "members";

function requireVerifiedUser() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User is not authenticated.");
  }

  if (!user.emailVerified) {
    throw new Error("Email verification is required.");
  }

  return user;
}

export const workspaceService = {
  async create(data: CreateWorkspaceInput): Promise<string> {
    const user = requireVerifiedUser();

    const values = createWorkspaceSchema.parse(data);

    const workspaceRef = doc(collection(db, WORKSPACES_COLLECTION));

    const memberRef = doc(workspaceRef, MEMBERS_COLLECTION, user.uid);

    const batch = writeBatch(db);

    batch.set(workspaceRef, {
      name: values.name,
      description: values.description,
      ownerId: user.uid,
      memberIds: [user.uid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(memberRef, {
      userId: user.uid,
      role: "owner",
      joinedAt: serverTimestamp(),
    });

    await batch.commit();

    return workspaceRef.id;
  },

  async getById(workspaceId: string): Promise<Workspace | null> {
    requireVerifiedUser();

    const reference = doc(db, WORKSPACES_COLLECTION, workspaceId);

    const snapshot = await getDoc(reference);

    if (!snapshot.exists()) {
      return null;
    }

    return {
      ...(snapshot.data() as Omit<Workspace, "id">),
      id: snapshot.id,
    };
  },

  async getAll(): Promise<Workspace[]> {
    const user = requireVerifiedUser();

    const reference = collection(db, WORKSPACES_COLLECTION);

    const workspaceQuery = query(reference, where("memberIds", "array-contains", user.uid));

    const snapshot = await getDocs(workspaceQuery);

    return snapshot.docs.map((document) => ({
      ...(document.data() as Omit<Workspace, "id">),
      id: document.id,
    }));
  },

  async update(workspaceId: string, data: UpdateWorkspaceInput): Promise<void> {
    requireVerifiedUser();

    const values = updateWorkspaceSchema.parse(data);

    const reference = doc(db, WORKSPACES_COLLECTION, workspaceId);

    await updateDoc(reference, {
      ...values,
      updatedAt: serverTimestamp(),
    });
  },

  subscribeAll(
    onChange: (workspaces: Workspace[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    const user = requireVerifiedUser();

    const reference = collection(db, WORKSPACES_COLLECTION);

    const workspaceQuery = query(reference, where("memberIds", "array-contains", user.uid));

    return onSnapshot(
      workspaceQuery,
      (snapshot) => {
        const workspaces = snapshot.docs.map((document) => ({
          ...(document.data({
            serverTimestamps: "estimate",
          }) as Omit<Workspace, "id">),
          id: document.id,
        }));

        onChange(workspaces);
      },
      onError,
    );
  },

  subscribeById(
    workspaceId: string,
    onChange: (workspace: Workspace | null) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    requireVerifiedUser();

    const reference = doc(db, WORKSPACES_COLLECTION, workspaceId);

    return onSnapshot(
      reference,
      (snapshot) => {
        if (!snapshot.exists()) {
          onChange(null);
          return;
        }

        onChange({
          ...(snapshot.data({
            serverTimestamps: "estimate",
          }) as Omit<Workspace, "id">),
          id: snapshot.id,
        });
      },
      onError,
    );
  },
};
