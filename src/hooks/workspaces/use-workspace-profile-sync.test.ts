import { renderHook, waitFor } from "@testing-library/react";

import { beforeEach, describe, expect, it, vi } from "vitest";
import { useWorkspaceProfileSync } from "./use-workspace-profile-sync";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  syncCurrentProfile: vi.fn(),
}));

vi.mock("@/providers/auth.provider", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/lib/firebase/workspace-member.service", () => ({
  workspaceMemberService: {
    syncCurrentProfile: mocks.syncCurrentProfile,
  },
}));

const user = {
  uid: "user-123",
  emailVerified: true,
};

const profile = {
  uid: "user-123",
  displayName: "Test User",
  photoURL: null,
};

const authState = {
  user,
  profile,
  isLoading: false,
  error: null,
};

describe("useWorkspaceProfileSync", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.useAuth.mockReturnValue(authState);

    mocks.syncCurrentProfile.mockResolvedValue(undefined);
  });

  it("synchronizes all available workspaces", () => {
    renderHook(() => useWorkspaceProfileSync(["workspace-1", "workspace-2"], true));

    expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);

    expect(mocks.syncCurrentProfile).toHaveBeenCalledWith("workspace-1");

    expect(mocks.syncCurrentProfile).toHaveBeenCalledWith("workspace-2");
  });

  it("does not synchronize on ordinary rerenders", () => {
    const { rerender } = renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    rerender();
    rerender();

    expect(mocks.syncCurrentProfile).toHaveBeenCalledOnce();
  });

  it("does not synchronize duplicate workspace IDs", () => {
    renderHook(() => useWorkspaceProfileSync(["workspace-1", "workspace-1"], true));

    expect(mocks.syncCurrentProfile).toHaveBeenCalledOnce();
  });

  it("does not synchronize when disabled", () => {
    renderHook(() => useWorkspaceProfileSync(["workspace-1"], false));

    expect(mocks.syncCurrentProfile).not.toHaveBeenCalled();
  });

  it("waits for the authenticated profile", () => {
    mocks.useAuth.mockReturnValue({
      ...authState,
      profile: null,
      isLoading: true,
    });

    const { rerender } = renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    expect(mocks.syncCurrentProfile).not.toHaveBeenCalled();

    mocks.useAuth.mockReturnValue(authState);

    rerender();

    expect(mocks.syncCurrentProfile).toHaveBeenCalledOnce();
  });

  it("does not synchronize unauthenticated users", () => {
    mocks.useAuth.mockReturnValue({
      ...authState,
      user: null,
      profile: null,
    });

    renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    expect(mocks.syncCurrentProfile).not.toHaveBeenCalled();
  });

  it("does not synchronize unverified users", () => {
    mocks.useAuth.mockReturnValue({
      ...authState,
      user: {
        ...user,
        emailVerified: false,
      },
    });

    renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    expect(mocks.syncCurrentProfile).not.toHaveBeenCalled();
  });

  it("synchronizes only newly added workspaces", () => {
    const { rerender } = renderHook(({ ids }) => useWorkspaceProfileSync(ids, true), {
      initialProps: {
        ids: ["workspace-1"],
      },
    });

    rerender({
      ids: ["workspace-1", "workspace-2"],
    });

    expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);

    expect(mocks.syncCurrentProfile).toHaveBeenLastCalledWith("workspace-2");
  });

  it("synchronizes after a profile name changes", async () => {
    const { rerender } = renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    mocks.useAuth.mockReturnValue({
      ...authState,
      profile: {
        ...profile,
        displayName: "Updated User",
      },
    });

    rerender();

    await waitFor(() => {
      expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);
    });
  });

  it("synchronizes after a profile photo changes", async () => {
    const { rerender } = renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    mocks.useAuth.mockReturnValue({
      ...authState,
      profile: {
        ...profile,
        photoURL: "https://example.com/avatar.png",
      },
    });

    rerender();

    await waitFor(() => {
      expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);
    });
  });

  it("synchronizes when rejoining a workspace", async () => {
    const { rerender } = renderHook(({ ids }) => useWorkspaceProfileSync(ids, true), {
      initialProps: {
        ids: ["workspace-1"],
      },
    });

    rerender({ ids: [] });

    rerender({ ids: ["workspace-1"] });

    await waitFor(() => {
      expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);
    });
  });
  it("serializes synchronization for the same workspace", async () => {
    let completeFirst!: () => void;

    mocks.syncCurrentProfile.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          completeFirst = resolve;
        }),
    );

    const { rerender } = renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    mocks.useAuth.mockReturnValue({
      ...authState,
      profile: {
        ...profile,
        displayName: "Updated User",
      },
    });

    rerender();

    expect(mocks.syncCurrentProfile).toHaveBeenCalledOnce();

    completeFirst();

    await waitFor(() => {
      expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);
    });
  });

  it("skips outdated queued profile synchronization", async () => {
    let completeFirst!: () => void;

    mocks.syncCurrentProfile.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          completeFirst = resolve;
        }),
    );

    const { rerender } = renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

    mocks.useAuth.mockReturnValue({
      ...authState,
      profile: {
        ...profile,
        displayName: "Intermediate User",
      },
    });

    rerender();

    mocks.useAuth.mockReturnValue({
      ...authState,
      profile: {
        ...profile,
        displayName: "Latest User",
      },
    });

    rerender();

    expect(mocks.syncCurrentProfile).toHaveBeenCalledOnce();

    completeFirst();

    await waitFor(() => {
      expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);
    });
  });

  it("continues synchronization after a previous operation fails", async () => {
    let rejectFirst!: (error: Error) => void;

    mocks.syncCurrentProfile.mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          rejectFirst = reject;
        }),
    );

    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});

    try {
      const { rerender } = renderHook(() => useWorkspaceProfileSync(["workspace-1"], true));

      mocks.useAuth.mockReturnValue({
        ...authState,
        profile: {
          ...profile,
          displayName: "Updated User",
        },
      });

      rerender();

      expect(mocks.syncCurrentProfile).toHaveBeenCalledOnce();

      rejectFirst(new Error("Synchronization failed"));

      await waitFor(() => {
        expect(mocks.syncCurrentProfile).toHaveBeenCalledTimes(2);
      });

      expect(warning).toHaveBeenCalled();
    } finally {
      warning.mockRestore();
    }
  });
});
