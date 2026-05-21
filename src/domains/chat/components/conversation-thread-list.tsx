"use client";

import { cn } from "@/shared/lib/utils";
import type { ConversationThread } from "@/domains/chat/schemas";

export type ConversationThreadListProps = Readonly<{
  threads: ConversationThread[];
  selectedId: string | null;
  currentUserId: string | undefined;
  onSelect: (id: string) => void;
  emptyLabel: string;
  photoLabel: string;
}>;

export function ConversationThreadList({
  threads,
  selectedId,
  currentUserId,
  onSelect,
  emptyLabel,
  photoLabel,
}: ConversationThreadListProps) {
  if (threads.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {threads.map((thread) => {
        const isActive = thread.id === selectedId;
        const lastMessage = thread.lastMessage;
        const preview =
          lastMessage?.body.trim() ||
          (lastMessage?.imageUrl ? photoLabel : "");
        const isOwnLast =
          lastMessage != null &&
          lastMessage.senderUserId === currentUserId;

        return (
          <li key={thread.id}>
            <button
              type="button"
              onClick={() => onSelect(thread.id)}
              className={cn(
                "flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                isActive && "bg-muted",
              )}
            >
              <span
                className={cn(
                  "flex items-center gap-2 font-medium text-foreground",
                  thread.hasUnread && "font-semibold",
                )}
              >
                <span className="min-w-0 flex-1 truncate">
                  {thread.business.name}
                </span>
                {thread.hasUnread ? (
                  <span
                    className="size-2 shrink-0 rounded-full bg-primary"
                    aria-hidden
                  />
                ) : null}
              </span>
              {preview ? (
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {isOwnLast ? `You: ${preview}` : preview}
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
