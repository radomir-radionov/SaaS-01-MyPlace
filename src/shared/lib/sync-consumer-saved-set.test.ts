import { describe, expect, it } from "vitest";

import {
  mergeConsumerKeySets,
  setsEqualStrings,
} from "@/shared/lib/sync-consumer-saved-set";

describe("mergeConsumerKeySets", () => {
  it("keeps local order and appends remote-only keys", () => {
    expect(
      mergeConsumerKeySets({
        localKeys: ["b", "a"],
        remoteKeys: ["a", "c"],
        preserveLocalOrder: true,
      }),
    ).toEqual(["b", "a", "c"]);
  });

  it("returns remote keys when not preserving local order", () => {
    expect(
      mergeConsumerKeySets({
        localKeys: ["b", "a"],
        remoteKeys: ["a", "c"],
        preserveLocalOrder: false,
      }),
    ).toEqual(["a", "c"]);
  });
});

describe("setsEqualStrings", () => {
  it("ignores order", () => {
    expect(setsEqualStrings(["a", "b"], ["b", "a"])).toBe(true);
  });

  it("detects missing values", () => {
    expect(setsEqualStrings(["a", "b"], ["a"])).toBe(false);
  });
});
