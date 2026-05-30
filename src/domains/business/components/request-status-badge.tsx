import type { ConversationMessage, ConversationThread } from "@/domains/chat/schemas";
import { cn } from "@/shared/lib/utils";

export type RequestStatusKey =
  | "new"
  | "inDiscussion"
  | "waitingBusiness"
  | "waitingClient"
  | "waitingYou";

export type RequestStatusTone = "neutral" | "info" | "attention";

type RequestStatusBadgeProps = Readonly<{
  label: string;
  tone: RequestStatusTone;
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

export function requestStatusTone(status: RequestStatusKey): RequestStatusTone {
  if (status === "waitingYou") return "attention";
  if (status === "waitingBusiness" || status === "waitingClient") return "info";
  return "neutral";
}

export function RequestStatusBadge({
  label,
  tone,
  className,
}: RequestStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none",
        tone === "neutral" && "bg-neutral-100 text-neutral-600",
        tone === "info" && "bg-sky-50 text-sky-700",
        tone === "attention" && "bg-price/10 text-price",
        className,
      )}
    >
      {label}
    </span>
  );
}
