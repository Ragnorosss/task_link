import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createWorkspaceFixture } from "../../../tests/fixtures/workspace.fixture";
import { useWorkspace } from "./use-workspace";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  subscribeById: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("@/providers/auth.provider", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/lib/firebase/workspace.service", () => ({
  workspaceService: {
    subscribeById: mocks.subscribeById,
  },
}));

const workspace = createWorkspaceFixture();

describe("useWorkspace", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.useAuth.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: true,
      },
      isLoading: false,
    });

    mocks.subscribeById.mockReturnValue(mocks.unsubscribe);
  });

  it("subscribes to the requested workspace", () => {
    const { result } = renderHook(() => useWorkspace(workspace.id));

    expect(result.current.isLoading).toBe(true);

    expect(mocks.subscribeById).toHaveBeenCalledWith(
      workspace.id,
      expect.any(Function),
      expect.any(Function),
    );
  });

  it("does not subscribe without a workspace ID", () => {
    const { result } = renderHook(() => useWorkspace(null));

    expect(result.current.workspace).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(mocks.subscribeById).not.toHaveBeenCalled();
  });

  it("does not subscribe for unauthenticated users", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      isLoading: false,
    });

    const { result } = renderHook(() => useWorkspace(workspace.id));

    expect(result.current.workspace).toBeNull();
    expect(mocks.subscribeById).not.toHaveBeenCalled();
  });

  it("does not subscribe for unverified users", () => {
    mocks.useAuth.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: false,
      },
      isLoading: false,
    });

    renderHook(() => useWorkspace(workspace.id));

    expect(mocks.subscribeById).not.toHaveBeenCalled();
  });

  it("receives workspace updates", () => {
    const { result } = renderHook(() => useWorkspace(workspace.id));

    const onChange = mocks.subscribeById.mock.calls[0][1];

    act(() => {
      onChange(workspace);
    });

    expect(result.current.workspace).toEqual(workspace);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("handles a null workspace snapshot", () => {
    const { result } = renderHook(() => useWorkspace(workspace.id));

    const onChange = mocks.subscribeById.mock.calls[0][1];

    act(() => {
      onChange(null);
    });

    expect(result.current.workspace).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it("handles subscription errors", () => {
    const { result } = renderHook(() => useWorkspace(workspace.id));

    const onError = mocks.subscribeById.mock.calls[0][2];

    act(() => {
      onError(new Error("Permission denied"));
    });

    expect(result.current.error).toBe("Permission denied");
    expect(result.current.workspace).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it("unsubscribes when unmounted", () => {
    const { unmount } = renderHook(() => useWorkspace(workspace.id));

    unmount();

    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
  });

  it("resubscribes when the workspace ID changes", () => {
    const { result, rerender } = renderHook(({ id }) => useWorkspace(id), {
      initialProps: {
        id: workspace.id,
      },
    });

    const oldCallback = mocks.subscribeById.mock.calls[0][1];

    act(() => {
      oldCallback(workspace);
    });

    rerender({
      id: "workspace-456",
    });

    expect(result.current.workspace).toBeNull();
    expect(result.current.isLoading).toBe(true);
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();

    expect(mocks.subscribeById).toHaveBeenLastCalledWith(
      "workspace-456",
      expect.any(Function),
      expect.any(Function),
    );

    act(() => {
      oldCallback(workspace);
    });

    expect(result.current.workspace).toBeNull();
  });
});
