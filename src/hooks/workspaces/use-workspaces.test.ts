import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useWorkspaces } from "./use-workspaces";

import { createWorkspaceFixture } from "../../../tests/fixtures/workspace.fixture";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  subscribeAll: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("@/providers/auth.provider", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/lib/firebase/workspace.service", () => ({
  workspaceService: {
    subscribeAll: mocks.subscribeAll,
  },
}));

const workspace = createWorkspaceFixture();

describe("useWorkspaces", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.useAuth.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: true,
      },
      isLoading: false,
    });

    mocks.subscribeAll.mockReturnValue(mocks.unsubscribe);
  });

  it("starts in a loading state", () => {
    const { result } = renderHook(() => useWorkspaces());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.workspaces).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("waits for authentication", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      isLoading: true,
    });

    const { result } = renderHook(() => useWorkspaces());

    expect(result.current.isLoading).toBe(true);
    expect(mocks.subscribeAll).not.toHaveBeenCalled();
  });

  it("does not subscribe for unauthenticated users", () => {
    mocks.useAuth.mockReturnValue({
      user: null,
      isLoading: false,
    });

    const { result } = renderHook(() => useWorkspaces());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.workspaces).toEqual([]);
    expect(mocks.subscribeAll).not.toHaveBeenCalled();
  });

  it("does not subscribe for unverified users", () => {
    mocks.useAuth.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: false,
      },
      isLoading: false,
    });

    const { result } = renderHook(() => useWorkspaces());

    expect(result.current.workspaces).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(mocks.subscribeAll).not.toHaveBeenCalled();
  });

  it("receives realtime workspace updates", () => {
    const { result } = renderHook(() => useWorkspaces());

    const onChange = mocks.subscribeAll.mock.calls[0][0];

    act(() => {
      onChange([workspace]);
    });

    expect(result.current.workspaces).toEqual([workspace]);
    expect(result.current.isLoading).toBe(false);

    const updatedWorkspace = {
      ...workspace,
      name: "Updated Team",
    };

    act(() => {
      onChange([updatedWorkspace]);
    });

    expect(result.current.workspaces).toEqual([updatedWorkspace]);
  });

  it("handles empty workspace lists", () => {
    const { result } = renderHook(() => useWorkspaces());

    const onChange = mocks.subscribeAll.mock.calls[0][0];

    act(() => {
      onChange([]);
    });

    expect(result.current.workspaces).toEqual([]);
    expect(result.current.isLoading).toBe(false);
  });

  it("handles subscription errors", () => {
    const { result } = renderHook(() => useWorkspaces());

    const onError = mocks.subscribeAll.mock.calls[0][1];

    act(() => {
      onError(new Error("Permission denied"));
    });

    expect(result.current.error).toBe("Permission denied");
    expect(result.current.isLoading).toBe(false);
    expect(result.current.workspaces).toEqual([]);
  });

  it("unsubscribes when unmounted", () => {
    const { unmount } = renderHook(() => useWorkspaces());

    unmount();

    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
  });

  it("clears previous user data when switching accounts", () => {
    const { result, rerender } = renderHook(() => useWorkspaces());

    const oldCallback = mocks.subscribeAll.mock.calls[0][0];

    act(() => {
      oldCallback([workspace]);
    });

    mocks.useAuth.mockReturnValue({
      user: {
        uid: "user-456",
        emailVerified: true,
      },
      isLoading: false,
    });

    rerender();

    expect(result.current.workspaces).toEqual([]);
    expect(result.current.isLoading).toBe(true);
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
    expect(mocks.subscribeAll).toHaveBeenCalledTimes(2);

    act(() => {
      oldCallback([workspace]);
    });

    expect(result.current.workspaces).toEqual([]);
  });

  it("clears workspace data after sign out", () => {
    const { result, rerender } = renderHook(() => useWorkspaces());

    const onChange = mocks.subscribeAll.mock.calls[0][0];

    act(() => {
      onChange([workspace]);
    });

    mocks.useAuth.mockReturnValue({
      user: null,
      isLoading: false,
    });

    rerender();

    expect(result.current.workspaces).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
  });
});
