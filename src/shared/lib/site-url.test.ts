import { describe, expect, it } from "vitest";

import { getSiteUrl, joinSitePath } from "@/shared/lib/site-url";

describe("joinSitePath", () => {
  it("adds a trailing slash for the site root", () => {
    expect(joinSitePath("https://example.com", "/")).toBe("https://example.com/");
    expect(joinSitePath("https://example.com/", "/")).toBe("https://example.com/");
  });

  it("keeps nested paths unchanged", () => {
    expect(joinSitePath("https://example.com", "/ru")).toBe(
      "https://example.com/ru",
    );
    expect(joinSitePath("https://example.com", "/business/demo-salon")).toBe(
      "https://example.com/business/demo-salon",
    );
  });
});

describe("getSiteUrl", () => {
  it("falls back to localhost:3000 when unset", () => {
    const previous = process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_URL;

    expect(getSiteUrl()).toBe("http://localhost:3000");

    if (previous === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = previous;
    }
  });
});
