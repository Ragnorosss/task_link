import { act, renderHook } from "@testing-library/react";

import { describe, expect, it, vi } from "vitest";

import { useAsyncMutation } from "./use-async-mutation";

describe("useAsyncMutation", () => {
  it("initially exposes idle state", () => {
    const { result } = renderHook(() => useAsyncMutation());

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeNull();
    expect(result.current.isPending).toBe(false);
    expect(result.current.isSuccess).toBe(false);
    expect(result.current.isError).toBe(false);
  });

  it("executes operations and returns their result", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    const operation = vi.fn().mockResolvedValue("workspace-123");

    await act(async () => {
      await expect(result.current.execute(operation)).resolves.toBe("workspace-123");
    });

    expect(operation).toHaveBeenCalledOnce();
    expect(result.current.status).toBe("success");
    expect(result.current.isSuccess).toBe(true);
    expect(result.current.isPending).toBe(false);
  });

  it("exposes pending state while executing", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    let resolve!: (value: string) => void;

    const operation = new Promise<string>((done) => {
      resolve = done;
    });

    let execution!: Promise<string>;

    act(() => {
      execution = result.current.execute(() => operation);
    });

    expect(result.current.isPending).toBe(true);

    await act(async () => {
      resolve("completed");

      await execution;
    });

    expect(result.current.isSuccess).toBe(true);
    expect(result.current.isPending).toBe(false);
  });

  it("exposes and propagates operation errors", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    const error = new Error("Permission denied");

    await act(async () => {
      await expect(
        result.current.execute(async () => {
          throw error;
        }),
      ).rejects.toBe(error);
    });

    expect(result.current.isError).toBe(true);
    expect(result.current.error).toBe("Permission denied");

    expect(result.current.isPending).toBe(false);
  });

  it("handles unknown errors", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    await act(async () => {
      await expect(
        result.current.execute(async () => Promise.reject("Unknown failure")),
      ).rejects.toBe("Unknown failure");
    });

    expect(result.current.error).toBe("An unexpected error occurred.");
  });

  it("prevents concurrent execution", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    let resolve!: () => void;

    const operation = new Promise<void>((done) => {
      resolve = done;
    });

    let execution!: Promise<void>;

    act(() => {
      execution = result.current.execute(() => operation);
    });

    const secondOperation = vi.fn();

    await expect(result.current.execute(secondOperation)).rejects.toThrow(
      "Another operation is in progress.",
    );

    expect(secondOperation).not.toHaveBeenCalled();

    await act(async () => {
      resolve();

      await execution;
    });
  });

  it("resets mutation state", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    await act(async () => {
      await result.current.execute(async () => "done");
    });

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeNull();
    expect(result.current.isSuccess).toBe(false);
  });

  it("does not reset an active operation", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    let resolve!: () => void;

    const operation = new Promise<void>((done) => {
      resolve = done;
    });

    let execution!: Promise<void>;

    act(() => {
      execution = result.current.execute(() => operation);
    });

    act(() => {
      result.current.reset();
    });

    expect(result.current.isPending).toBe(true);

    await act(async () => {
      resolve();

      await execution;
    });
  });

  it("allows retrying after an error", async () => {
    const { result } = renderHook(() => useAsyncMutation());

    await act(async () => {
      await expect(
        result.current.execute(async () => {
          throw new Error("Failed");
        }),
      ).rejects.toThrow("Failed");
    });

    await act(async () => {
      await result.current.execute(async () => "Success");
    });

    expect(result.current.isSuccess).toBe(true);
    expect(result.current.error).toBeNull();
  });
});
