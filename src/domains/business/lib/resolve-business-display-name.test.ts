import { describe, expect, it } from "vitest";

import { resolveBusinessDisplayName } from "@/domains/business/lib/resolve-business-display-name";

describe("resolveBusinessDisplayName", () => {
  it("returns localized demo names by locale", () => {
    expect(
      resolveBusinessDisplayName(
        { name: "Demo Salon", slug: "demo-salon" },
        "ru",
      ),
    ).toBe("Демо-салон");
    expect(
      resolveBusinessDisplayName(
        { name: "Demo Salon", slug: "demo-salon" },
        "en",
      ),
    ).toBe("Demo Salon");
  });

  it("returns the stored name for user-created pages", () => {
    expect(
      resolveBusinessDisplayName(
        { name: "Maria Nails", slug: "maria-nails" },
        "ru",
      ),
    ).toBe("Maria Nails");
  });
});
