import { vi } from "vitest";

import type { UserRole } from "@/domains/auth/schemas/user-profile";

export const sessionMocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
  isBusinessOwnedByUser: vi.fn(),
  isBusinessPageActive: vi.fn(),
}));

export function profileFor(role: UserRole) {
  return {
    userId: "user-1",
    role,
    subscriptionTier: "free" as const,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

export function sessionUser(id = "user-1") {
  return {
    id,
    email: "user@example.com",
    user_metadata: { account_kind: "client" },
    app_metadata: {},
  };
}

export function setupSessionMocks(role: UserRole | null = "client") {
  if (role === null) {
    sessionMocks.getSessionUser.mockResolvedValue(null);
    return;
  }
  sessionMocks.getSessionUser.mockResolvedValue(sessionUser());
  sessionMocks.readRoleFromUserMetadata.mockReturnValue(role);
  sessionMocks.getOrCreateUserProfile.mockResolvedValue(profileFor(role));
  sessionMocks.isBusinessOwnedByUser.mockResolvedValue(true);
  sessionMocks.isBusinessPageActive.mockResolvedValue(true);
}

export function mockAuthAccessHelpers() {
  vi.mock("@/domains/auth/server/get-session-user", () => ({
    getSessionUser: sessionMocks.getSessionUser,
  }));
  vi.mock("@/domains/auth/server/user-profile", () => ({
    getOrCreateUserProfile: sessionMocks.getOrCreateUserProfile,
    readRoleFromUserMetadata: sessionMocks.readRoleFromUserMetadata,
  }));
  vi.mock("@/domains/business/server/ownership", () => ({
    isBusinessOwnedByUser: sessionMocks.isBusinessOwnedByUser,
  }));
  vi.mock("@/domains/business/server/page-active", () => ({
    isBusinessPageActive: sessionMocks.isBusinessPageActive,
  }));
}
