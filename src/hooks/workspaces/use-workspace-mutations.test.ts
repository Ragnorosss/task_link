import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useWorkspaceMutations } from "./use-workspace-mutations";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/firebase/workspace.service", () => ({
  workspaceService: {
    create: mocks.create,
    update: mocks.update,
  },
}));

const WORKSPACE_ID = "workspace-123";

const input = {
  name: "Development Team",
  description: "TaskLink workspace",
};

describe("useWorkspaceMutations", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.create.mockResolvedValue(WORKSPACE_ID);
    mocks.update.mockResolvedValue(undefined);
  });

  it("starts in the idle state", () => {
    const { result } = renderHook(() => useWorkspaceMutations());

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeNull();
    expect(result.current.isPending).toBe(false);
  });

  it("creates a workspace", async () => {
    const { result } = renderHook(() => useWorkspaceMutations());

    await act(async () => {
      const id = await result.current.createWorkspace(input);

      expect(id).toBe(WORKSPACE_ID);
    });

    expect(mocks.create).toHaveBeenCalledWith(input);
    expect(result.current.isSuccess).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it("updates a workspace", async () => {
    const { result } = renderHook(() => useWorkspaceMutations());

    const update = {
      name: "Updated Team",
    };

    await act(async () => {
      await result.current.updateWorkspace(WORKSPACE_ID, update);
    });

    expect(mocks.update).toHaveBeenCalledWith(WORKSPACE_ID, update);

    expect(result.current.isSuccess).toBe(true);
  });

  it("exposes pending state during a mutation", async () => {
    let resolve!: (value: string) => void;

    mocks.create.mockReturnValue(
      new Promise<string>((complete) => {
        resolve = complete;
      }),
    );

    const { result } = renderHook(() => useWorkspaceMutations());

    let operation!: Promise<string>;

    act(() => {
      operation = result.current.createWorkspace(input);
    });

    expect(result.current.isPending).toBe(true);
    expect(result.current.status).toBe("pending");

    await act(async () => {
      resolve(WORKSPACE_ID);

      await operation;
    });

    expect(result.current.isPending).toBe(false);
    expect(result.current.isSuccess).toBe(true);
  });

  it("handles workspace creation errors", async () => {
    const error = new Error("Permission denied");

    mocks.create.mockRejectedValueOnce(error);

    const { result } = renderHook(() => useWorkspaceMutations());

    await act(async () => {
      await expect(result.current.createWorkspace(input)).rejects.toBe(error);
    });

    expect(result.current.isError).toBe(true);
    expect(result.current.error).toBe("Permission denied");
  });

  it("handles non-Error rejections", async () => {
    mocks.create.mockRejectedValueOnce("Unknown error");

    const { result } = renderHook(() => useWorkspaceMutations());

    await act(async () => {
      await expect(result.current.createWorkspace(input)).rejects.toBe("Unknown error");
    });

    expect(result.current.error).toBe("An unexpected error occurred.");
  });

  it("prevents concurrent mutations", async () => {
    let resolve!: (value: string) => void;

    mocks.create.mockReturnValue(
      new Promise<string>((complete) => {
        resolve = complete;
      }),
    );

    const { result } = renderHook(() => useWorkspaceMutations());

    let operation!: Promise<string>;

    act(() => {
      operation = result.current.createWorkspace(input);
    });

    await act(async () => {
      await expect(result.current.createWorkspace(input)).rejects.toThrow(
        "Another operation is in progress.",
      );
    });

    expect(mocks.create).toHaveBeenCalledOnce();

    await act(async () => {
      resolve(WORKSPACE_ID);
      await operation;
    });

    expect(result.current.isSuccess).toBe(true);
  });

  it("resets mutation state", async () => {
    const { result } = renderHook(() => useWorkspaceMutations());

    await act(async () => {
      await result.current.createWorkspace(input);
    });

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeNull();
    expect(result.current.isSuccess).toBe(false);
  });

  it("allows retrying after a failed mutation", async () => {
    mocks.create.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(() => useWorkspaceMutations());

    await act(async () => {
      await expect(result.current.createWorkspace(input)).rejects.toThrow("Network error");
    });

    expect(result.current.isError).toBe(true);

    await act(async () => {
      await result.current.createWorkspace(input);
    });

    expect(result.current.isSuccess).toBe(true);
    expect(result.current.error).toBeNull();
    expect(mocks.create).toHaveBeenCalledTimes(2);
  });
});
