import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

describe("SignInForm", () => {
  it("renders the sign-in form", () => {
    render(<SignInForm />);

    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();

    expect(screen.getByLabelText("Email address")).toBeInTheDocument();

    expect(screen.getByLabelText("Password")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("displays validation errors for empty fields", async () => {
    const user = userEvent.setup();

    render(<SignInForm />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Please enter a valid email address")).toBeInTheDocument();

    expect(await screen.findByText("Password is required")).toBeInTheDocument();

    expect(loginMock).not.toHaveBeenCalled();
  });

  it("signs in and redirects to the dashboard", async () => {
    const user = userEvent.setup();

    loginMock.mockResolvedValueOnce(undefined);

    render(<SignInForm />);

    await user.type(screen.getByLabelText("Email address"), "user@example.com");

    await user.type(screen.getByLabelText("Password"), "Password123");

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(loginMock).toHaveBeenCalledWith("user@example.com", "Password123");

    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
  });

  it("displays an error when authentication fails", async () => {
    const user = userEvent.setup();

    loginMock.mockRejectedValueOnce(new Error("Authentication failed"));

    render(<SignInForm />);

    await user.type(screen.getByLabelText("Email address"), "user@example.com");

    await user.type(screen.getByLabelText("Password"), "Password123");

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Unable to sign in. Please try again.")).toBeInTheDocument();

    expect(replaceMock).not.toHaveBeenCalled();
  });
});
