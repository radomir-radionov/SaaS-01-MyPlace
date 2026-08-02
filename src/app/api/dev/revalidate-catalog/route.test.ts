import { afterEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  revalidateHomePages: vi.fn(),
}));

vi.mock("@/shared/lib/revalidation/public-catalog", () => ({
  revalidateHomePages: mocks.revalidateHomePages,
}));

import { POST } from "./route";

describe("POST /api/dev/revalidate-catalog", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  test("returns 404 outside development", async () => {
    vi.stubEnv("NODE_ENV", "test");

    const response = await POST();

    expect(response.status).toBe(404);
    expect(mocks.revalidateHomePages).not.toHaveBeenCalled();
  });

  test("revalidates catalog home pages in development", async () => {
    vi.stubEnv("NODE_ENV", "development");

    const response = await POST();

    expect(response.status).toBe(200);
    expect(mocks.revalidateHomePages).toHaveBeenCalled();
  });
});
