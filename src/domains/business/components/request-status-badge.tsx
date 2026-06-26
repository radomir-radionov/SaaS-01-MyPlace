import { Check, CheckCheck } from "lucide-react";
import type { ConversationMessage, ConversationThread } from "@/domains/chat/schemas";
import { cn } from "@/shared/lib/utils";

export type RequestStatusKey =
  | "new"
  | "inDiscussion"
  | "waitingBusiness"
  | "waitingClient"
  | "waitingYou";

export type RequestDeliveryState = "none" | "sent" | "read";

type RequestDeliveryIndicatorProps = Readonly<{
  state: RequestDeliveryState;
  sentLabel: string;
  readLabel: string;
  className?: string;
}>;

export function resolveRequestStatusKey(
  thread: ConversationThread | null | undefined,
  currentUserId: string | undefined,
  latestMessage?: Pick<ConversationMessage, "senderUserId"> | null,
): RequestStatusKey {
  const lastMessage = latestMessage ?? thread?.lastMessage ?? null;

  if (!thread || !lastMessage) return "new";
  if (!currentUserId) return "inDiscussion";

  if (lastMessage.senderUserId !== currentUserId) {
    return "waitingYou";
  }

  return currentUserId === thread.ownerUserId
    ? "waitingClient"
    : "waitingBusiness";
}

export function resolveLastMessageDeliveryState(
  thread: ConversationThread | null | undefined,
  currentUserId: string | undefined,
  options?: {
    isLastMessageReadByPeer?: boolean;
  },
): RequestDeliveryState {
  const lastMessage = thread?.lastMessage ?? null;
  if (!thread || !lastMessage || !currentUserId) return "none";
  if (lastMessage.senderUserId !== currentUserId) return "none";

  const isRead = options?.isLastMessageReadByPeer ?? thread.isLastMessageReadByPeer;
  return isRead ? "read" : "sent";
}

export function RequestDeliveryIndicator({
  state,
  sentLabel,
  readLabel,
  className,
}: RequestDeliveryIndicatorProps) {
  if (state === "none") return null;

  const isRead = state === "read";
  const iconClassName = cn(
    "size-3.5 shrink-0",
    isRead ? "text-price" : "text-muted-foreground/55",
  );

  return (
    <span
      className={cn("inline-flex items-center", className)}
      aria-hidden={false}
    >
      {isRead ? (
        <CheckCheck
          className={iconClassName}
          strokeWidth={2.5}
          aria-label={readLabel}
        />
      ) : (
        <Check className={iconClassName} strokeWidth={2.5} aria-label={sentLabel} />
      )}
    </span>
  );
}

type RequestUnreadBadgeProps = Readonly<{
  className?: string;
  ariaLabel?: string;
}>;

export function RequestUnreadBadge({
  className,
  ariaLabel = "1 new message",
}: RequestUnreadBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-[hsl(var(--logo-from))] to-[hsl(var(--logo-to))] px-1.5 text-xs font-bold tabular-nums text-white",
        className,
      )}
      aria-label={ariaLabel}
    >
      +1
    </span>
  );
}
