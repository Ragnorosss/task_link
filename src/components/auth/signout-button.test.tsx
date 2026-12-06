import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SignOutButton } from "./signout-button";

const { logoutMock } = vi.hoisted(() => ({
  logoutMock: vi.fn(),
}));

vi.mock("@/lib/firebase/auth.service", () => ({
  authService: {
    logout: logoutMock,
  },
}));

describe("SignOutButton", () => {
  it("renders the sign-out button", () => {
    render(<SignOutButton />);

    expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
  });

  it("calls the logout service when clicked", async () => {
    const user = userEvent.setup();

    logoutMock.mockResolvedValueOnce(undefined);

    render(<SignOutButton />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it("disables the button while signing out", async () => {
    const user = userEvent.setup();

    let resolveLogout!: () => void;

    logoutMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveLogout = resolve;
      }),
    );

    render(<SignOutButton />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(screen.getByRole("button", { name: "Signing out..." })).toBeDisabled();

    resolveLogout();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
    });
  });

  it("displays an error when signing out fails", async () => {
    const user = userEvent.setup();

    logoutMock.mockRejectedValueOnce(new Error("Logout failed"));

    render(<SignOutButton />);

    await user.click(screen.getByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to sign out. Please try again.",
    );

    expect(screen.getByRole("button", { name: "Sign out" })).toBeEnabled();
  });
});
