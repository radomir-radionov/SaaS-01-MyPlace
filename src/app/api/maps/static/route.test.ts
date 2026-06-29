import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  renderStaticMapPreview: vi.fn(),
}));

vi.mock("@/domains/business/server/map-static-preview", () => ({
  renderStaticMapPreview: mocks.renderStaticMapPreview,
}));

import { GET } from "./route";

describe("GET /api/maps/static", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.renderStaticMapPreview.mockResolvedValue({
      buffer: new Uint8Array([137, 80, 78, 71]),
      provider: "osm",
    });
  });

  test("returns 502 when preview unavailable", async () => {
    mocks.renderStaticMapPreview.mockResolvedValue(null);
    const response = await GET(
      new Request("https://myplace.test/api/maps/static?lat=40.7&lon=-74"),
    );
    expect(response.status).toBe(502);
  });

  test("returns png image", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/maps/static?lat=40.7&lon=-74"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  test("returns 400 for invalid map query", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/maps/static?lat=999&lon=-74"),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when preview render fails", async () => {
    mocks.renderStaticMapPreview.mockRejectedValue(new Error("render failed"));
    const response = await GET(
      new Request("https://myplace.test/api/maps/static?lat=40.7&lon=-74"),
    );
    expect(response.status).toBe(500);
  });
});
