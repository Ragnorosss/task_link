import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { workspaceService } from "./workspace.service";
import { db } from "@/lib/config/firebas.config";
import { requireVerifiedUser } from "@/lib/firebase/auth.utils";
import { userService } from "./user.service";
import { workspaceMemberService } from "./workspace-member.service";

import {
  canInviteWorkspaceMember,
  hasWorkspacePermission,
} from "@/lib/permissions/workspace.permissions";

import {
  getInvitationExpiresAtMillis,
  isInvitationActive,
} from "@/lib/permissions/workspace-invitation.utils";

import { createWorkspaceInvitationSchema } from "@/schemas/workspace-invitation.schema";

import type {
  CreateWorkspaceInvitationInput,
  WorkspaceInvitation,
} from "@/types/workspace-invitation";

const INVITATIONS_COLLECTION = "workspaceInvitations";
const WORKSPACES_COLLECTION = "workspaces";
const MEMBERS_COLLECTION = "members";

function invitationsCollection() {
  return collection(db, INVITATIONS_COLLECTION);
}

function invitationReference(invitationId: string) {
  return doc(db, INVITATIONS_COLLECTION, invitationId);
}

export const workspaceInvitationService = {
  async create(workspaceId: string, data: CreateWorkspaceInvitationInput): Promise<string> {
    const user = requireVerifiedUser();

    const values = createWorkspaceInvitationSchema.parse(data);

    const actorRole = await workspaceMemberService.getCurrentRole(workspaceId);

    if (!actorRole || !canInviteWorkspaceMember(actorRole, values.role)) {
      throw new Error("You do not have permission to invite this role.");
    }

    if (user.email === values.email) {
      throw new Error("You cannot invite yourself.");
    }

    const workspace = await workspaceService.getById(workspaceId);

    if (!workspace) {
      throw new Error("Workspace not found.");
    }

    const reference = doc(invitationsCollection());

    await setDoc(reference, {
      workspaceId,
      workspaceName: workspace.name,
      email: values.email,
      role: values.role,
      invitedBy: user.uid,
      status: "pending",
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(getInvitationExpiresAtMillis()),
      acceptedAt: null,
      acceptedBy: null,
    });

    return reference.id;
  },

  async getById(invitationId: string): Promise<WorkspaceInvitation | null> {
    requireVerifiedUser();

    const snapshot = await getDoc(invitationReference(invitationId));

    if (!snapshot.exists()) {
      return null;
    }

    return {
      ...(snapshot.data() as Omit<WorkspaceInvitation, "id">),
      id: snapshot.id,
    };
  },

  async getByWorkspace(workspaceId: string): Promise<WorkspaceInvitation[]> {
    requireVerifiedUser();

    const invitationQuery = query(invitationsCollection(), where("workspaceId", "==", workspaceId));

    const snapshot = await getDocs(invitationQuery);

    return snapshot.docs.map((document) => ({
      ...(document.data() as Omit<WorkspaceInvitation, "id">),
      id: document.id,
    }));
  },

  async getReceived(): Promise<WorkspaceInvitation[]> {
    const user = requireVerifiedUser();

    if (!user.email) {
      throw new Error("User email is required.");
    }

    const invitationQuery = query(invitationsCollection(), where("email", "==", user.email));

    const snapshot = await getDocs(invitationQuery);

    return snapshot.docs.map((document) => ({
      ...(document.data() as Omit<WorkspaceInvitation, "id">),
      id: document.id,
    }));
  },

  async accept(invitationId: string): Promise<string> {
    const user = requireVerifiedUser();

    const reference = invitationReference(invitationId);

    const snapshot = await getDoc(reference);

    if (!snapshot.exists()) {
      throw new Error("Invitation not found.");
    }

    const invitation = snapshot.data() as WorkspaceInvitation;

    if (!user.email || invitation.email !== user.email) {
      throw new Error("This invitation belongs to another user.");
    }

    if (!isInvitationActive(invitation)) {
      throw new Error("This invitation is no longer active.");
    }

    const profile = await userService.getProfileSnapshot(user.uid);

    const workspaceRef = doc(db, WORKSPACES_COLLECTION, invitation.workspaceId);

    const memberRef = doc(workspaceRef, MEMBERS_COLLECTION, user.uid);

    const batch = writeBatch(db);

    batch.update(reference, {
      status: "accepted",
      acceptedAt: serverTimestamp(),
      acceptedBy: user.uid,
    });

    batch.set(memberRef, {
      userId: user.uid,
      role: invitation.role,
      joinedAt: serverTimestamp(),
      invitationId,
      ...profile,
    });

    batch.update(workspaceRef, {
      memberIds: arrayUnion(user.uid),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return invitation.workspaceId;
  },

  async revoke(invitationId: string): Promise<void> {
    requireVerifiedUser();

    const reference = invitationReference(invitationId);

    const snapshot = await getDoc(reference);

    if (!snapshot.exists()) {
      throw new Error("Invitation not found.");
    }

    const invitation = snapshot.data() as WorkspaceInvitation;

    const role = await workspaceMemberService.getCurrentRole(invitation.workspaceId);

    if (
      !role ||
      !hasWorkspacePermission(role, "invitations:revoke") ||
      !canInviteWorkspaceMember(role, invitation.role)
    ) {
      throw new Error("You do not have permission to revoke this invitation.");
    }

    if (invitation.status !== "pending") {
      throw new Error("Only pending invitations can be revoked.");
    }

    await updateDoc(reference, {
      status: "revoked",
    });
  },

  subscribeByWorkspace(
    workspaceId: string,
    onChange: (invitations: WorkspaceInvitation[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    requireVerifiedUser();

    const invitationQuery = query(invitationsCollection(), where("workspaceId", "==", workspaceId));

    return onSnapshot(
      invitationQuery,
      (snapshot) => {
        onChange(
          snapshot.docs.map((document) => ({
            ...(document.data({
              serverTimestamps: "estimate",
            }) as Omit<WorkspaceInvitation, "id">),

            id: document.id,
          })),
        );
      },
      onError,
    );
  },

  subscribeReceived(
    onChange: (invitations: WorkspaceInvitation[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    const user = requireVerifiedUser();

    if (!user.email) {
      throw new Error("User email is required.");
    }

    const invitationQuery = query(invitationsCollection(), where("email", "==", user.email));

    return onSnapshot(
      invitationQuery,
      (snapshot) => {
        onChange(
          snapshot.docs.map((document) => ({
            ...(document.data({
              serverTimestamps: "estimate",
            }) as Omit<WorkspaceInvitation, "id">),

            id: document.id,
          })),
        );
      },
      onError,
    );
  },
};
