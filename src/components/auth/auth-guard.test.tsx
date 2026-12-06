import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

import { AuthGuard } from "./auth-guard";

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

describe("AuthGuard", () => {
  it("displays a loading indicator", () => {
    useAuthMock.mockReturnValue({
      user: null,
      profile: null,
      isLoading: true,
      error: null,
    });

    render(
      <AuthGuard>
        <div>Protected content</div>
      </AuthGuard>,
    );

    expect(screen.getByRole("status")).toBeInTheDocument();

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();

    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("redirects an unauthenticated user", async () => {
    useAuthMock.mockReturnValue({
      user: null,
      profile: null,
      isLoading: false,
      error: null,
    });

    render(
      <AuthGuard>
        <div>Protected content</div>
      </AuthGuard>,
    );

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/signin");
    });

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("displays a profile loading error", () => {
    useAuthMock.mockReturnValue({
      user: { uid: "user-123" },
      profile: null,
      isLoading: false,
      error: "Unable to load your profile.",
    });

    render(
      <AuthGuard>
        <div>Protected content</div>
      </AuthGuard>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load your profile.");

    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("renders protected content for an authenticated user", () => {
    useAuthMock.mockReturnValue({
      user: { uid: "user-123" },
      profile: { uid: "user-123" },
      isLoading: false,
      error: null,
    });

    render(
      <AuthGuard>
        <div>Protected content</div>
      </AuthGuard>,
    );

    expect(screen.getByText("Protected content")).toBeInTheDocument();

    expect(replaceMock).not.toHaveBeenCalled();
  });
});
