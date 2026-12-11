import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { Timestamp } from "firebase/firestore";

import type { WorkspaceMember } from "@/types/workspace";

import { useWorkspaceMembers } from "./use-workspace-members";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  subscribeAll: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("@/providers/auth.provider", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/lib/firebase/workspace-member.service", () => ({
  workspaceMemberService: {
    subscribeAll: mocks.subscribeAll,
  },
}));

const WORKSPACE_ID = "workspace-123";
const USER_ID = "user-123";

const timestamp = Timestamp.fromMillis(1760000000000);

const owner: WorkspaceMember = {
  userId: USER_ID,
  role: "owner",
  joinedAt: timestamp,
};

const member: WorkspaceMember = {
  userId: "user-456",
  role: "member",
  joinedAt: timestamp,
};

function emitMembers(members: WorkspaceMember[], subscriptionIndex = 0) {
  const callback = mocks.subscribeAll.mock.calls[subscriptionIndex]![1];

  act(() => {
    callback(members);
  });
}

function emitError(error: Error, subscriptionIndex = 0) {
  const callback = mocks.subscribeAll.mock.calls[subscriptionIndex]![2];

  act(() => {
    callback(error);
  });
}

describe("useWorkspaceMembers", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.useAuth.mockReturnValue({
      user: {
        uid: USER_ID,
        emailVerified: true,
      },
      isLoading: false,
      error: null,
    });

    mocks.subscribeAll.mockReturnValue(mocks.unsubscribe);
  });

  it("initially exposes the loading state", () => {
    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.members).toEqual([]);
    expect(result.current.role).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("subscribes to the requested workspace", () => {
    renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    expect(mocks.subscribeAll).toHaveBeenCalledWith(
      WORKSPACE_ID,
      expect.any(Function),
      expect.any(Function),
    );
  });

  it("returns realtime workspace members", () => {
    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    emitMembers([owner, member]);

    expect(result.current.members).toEqual([owner, member]);

    expect(result.current.isLoading).toBe(false);
  });

  it.each(["owner", "admin", "member"] as const)("derives the current user role: %s", (role) => {
    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    const currentMember: WorkspaceMember = {
      ...owner,
      role,
    };

    emitMembers([currentMember, member]);

    expect(result.current.role).toBe(role);
    expect(result.current.currentMember).toEqual(currentMember);
  });

  it("reacts to membership role changes", () => {
    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    emitMembers([
      {
        ...owner,
        role: "admin",
      },
    ]);

    expect(result.current.role).toBe("admin");

    emitMembers([
      {
        ...owner,
        role: "member",
      },
    ]);

    expect(result.current.role).toBe("member");
  });

  it("returns no role when current membership is missing", () => {
    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    emitMembers([member]);

    expect(result.current.currentMember).toBeNull();
    expect(result.current.role).toBeNull();
  });

  it("handles subscription errors", () => {
    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    emitError(new Error("Permission denied"));

    expect(result.current.error).toBe("Permission denied");
    expect(result.current.isLoading).toBe(false);
    expect(result.current.members).toEqual([]);
    expect(result.current.role).toBeNull();
  });

  it("handles synchronous subscription errors", () => {
    mocks.subscribeAll.mockImplementation(() => {
      throw new Error("Subscription failed");
    });

    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    expect(result.current.error).toBe("Subscription failed");

    expect(result.current.isLoading).toBe(false);
  });

  it("does not subscribe without a workspace", () => {
    const { result } = renderHook(() => useWorkspaceMembers(null));

    expect(mocks.subscribeAll).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.members).toEqual([]);
  });

  it("does not subscribe without authentication", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      isLoading: false,
    });

    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    expect(mocks.subscribeAll).not.toHaveBeenCalled();
    expect(result.current.role).toBeNull();
  });

  it("does not subscribe for unverified users", () => {
    mocks.useAuth.mockReturnValue({
      user: {
        uid: USER_ID,
        emailVerified: false,
      },
      isLoading: false,
    });

    renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    expect(mocks.subscribeAll).not.toHaveBeenCalled();
  });

  it("exposes the authentication loading state", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      isLoading: true,
    });

    const { result } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    expect(result.current.isLoading).toBe(true);
    expect(mocks.subscribeAll).not.toHaveBeenCalled();
  });

  it("unsubscribes on unmount", () => {
    const { unmount } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    unmount();

    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
  });

  it("clears previous members when switching workspaces", () => {
    const { result, rerender } = renderHook(({ workspaceId }) => useWorkspaceMembers(workspaceId), {
      initialProps: {
        workspaceId: WORKSPACE_ID,
      },
    });

    emitMembers([owner, member]);

    expect(result.current.members).toHaveLength(2);

    rerender({
      workspaceId: "workspace-456",
    });

    expect(mocks.unsubscribe).toHaveBeenCalledOnce();

    expect(result.current.members).toEqual([]);
    expect(result.current.role).toBeNull();
    expect(result.current.isLoading).toBe(true);

    emitMembers([member], 1);

    expect(result.current.members).toEqual([member]);
  });

  it("ignores callbacks from previous subscriptions", () => {
    const { result, rerender } = renderHook(({ workspaceId }) => useWorkspaceMembers(workspaceId), {
      initialProps: {
        workspaceId: WORKSPACE_ID,
      },
    });

    rerender({
      workspaceId: "workspace-456",
    });

    emitMembers([member], 1);
    emitMembers([owner], 0);

    expect(result.current.members).toEqual([member]);
    expect(result.current.role).toBeNull();
  });

  it("clears membership data after sign out", () => {
    const { result, rerender } = renderHook(() => useWorkspaceMembers(WORKSPACE_ID));

    emitMembers([owner]);

    expect(result.current.role).toBe("owner");

    mocks.useAuth.mockReturnValue({
      user: null,
      isLoading: false,
    });

    rerender();

    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
    expect(result.current.members).toEqual([]);
    expect(result.current.role).toBeNull();
  });
});
