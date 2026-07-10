import { afterEach, describe, expect, test } from "vitest";

import type { ConversationThread } from "@/domains/chat/schemas";
import {
  applyLocalConversationReadState,
  clearLocalConversationReadAcknowledgements,
  countUnreadConversations,
  rememberConversationReadAcknowledgement,
} from "@/domains/chat/queries";

function thread(
  overrides: Partial<ConversationThread> &
    Pick<ConversationThread, "id" | "hasUnread">,
): ConversationThread {
  return {
    businessId: 1,
    clientUserId: "client",
    ownerUserId: "owner",
    createdAt: "2026-07-10T12:00:00.000Z",
    updatedAt: "2026-07-10T12:00:00.000Z",
    business: {
      id: 1,
      slug: "demo",
      name: "Demo",
      logo: null,
    },
    requestedItem: null,
    peer: null,
    lastMessage: {
      id: 10,
      body: "hi",
      imageUrl: null,
      senderUserId: "owner",
      createdAt: "2026-07-10T12:00:00.000Z",
    },
    isLastMessageReadByPeer: false,
    ...overrides,
  };
}

describe("local conversation read acknowledgements", () => {
  afterEach(() => {
    clearLocalConversationReadAcknowledgements();
  });

  test("stale unread poll is suppressed after acknowledging the same last message", () => {
    rememberConversationReadAcknowledgement("c1", 10);

    const threads = applyLocalConversationReadState([
      thread({ id: "c1", hasUnread: true }),
    ]);

    expect(threads[0]?.hasUnread).toBe(false);
    expect(countUnreadConversations(threads)).toBe(0);
  });

  test("newer unread last message still counts after an older acknowledgement", () => {
    rememberConversationReadAcknowledgement("c1", 10);

    const threads = applyLocalConversationReadState([
      thread({
        id: "c1",
        hasUnread: true,
        lastMessage: {
          id: 11,
          body: "new",
          imageUrl: null,
          senderUserId: "owner",
          createdAt: "2026-07-10T12:01:00.000Z",
        },
      }),
    ]);

    expect(threads[0]?.hasUnread).toBe(true);
    expect(countUnreadConversations(threads)).toBe(1);
  });

  test("optimistic negative message ids do not create a watermark", () => {
    rememberConversationReadAcknowledgement("c1", -1);

    const threads = applyLocalConversationReadState([
      thread({ id: "c1", hasUnread: true }),
    ]);

    expect(threads[0]?.hasUnread).toBe(true);
  });
});
