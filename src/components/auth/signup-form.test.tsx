import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";

import { SignUpForm } from "./signup-form";

const { registerMock, replaceMock } = vi.hoisted(() => ({
  registerMock: vi.fn(),
  replaceMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
  }),
}));

vi.mock("@/lib/firebase/auth.service", () => ({
  authService: {
    register: registerMock,
  },
}));

interface FillFormOptions {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

async function fillForm({
  email = "user@example.com",
  password = "Password123",
  confirmPassword = password,
}: FillFormOptions = {}) {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Email address"), email);

  await user.type(screen.getByLabelText("Password", { exact: true }), password);

  await user.type(screen.getByLabelText("Confirm password"), confirmPassword);

  return user;
}

describe("SignUpForm", () => {
  it("renders the registration form", () => {
    render(<SignUpForm />);

    expect(
      screen.getByRole("heading", {
        name: "Create your account",
      }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Email address")).toBeInTheDocument();

    expect(screen.getByLabelText("Password", { exact: true })).toBeInTheDocument();

    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Create account",
      }),
    ).toBeInTheDocument();
  });

  it("rejects an invalid email", async () => {
    render(<SignUpForm />);

    const user = await fillForm({
      email: "invalid-email",
    });

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      }),
    );

    expect(await screen.findByText("Please enter a valid email address")).toBeInTheDocument();

    expect(registerMock).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords", async () => {
    render(<SignUpForm />);

    const user = await fillForm({
      confirmPassword: "DifferentPassword123",
    });

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      }),
    );

    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();

    expect(registerMock).not.toHaveBeenCalled();
  });

  it("registers a user and redirects to the dashboard", async () => {
    registerMock.mockResolvedValueOnce(undefined);

    render(<SignUpForm />);

    const user = await fillForm();

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      }),
    );

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith("user@example.com", "Password123");

      expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("handles an existing email address", async () => {
    registerMock.mockRejectedValueOnce(
      new FirebaseError("auth/email-already-in-use", "Email already exists"),
    );

    render(<SignUpForm />);

    const user = await fillForm();

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      }),
    );

    expect(
      await screen.findByText("An account with this email already exists."),
    ).toBeInTheDocument();

    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("handles unexpected registration errors", async () => {
    registerMock.mockRejectedValueOnce(new Error("Registration failed"));

    render(<SignUpForm />);

    const user = await fillForm();

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      }),
    );

    expect(
      await screen.findByText("Unable to create your account. Please try again."),
    ).toBeInTheDocument();

    expect(replaceMock).not.toHaveBeenCalled();
  });
});
