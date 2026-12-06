import { beforeEach, describe, expect, it, vi } from "vitest";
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

function renderGuard() {
  return render(
    <AuthGuard>
      <div>Protected content</div>
    </AuthGuard>,
  );
}

describe("AuthGuard", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("displays a loading indicator", () => {
    useAuthMock.mockReturnValue({
      user: null,
      profile: null,
      isLoading: true,
      error: null,
    });

    renderGuard();

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });
  it("redirects an unverified user to email verification", async () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: false,
      },
      profile: { uid: "user-123" },
      isLoading: false,
      error: null,
    });

    render(
      <AuthGuard>
        <div>Protected content</div>
      </AuthGuard>,
    );

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/verify-email");
    });

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });
  it("displays an error when the user profile is missing", () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: true,
      },
      profile: null,
      isLoading: false,
      error: null,
    });

    render(
      <AuthGuard>
        <div>Protected content</div>
      </AuthGuard>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Your profile is unavailable.");

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });
  it("redirects an unauthenticated user", async () => {
    useAuthMock.mockReturnValue({
      user: null,
      profile: null,
      isLoading: false,
      error: null,
    });

    renderGuard();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/signin");
    });

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("redirects an unverified user", async () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: false,
      },
      profile: { uid: "user-123" },
      isLoading: false,
      error: null,
    });

    renderGuard();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/verify-email");
    });

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("displays a profile loading error", () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: true,
      },
      profile: null,
      isLoading: false,
      error: "Unable to load your profile.",
    });

    renderGuard();

    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load your profile.");

    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();

    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("handles a missing profile", () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: true,
      },
      profile: null,
      isLoading: false,
      error: null,
    });

    renderGuard();

    expect(screen.getByRole("alert")).toHaveTextContent("Your profile is unavailable.");
  });

  it("renders protected content for a verified user", () => {
    useAuthMock.mockReturnValue({
      user: {
        uid: "user-123",
        emailVerified: true,
      },
      profile: { uid: "user-123" },
      isLoading: false,
      error: null,
    });

    renderGuard();

    expect(screen.getByText("Protected content")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
