import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";

import { ForgotPasswordForm } from "./forgot-password-form";

const { resetPasswordMock } = vi.hoisted(() => ({
  resetPasswordMock: vi.fn(),
}));

vi.mock("@/lib/firebase/auth.service", () => ({
  authService: {
    resetPassword: resetPasswordMock,
  },
}));

async function submitForm(email = "user@example.com") {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Email address"), email);

  await user.click(screen.getByRole("button", { name: "Send reset link" }));
}

describe("ForgotPasswordForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("renders the password reset form", () => {
    render(<ForgotPasswordForm />);

    expect(screen.getByRole("heading", { name: "Forgot password?" })).toBeInTheDocument();

    expect(screen.getByLabelText("Email address")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Send reset link" })).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute(
      "href",
      "/signin",
    );
  });

  it("validates an empty email address", async () => {
    const user = userEvent.setup();

    render(<ForgotPasswordForm />);

    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByText("Please enter a valid email address")).toBeInTheDocument();

    expect(resetPasswordMock).not.toHaveBeenCalled();
  });

  it("validates an invalid email address", async () => {
    render(<ForgotPasswordForm />);

    await submitForm("invalid-email");

    expect(await screen.findByText("Please enter a valid email address")).toBeInTheDocument();

    expect(resetPasswordMock).not.toHaveBeenCalled();
  });

  it("requests a password reset email", async () => {
    resetPasswordMock.mockResolvedValueOnce(undefined);

    render(<ForgotPasswordForm />);

    await submitForm();

    expect(resetPasswordMock).toHaveBeenCalledWith("user@example.com");

    expect(
      await screen.findByRole("heading", {
        name: "Check your email",
      }),
    ).toBeInTheDocument();
  });

  it("does not disclose whether the account exists", async () => {
    resetPasswordMock.mockRejectedValueOnce(
      new FirebaseError("auth/user-not-found", "User not found"),
    );

    render(<ForgotPasswordForm />);

    await submitForm();

    expect(
      await screen.findByRole("heading", {
        name: "Check your email",
      }),
    ).toBeInTheDocument();
  });

  it.each([
    ["auth/too-many-requests", "Too many attempts. Please try again later."],
    ["auth/network-request-failed", "Network error. Check your connection."],
    ["auth/internal-error", "Unable to reset password. Please try again."],
  ])("handles Firebase error %s", async (code, message) => {
    resetPasswordMock.mockRejectedValueOnce(new FirebaseError(code, "Password reset failed"));

    render(<ForgotPasswordForm />);

    await submitForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });

  it("handles unexpected errors", async () => {
    resetPasswordMock.mockRejectedValueOnce(new Error("Unexpected error"));

    render(<ForgotPasswordForm />);

    await submitForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to reset password. Please try again.",
    );
  });
});
