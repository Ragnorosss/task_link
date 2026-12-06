import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FirebaseError } from "firebase/app";

import { VerifyEmailForm } from "./verify-email-form";

const {
  useAuthMock,
  replaceMock,
  sendVerificationEmailMock,
  checkEmailVerificationMock,
  logoutMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  replaceMock: vi.fn(),
  sendVerificationEmailMock: vi.fn(),
  checkEmailVerificationMock: vi.fn(),
  logoutMock: vi.fn(),
}));

vi.mock("@/providers/auth.provider", () => ({
  useAuth: useAuthMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
  }),
}));

vi.mock("@/lib/firebase/auth.service", () => ({
  authService: {
    sendVerificationEmail: sendVerificationEmailMock,
    checkEmailVerification: checkEmailVerificationMock,
    logout: logoutMock,
  },
}));

const unverifiedUser = {
  uid: "user-123",
  email: "user@example.com",
  emailVerified: false,
};

describe("VerifyEmailForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    useAuthMock.mockReturnValue({
      user: unverifiedUser,
      isLoading: false,
    });

    sendVerificationEmailMock.mockResolvedValue(undefined);
    checkEmailVerificationMock.mockResolvedValue(false);
    logoutMock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the verification form", () => {
    render(<VerifyEmailForm />);

    expect(screen.getByRole("heading", { name: "Verify your email" })).toBeInTheDocument();

    expect(screen.getByText("user@example.com")).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "I've verified my email",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Send verification email",
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
  });

  it("displays a loading indicator", () => {
    useAuthMock.mockReturnValue({
      user: null,
      isLoading: true,
    });

    render(<VerifyEmailForm />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated users to sign in", async () => {
    useAuthMock.mockReturnValue({
      user: null,
      isLoading: false,
    });

    render(<VerifyEmailForm />);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/signin");
    });
  });

  it("redirects already verified users to the dashboard", async () => {
    useAuthMock.mockReturnValue({
      user: {
        ...unverifiedUser,
        emailVerified: true,
      },
      isLoading: false,
    });

    render(<VerifyEmailForm />);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("sends a verification email", async () => {
    const user = userEvent.setup();

    render(<VerifyEmailForm />);

    await user.click(
      screen.getByRole("button", {
        name: "Send verification email",
      }),
    );

    expect(sendVerificationEmailMock).toHaveBeenCalledOnce();

    expect(
      await screen.findByText("Verification email sent. Check your inbox."),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /^Send again in \d+s$/,
      }),
    ).toBeDisabled();
  });

  it("counts down the resend cooldown", async () => {
    vi.useFakeTimers();

    render(<VerifyEmailForm />);

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", {
          name: "Send verification email",
        }),
      );
    });

    expect(
      screen.getByRole("button", {
        name: "Send again in 60s",
      }),
    ).toBeDisabled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(
      screen.getByRole("button", {
        name: "Send again in 59s",
      }),
    ).toBeDisabled();
  });

  it("handles rate limiting", async () => {
    const user = userEvent.setup();

    sendVerificationEmailMock.mockRejectedValueOnce(
      new FirebaseError("auth/too-many-requests", "Too many requests"),
    );

    render(<VerifyEmailForm />);

    await user.click(
      screen.getByRole("button", {
        name: "Send verification email",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many requests. Please try again later.",
    );

    expect(
      screen.getByRole("button", {
        name: /^Send again in \d+s$/,
      }),
    ).toBeDisabled();
  });

  it("handles email delivery errors", async () => {
    const user = userEvent.setup();

    sendVerificationEmailMock.mockRejectedValueOnce(new Error("Email delivery failed"));

    render(<VerifyEmailForm />);

    await user.click(
      screen.getByRole("button", {
        name: "Send verification email",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to send verification email.",
    );
  });

  it("displays an error when the email is not verified", async () => {
    const user = userEvent.setup();

    render(<VerifyEmailForm />);

    await user.click(
      screen.getByRole("button", {
        name: "I've verified my email",
      }),
    );

    expect(checkEmailVerificationMock).toHaveBeenCalledOnce();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your email address has not been verified yet.",
    );
  });

  it("handles verification check errors", async () => {
    const user = userEvent.setup();

    checkEmailVerificationMock.mockRejectedValueOnce(new Error("Verification check failed"));

    render(<VerifyEmailForm />);

    await user.click(
      screen.getByRole("button", {
        name: "I've verified my email",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to check verification status.",
    );
  });

  it("signs out the current user", async () => {
    const user = userEvent.setup();

    render(<VerifyEmailForm />);

    await user.click(
      screen.getByRole("button", {
        name: "Sign out",
      }),
    );

    expect(logoutMock).toHaveBeenCalledOnce();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/signin");
    });
  });

  it("handles sign-out errors", async () => {
    const user = userEvent.setup();

    logoutMock.mockRejectedValueOnce(new Error("Sign out failed"));

    render(<VerifyEmailForm />);

    await user.click(
      screen.getByRole("button", {
        name: "Sign out",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to sign out. Please try again.",
    );

    expect(replaceMock).not.toHaveBeenCalled();
  });
});
