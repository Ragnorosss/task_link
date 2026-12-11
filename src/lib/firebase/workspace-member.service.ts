import {
  arrayRemove,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { userService } from "./user.service";
import {
  canRemoveWorkspaceMember,
  canUpdateWorkspaceMemberRole,
  hasWorkspacePermission,
} from "@/lib/permissions/workspace.permissions";

import { db } from "@/lib/config/firebas.config";
import { requireVerifiedUser } from "./auth.utils";

import type { WorkspaceMember, WorkspaceRole } from "@/types/workspace";

const WORKSPACES_COLLECTION = "workspaces";
const MEMBERS_COLLECTION = "members";
const MEMBERSHIP_REMOVALS_COLLECTION = "membershipRemovals";

function membersCollection(workspaceId: string) {
  return collection(db, WORKSPACES_COLLECTION, workspaceId, MEMBERS_COLLECTION);
}

function memberReference(workspaceId: string, userId: string) {
  return doc(membersCollection(workspaceId), userId);
}
async function deleteMembership(workspaceId: string, userId: string): Promise<void> {
  const user = requireVerifiedUser();

  const workspaceRef = doc(db, WORKSPACES_COLLECTION, workspaceId);

  const memberRef = memberReference(workspaceId, userId);

  const removalRef = doc(workspaceRef, MEMBERSHIP_REMOVALS_COLLECTION, userId);

  const batch = writeBatch(db);

  batch.delete(memberRef);

  batch.update(workspaceRef, {
    memberIds: arrayRemove(userId),
    updatedAt: serverTimestamp(),
  });

  batch.set(removalRef, {
    userId,
    removedAt: serverTimestamp(),
    removedBy: user.uid,
  });

  await batch.commit();
}
export const workspaceMemberService = {
  async getAll(workspaceId: string): Promise<WorkspaceMember[]> {
    requireVerifiedUser();

    const snapshot = await getDocs(membersCollection(workspaceId));

    return snapshot.docs.map((document) => document.data() as WorkspaceMember);
  },
  async syncCurrentProfile(workspaceId: string): Promise<void> {
    const user = requireVerifiedUser();

    const [profile, member] = await Promise.all([
      userService.getProfileSnapshot(user.uid),
      workspaceMemberService.getById(workspaceId, user.uid),
    ]);

    if (!member) {
      throw new Error("Workspace member not found.");
    }

    if (member.displayName === profile.displayName && member.photoURL === profile.photoURL) {
      return;
    }

    await updateDoc(memberReference(workspaceId, user.uid), profile);
  },
  async getById(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    requireVerifiedUser();

    const snapshot = await getDoc(memberReference(workspaceId, userId));

    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.data() as WorkspaceMember;
  },

  async getCurrentRole(workspaceId: string): Promise<WorkspaceRole | null> {
    const user = requireVerifiedUser();

    const snapshot = await getDoc(memberReference(workspaceId, user.uid));

    if (!snapshot.exists()) {
      return null;
    }

    const member = snapshot.data() as WorkspaceMember;

    return member.role;
  },

  subscribeAll(
    workspaceId: string,
    onChange: (members: WorkspaceMember[]) => void,
    onError: (error: Error) => void,
  ): Unsubscribe {
    requireVerifiedUser();

    return onSnapshot(
      membersCollection(workspaceId),
      (snapshot) => {
        const members = snapshot.docs.map(
          (document) =>
            document.data({
              serverTimestamps: "estimate",
            }) as WorkspaceMember,
        );

        onChange(members);
      },
      onError,
    );
  },
  async updateRole(
    workspaceId: string,
    userId: string,
    nextRole: Exclude<WorkspaceRole, "owner">,
  ): Promise<void> {
    const user = requireVerifiedUser();

    if (user.uid === userId) {
      throw new Error("You cannot change your own role.");
    }

    const [actorRole, targetMember] = await Promise.all([
      workspaceMemberService.getCurrentRole(workspaceId),
      workspaceMemberService.getById(workspaceId, userId),
    ]);

    if (!targetMember) {
      throw new Error("Workspace member not found.");
    }

    if (!actorRole || !canUpdateWorkspaceMemberRole(actorRole, targetMember.role, nextRole)) {
      throw new Error("You do not have permission to change this role.");
    }

    await updateDoc(memberReference(workspaceId, userId), {
      role: nextRole,
    });
  },
  async remove(workspaceId: string, userId: string): Promise<void> {
    const user = requireVerifiedUser();

    if (user.uid === userId) {
      throw new Error("Use the leave workspace action instead.");
    }

    const [actorRole, targetMember] = await Promise.all([
      workspaceMemberService.getCurrentRole(workspaceId),
      workspaceMemberService.getById(workspaceId, userId),
    ]);

    if (!targetMember) {
      throw new Error("Workspace member not found.");
    }

    if (!actorRole || !canRemoveWorkspaceMember(actorRole, targetMember.role)) {
      throw new Error("You do not have permission to remove this member.");
    }

    await deleteMembership(workspaceId, userId);
  },
  async leave(workspaceId: string): Promise<void> {
    const user = requireVerifiedUser();

    const role = await workspaceMemberService.getCurrentRole(workspaceId);

    if (!hasWorkspacePermission(role, "workspace:leave")) {
      throw new Error("You cannot leave this workspace.");
    }

    await deleteMembership(workspaceId, user.uid);
  },
};
