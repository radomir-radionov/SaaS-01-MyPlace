import { describe, expect, test } from "vitest";

import { getClientIp } from "@/shared/lib/abuse/client-ip";

describe("getClientIp", () => {
  test("reads the first forwarded IP", () => {
    const request = new Request("https://myplace.test/api/auth/sign-up", {
      headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
    });
    expect(getClientIp(request)).toBe("203.0.113.1");
  });

  test("falls back to x-real-ip", () => {
    const request = new Request("https://myplace.test/api/auth/sign-up", {
      headers: { "x-real-ip": "198.51.100.4" },
    });
    expect(getClientIp(request)).toBe("198.51.100.4");
  });

  test("returns unknown when no proxy headers exist", () => {
    const request = new Request("https://myplace.test/api/auth/sign-up");
    expect(getClientIp(request)).toBe("unknown");
  });
});
