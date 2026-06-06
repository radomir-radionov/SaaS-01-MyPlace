import { describe, expect, test } from "vitest";

import {
  createConversationBodySchema,
  sendMessageBodySchema,
} from "@/domains/chat/schemas";

describe("chat schemas", () => {
  test("createConversationBodySchema requires positive businessId", () => {
    expect(
      createConversationBodySchema.safeParse({ businessId: 1 }).success,
    ).toBe(true);
    expect(
      createConversationBodySchema.safeParse({ businessId: 0 }).success,
    ).toBe(false);
    expect(
      createConversationBodySchema.safeParse({ businessId: -1 }).success,
    ).toBe(false);
  });

  test("sendMessageBodySchema trims and caps body", () => {
    expect(sendMessageBodySchema.safeParse({ body: "Hello" }).success).toBe(true);
    expect(
      sendMessageBodySchema.safeParse({ body: "x".repeat(2001) }).success,
    ).toBe(false);
  });
});
