import { act, renderHook } from "@testing-library/react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useInvitationClock } from "./use-invitation-clock";

const INITIAL_TIME = 1_800_000_000_000;

describe("useInvitationClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(INITIAL_TIME);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("returns the current timestamp", () => {
    const { result } = renderHook(() => useInvitationClock());

    expect(result.current).toBe(INITIAL_TIME);
  });

  it("refreshes the timestamp every fifteen seconds", () => {
    const { result } = renderHook(() => useInvitationClock());

    act(() => {
      vi.advanceTimersByTime(15_000);
    });

    expect(result.current).toBe(INITIAL_TIME + 15_000);
  });

  it("refreshes the timestamp on window focus", () => {
    const { result } = renderHook(() => useInvitationClock());

    act(() => {
      vi.setSystemTime(INITIAL_TIME + 5_000);
      window.dispatchEvent(new Event("focus"));
    });

    expect(result.current).toBe(INITIAL_TIME + 5_000);
  });

  it("refreshes the timestamp on visibility changes", () => {
    const { result } = renderHook(() => useInvitationClock());

    act(() => {
      vi.setSystemTime(INITIAL_TIME + 8_000);
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(result.current).toBe(INITIAL_TIME + 8_000);
  });

  it("cleans up the interval on unmount", () => {
    const { unmount } = renderHook(() => useInvitationClock());

    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("removes event listeners on unmount", () => {
    const windowSpy = vi.spyOn(window, "removeEventListener");

    const documentSpy = vi.spyOn(document, "removeEventListener");

    const { unmount } = renderHook(() => useInvitationClock());

    unmount();

    expect(windowSpy).toHaveBeenCalledWith("focus", expect.any(Function));

    expect(documentSpy).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });
});
