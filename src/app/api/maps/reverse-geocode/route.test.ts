import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  reverseGeocodeCoordinates: vi.fn(),
}));

vi.mock("@/domains/business/server/maps-geocode", () => ({
  reverseGeocodeCoordinates: mocks.reverseGeocodeCoordinates,
}));

import { GET } from "./route";

describe("GET /api/maps/reverse-geocode", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.reverseGeocodeCoordinates.mockResolvedValue({
      label: "New York, NY",
    });
  });

  test("returns 404 when location not found", async () => {
    mocks.reverseGeocodeCoordinates.mockResolvedValue(null);
    const response = await GET(
      new Request("https://myplace.test/api/maps/reverse-geocode?lat=0&lon=0"),
    );
    expect(response.status).toBe(404);
  });

  test("returns location label", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/maps/reverse-geocode?lat=40.7&lon=-74"),
    );
    expect(response.status).toBe(200);
    expect(mocks.reverseGeocodeCoordinates).toHaveBeenCalled();
  });

  test("returns 400 for invalid coordinates", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/maps/reverse-geocode?lat=bad&lon=-74"),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when reverse geocoding fails", async () => {
    mocks.reverseGeocodeCoordinates.mockRejectedValue(new Error("upstream down"));
    const response = await GET(
      new Request("https://myplace.test/api/maps/reverse-geocode?lat=40.7&lon=-74"),
    );
    expect(response.status).toBe(500);
  });
});
