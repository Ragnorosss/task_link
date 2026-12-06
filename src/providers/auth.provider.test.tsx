import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import type { User } from "firebase/auth";

import { AuthProvider, useAuth } from "./auth.provider";

const mocks = vi.hoisted(() => ({
  onAuthStateChanged: vi.fn(),
  unsubscribe: vi.fn(),
  createProfile: vi.fn(),
  getProfile: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: mocks.onAuthStateChanged,
}));

vi.mock("@/lib/config/firebas.config", () => ({
  auth: {},
}));

vi.mock("@/lib/firebase/user.service", () => ({
  userService: {
    createProfile: mocks.createProfile,
    getProfile: mocks.getProfile,
  },
}));

type AuthCallback = (user: User | null) => Promise<void>;

let authCallback: AuthCallback;

const mockUser = {
  uid: "user-123",
  email: "user@example.com",
} as User;

const mockProfile = {
  uid: "user-123",
  email: "user@example.com",
  displayName: "Test User",
  photoURL: null,
};

function TestConsumer() {
  const { user, profile, isLoading, error } = useAuth();

  if (isLoading) {
    return <p>Loading</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!user) {
    return <p>Unauthenticated</p>;
  }

  return <p>{profile?.displayName}</p>;
}

function renderProvider() {
  return render(
    <AuthProvider>
      <TestConsumer />
    </AuthProvider>,
  );
}

beforeEach(() => {
  mocks.onAuthStateChanged.mockImplementation((_auth, callback: AuthCallback) => {
    authCallback = callback;

    return mocks.unsubscribe;
  });

  mocks.createProfile.mockResolvedValue(undefined);
  mocks.getProfile.mockResolvedValue(mockProfile);
});

describe("AuthProvider", () => {
  it("starts with a loading state", () => {
    renderProvider();

    expect(screen.getByText("Loading")).toBeInTheDocument();
  });

  it("handles unauthenticated users", async () => {
    renderProvider();

    await act(async () => {
      await authCallback(null);
    });

    expect(screen.getByText("Unauthenticated")).toBeInTheDocument();
    expect(mocks.createProfile).not.toHaveBeenCalled();
  });

  it("creates and loads the authenticated user profile", async () => {
    renderProvider();

    await act(async () => {
      await authCallback(mockUser);
    });

    expect(mocks.createProfile).toHaveBeenCalledWith(mockUser);
    expect(mocks.getProfile).toHaveBeenCalledWith(mockUser.uid);
    expect(screen.getByText("Test User")).toBeInTheDocument();
  });

  it("handles profile creation errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    mocks.createProfile.mockRejectedValueOnce(new Error("Firestore unavailable"));

    renderProvider();

    await act(async () => {
      await authCallback(mockUser);
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load your profile.");
  });

  it("handles a missing user profile", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    mocks.getProfile.mockResolvedValueOnce(null);

    renderProvider();

    await act(async () => {
      await authCallback(mockUser);
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load your profile.");
  });

  it("prevents stale profile updates after sign out", async () => {
    let resolveProfile!: (profile: typeof mockProfile) => void;

    mocks.getProfile.mockReturnValueOnce(
      new Promise<typeof mockProfile>((resolve) => {
        resolveProfile = resolve;
      }),
    );

    renderProvider();

    let pendingLogin!: Promise<void>;

    await act(async () => {
      pendingLogin = authCallback(mockUser);
      await Promise.resolve();
    });

    await act(async () => {
      await authCallback(null);
    });

    await act(async () => {
      resolveProfile(mockProfile);
      await pendingLogin;
    });

    expect(screen.getByText("Unauthenticated")).toBeInTheDocument();

    expect(screen.queryByText("Test User")).not.toBeInTheDocument();
  });

  it("unsubscribes from Firebase on unmount", () => {
    const { unmount } = renderProvider();

    unmount();

    expect(mocks.unsubscribe).toHaveBeenCalledTimes(1);
  });
});
