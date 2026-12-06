import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";

import { SignInForm } from "./signin-form";

const { loginMock, replaceMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  replaceMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
  }),
}));

vi.mock("@/lib/firebase/auth.service", () => ({
  authService: {
    login: loginMock,
  },
}));

async function fillForm() {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Email address"), "user@example.com");

  await user.type(screen.getByLabelText("Password"), "Password123");

  return user;
}

describe("SignInForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("renders the sign-in form", () => {
    render(<SignInForm />);

    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();

    expect(screen.getByLabelText("Email address")).toBeInTheDocument();

    expect(screen.getByLabelText("Password")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("enables remember me by default", () => {
    render(<SignInForm />);

    expect(screen.getByRole("checkbox", { name: "Remember me" })).toBeChecked();
  });

  it("displays validation errors for empty fields", async () => {
    const user = userEvent.setup();

    render(<SignInForm />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Please enter a valid email address")).toBeInTheDocument();

    expect(await screen.findByText("Password is required")).toBeInTheDocument();

    expect(loginMock).not.toHaveBeenCalled();
  });

  it("signs in with persistent authentication", async () => {
    loginMock.mockResolvedValueOnce(undefined);

    render(<SignInForm />);

    const user = await fillForm();

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(loginMock).toHaveBeenCalledWith("user@example.com", "Password123", true);

    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
  });

  it("signs in with session authentication when remember me is disabled", async () => {
    loginMock.mockResolvedValueOnce(undefined);

    render(<SignInForm />);

    const user = await fillForm();

    await user.click(screen.getByRole("checkbox", { name: "Remember me" }));

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(loginMock).toHaveBeenCalledWith("user@example.com", "Password123", false);

    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
  });

  it.each([
    ["auth/invalid-credential", "Invalid email or password."],
    ["auth/user-not-found", "Invalid email or password."],
    ["auth/wrong-password", "Invalid email or password."],
    ["auth/too-many-requests", "Too many attempts. Please try again later."],
    ["auth/network-request-failed", "Network error. Check your connection."],
    ["auth/internal-error", "Unable to sign in. Please try again."],
  ])("handles Firebase error %s", async (code, message) => {
    loginMock.mockRejectedValueOnce(new FirebaseError(code, "Authentication failed"));

    render(<SignInForm />);

    const user = await fillForm();

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText(message)).toBeInTheDocument();

    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("displays an error when authentication fails", async () => {
    loginMock.mockRejectedValueOnce(new Error("Authentication failed"));

    render(<SignInForm />);

    const user = await fillForm();

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Unable to sign in. Please try again.")).toBeInTheDocument();

    expect(replaceMock).not.toHaveBeenCalled();
  });
});
