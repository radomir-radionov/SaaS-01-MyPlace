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

import { enforceConsumerSyncRateLimits } from "@/shared/lib/abuse/consumer-abuse-guards";

describe("consumer-abuse-guards", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  test("skips rate limits in non-production by default", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CONSUMER_RATE_LIMIT_ENABLED", undefined);
    const res = await enforceConsumerSyncRateLimits(
      new Request("http://localhost"),
      "user-1",
    );
    expect(res).toBeNull();
    expect(enforceRateLimitsMock).not.toHaveBeenCalled();
  });

  test("enforces when CONSUMER_RATE_LIMIT_ENABLED=true", async () => {
    vi.stubEnv("CONSUMER_RATE_LIMIT_ENABLED", "true");
    enforceRateLimitsMock.mockResolvedValue(true);
    const res = await enforceConsumerSyncRateLimits(
      new Request("http://localhost"),
      "user-1",
    );
    expect(res).toBeNull();
    expect(enforceRateLimitsMock).toHaveBeenCalled();
  });

  test("returns 429 when sync limits are exceeded", async () => {
    vi.stubEnv("CONSUMER_RATE_LIMIT_ENABLED", "true");
    enforceRateLimitsMock.mockResolvedValue(false);
    const res = await enforceConsumerSyncRateLimits(
      new Request("http://localhost"),
      "user-1",
    );
    expect(res?.status).toBe(429);
  });
});
