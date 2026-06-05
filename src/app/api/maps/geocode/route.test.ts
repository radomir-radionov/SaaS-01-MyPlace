import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  geocodeAddress: vi.fn(),
}));

vi.mock("@/domains/business/server/maps-geocode", () => ({
  geocodeAddress: mocks.geocodeAddress,
}));

import { GET } from "./route";

describe("GET /api/maps/geocode", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.geocodeAddress.mockResolvedValue({ lat: 40.7, lon: -74.0 });
  });

  test("requires valid address", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/maps/geocode?address=ab"),
    );
    expect(response.status).toBe(400);
  });

  test("returns coordinates", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/maps/geocode?address=123%20Main%20St"),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { lat: number; lon: number };
    expect(body.lat).toBe(40.7);
  });

  test("returns 404 when address not found", async () => {
    mocks.geocodeAddress.mockResolvedValue(null);
    const response = await GET(
      new Request("https://myplace.test/api/maps/geocode?address=123%20Main%20St"),
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 when geocoding fails", async () => {
    mocks.geocodeAddress.mockRejectedValue(new Error("upstream down"));
    const response = await GET(
      new Request("https://myplace.test/api/maps/geocode?address=123%20Main%20St"),
    );
    expect(response.status).toBe(500);
  });
});
