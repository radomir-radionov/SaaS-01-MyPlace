import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: vi.fn(),
    set: vi.fn(),
  }),
}));

import {
  createHumanSessionToken,
  verifyHumanSessionToken,
} from "@/shared/lib/abuse/human-session";

describe("human-session", () => {
  beforeEach(() => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("creates a token that verifies for the same IP", () => {
    const now = 1_700_000_000_000;
    const token = createHumanSessionToken("203.0.113.10", now);
    expect(verifyHumanSessionToken(token, "203.0.113.10", now + 1_000)).toBe(
      true,
    );
  });

  test("rejects a token for a different IP", () => {
    const now = 1_700_000_000_000;
    const token = createHumanSessionToken("203.0.113.10", now);
    expect(verifyHumanSessionToken(token, "198.51.100.1", now + 1_000)).toBe(
      false,
    );
  });

  test("rejects an expired token", () => {
    const now = 1_700_000_000_000;
    const token = createHumanSessionToken("203.0.113.10", now);
    expect(
      verifyHumanSessionToken(token, "203.0.113.10", now + 13 * 60 * 60 * 1_000),
    ).toBe(false);
  });

  test("rejects a tampered token", () => {
    const now = 1_700_000_000_000;
    const token = createHumanSessionToken("203.0.113.10", now);
    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(verifyHumanSessionToken(tampered, "203.0.113.10", now + 1_000)).toBe(
      false,
    );
  });
});
