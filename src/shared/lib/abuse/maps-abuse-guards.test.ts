import { afterEach, describe, expect, test, vi } from "vitest";

const { enforceRateLimitsMock } = vi.hoisted(() => ({
  enforceRateLimitsMock: vi.fn(),
}));

vi.mock("@/shared/lib/abuse/rate-limit", () => ({
  enforceRateLimits: enforceRateLimitsMock,
}));

vi.mock("@/shared/lib/abuse/client-ip", () => ({
  getClientIp: () => "127.0.0.1",
}));

import {
  enforceMapsGeocodeRateLimits,
  enforceMapsStaticRateLimits,
} from "@/shared/lib/abuse/maps-abuse-guards";

describe("maps-abuse-guards", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  test("skips rate limits in non-production by default", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("MAPS_RATE_LIMIT_ENABLED", undefined);
    const res = await enforceMapsGeocodeRateLimits(
      new Request("http://localhost"),
    );
    expect(res).toBeNull();
    expect(enforceRateLimitsMock).not.toHaveBeenCalled();
  });

  test("enforces when MAPS_RATE_LIMIT_ENABLED=true", async () => {
    vi.stubEnv("MAPS_RATE_LIMIT_ENABLED", "true");
    enforceRateLimitsMock.mockResolvedValue(true);
    const res = await enforceMapsGeocodeRateLimits(
      new Request("http://localhost"),
    );
    expect(res).toBeNull();
    expect(enforceRateLimitsMock).toHaveBeenCalled();
  });

  test("returns 429 when geocode limits are exceeded", async () => {
    vi.stubEnv("MAPS_RATE_LIMIT_ENABLED", "true");
    enforceRateLimitsMock.mockResolvedValue(false);
    const res = await enforceMapsGeocodeRateLimits(
      new Request("http://localhost"),
    );
    expect(res?.status).toBe(429);
  });

  test("returns 429 when static limits are exceeded", async () => {
    vi.stubEnv("MAPS_RATE_LIMIT_ENABLED", "true");
    enforceRateLimitsMock.mockResolvedValue(false);
    const res = await enforceMapsStaticRateLimits(
      new Request("http://localhost"),
    );
    expect(res?.status).toBe(429);
  });
});
