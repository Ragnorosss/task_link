import { describe, expect, it, vi } from "vitest";
import { Timestamp } from "firebase/firestore";

import {
  getInvitationStatus,
  isInvitationActive,
  getInvitationExpiresAtMillis,
  INVITATION_TTL_MS,
} from "./workspace-invitation.utils";

import type { WorkspaceInvitationStatus } from "@/types/workspace-invitation";

const NOW = 1760000000000;

function createInvitation(
  status: WorkspaceInvitationStatus = "pending",
  expiresAt = NOW + INVITATION_TTL_MS,
) {
  return {
    status,
    expiresAt: Timestamp.fromMillis(expiresAt),
  };
}

describe("Workspace invitation utilities", () => {
  it("uses a seven-day expiration period", () => {
    expect(INVITATION_TTL_MS).toBe(604800000);
  });

  it("returns pending for an active invitation", () => {
    expect(getInvitationStatus(createInvitation(), NOW)).toBe("pending");
  });

  it("returns expired after expiration", () => {
    expect(getInvitationStatus(createInvitation("pending", NOW - 1), NOW)).toBe("expired");
  });

  it("expires exactly at the expiration timestamp", () => {
    expect(getInvitationStatus(createInvitation("pending", NOW), NOW)).toBe("expired");
  });

  it("preserves accepted status after expiration", () => {
    expect(getInvitationStatus(createInvitation("accepted", NOW - 1), NOW)).toBe("accepted");
  });

  it("preserves revoked status after expiration", () => {
    expect(getInvitationStatus(createInvitation("revoked", NOW - 1), NOW)).toBe("revoked");
  });

  it("recognizes active invitations", () => {
    expect(isInvitationActive(createInvitation(), NOW)).toBe(true);
  });

  it.each(["accepted", "revoked"] as const)("rejects %s invitations as inactive", (status) => {
    expect(isInvitationActive(createInvitation(status), NOW)).toBe(false);
  });

  it("rejects expired invitations as inactive", () => {
    expect(isInvitationActive(createInvitation("pending", NOW - 1), NOW)).toBe(false);
  });
});
describe("getInvitationExpiresAtMillis", () => {
  const NOW = 1_800_000_000_000;

  it("calculates expiration with a one-minute safety margin", () => {
    expect(getInvitationExpiresAtMillis(NOW)).toBe(NOW + 604_740_000);
  });

  it("uses the current timestamp by default", () => {
    const spy = vi.spyOn(Date, "now").mockReturnValue(NOW);

    try {
      expect(getInvitationExpiresAtMillis()).toBe(getInvitationExpiresAtMillis(NOW));
    } finally {
      spy.mockRestore();
    }
  });

  it("keeps the expiration within the seven-day limit", () => {
    const expiresAt = getInvitationExpiresAtMillis(NOW);

    expect(expiresAt).toBeGreaterThan(NOW);

    expect(expiresAt).toBeLessThan(NOW + 604_800_000);
  });
});
