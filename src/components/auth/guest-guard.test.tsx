import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

import { GuestGuard } from "./guest-guard";

const { useAuthMock, replaceMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  replaceMock: vi.fn(),
}));

vi.mock("@/providers/auth.provider", () => ({
  useAuth: useAuthMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
  }),
}));

function renderGuard() {
  return render(
    <GuestGuard>
      <div>Guest content</div>
    </GuestGuard>,
  );
}

describe("GuestGuard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("displays a loading indicator", () => {
    useAuthMock.mockReturnValue({
      user: null,
      isLoading: true,
    });

    renderGuard();

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("Guest content")).not.toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("renders content for unauthenticated users", () => {
    useAuthMock.mockReturnValue({
      user: null,
      isLoading: false,
    });

    renderGuard();

    expect(screen.getByText("Guest content")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("redirects verified users to the dashboard", async () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: true,
      },
      isLoading: false,
    });

    renderGuard();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    });

    expect(screen.queryByText("Guest content")).not.toBeInTheDocument();
  });

  it("redirects unverified users to email verification", async () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: false,
      },
      isLoading: false,
    });

    renderGuard();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/verify-email");
    });

    expect(screen.queryByText("Guest content")).not.toBeInTheDocument();
  });
});
