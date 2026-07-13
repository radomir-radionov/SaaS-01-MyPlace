import { describe, expect, test } from "vitest";

import { isMessageReadByPeer } from "@/domains/chat/lib/is-message-read-by-peer";

describe("isMessageReadByPeer", () => {
  test("optimistic negative ids are never treated as read", () => {
    expect(isMessageReadByPeer({ id: -Date.now() }, 42)).toBe(false);
    expect(isMessageReadByPeer({ id: -1 }, null)).toBe(false);
  });

  test("persisted ids use peer last-read watermark", () => {
    expect(isMessageReadByPeer({ id: 10 }, 10)).toBe(true);
    expect(isMessageReadByPeer({ id: 11 }, 10)).toBe(false);
    expect(isMessageReadByPeer({ id: 9 }, null)).toBe(false);
  });
});
