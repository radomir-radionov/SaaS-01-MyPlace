"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  RequestStatusBadge,
  type RequestStatusTone,
} from "@/domains/business/components/request-status-badge";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import type { ConversationThread } from "@/domains/chat/schemas";
import { cn } from "@/shared/lib/utils";

export type ConsumerConversationRequestRowProps = Readonly<{
  thread: ConversationThread;
  isOwnerViewer: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  statusLabel?: string;
  statusTone?: RequestStatusTone;
  photoLabel: string;
  className?: string;
}>;

export function ConsumerConversationRequestRow({
  thread,
  isOwnerViewer,
  isSelected = false,
  onSelect,
  statusLabel,
  statusTone = "neutral",
  photoLabel,
  className,
}: ConsumerConversationRequestRowProps) {
  const t = useTranslations("dashboard.consumer.requests");
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = isOwnerViewer
    ? thread.peer?.avatarUrl
    : thread.business.logo;
  const showImage = Boolean(imageUrl) && !imageFailed;
  const lastMessage = thread.lastMessage;
  const preview =
    lastMessage?.body.trim() ||
    (lastMessage?.imageUrl ? photoLabel : t("noMessagesPreview"));
  const primaryName = isOwnerViewer
    ? (thread.peer?.displayName ?? t("unknownClient"))
    : thread.business.name;
  const secondaryName = isOwnerViewer
    ? thread.business.name
    : (thread.peer?.displayName ?? thread.business.slug);

  const rowContent = (
    <>
      <div className="relative h-full min-h-20 w-20 shrink-0 self-stretch overflow-hidden rounded-lg bg-neutral-100">
        {showImage && imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <CatalogMediaPlaceholder
            variant="business"
            className="[&_svg]:size-9"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate text-sm leading-tight">
          <span className="font-semibold text-foreground">{primaryName}</span>
          {secondaryName ? (
            <>
              <span className="px-1 text-neutral-500">/</span>
              <span className="text-neutral-600">{secondaryName}</span>
            </>
          ) : null}
        </p>
        <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">
          {preview}
        </p>
      </div>
    </>
  );

  return (
    <div
      className={cn(
        "group/request-row relative flex gap-4 rounded-xl border border-border/60 bg-card p-3 shadow-sm transition-[background-color,border-color,box-shadow,transform] duration-200",
        onSelect &&
          "cursor-pointer hover:-translate-y-px hover:border-border hover:bg-muted/40 hover:shadow-md",
        isSelected && "border-foreground/25 bg-muted/80 shadow-md ring-2 ring-foreground/15",
        className,
      )}
    >
      {onSelect ? (
        <div
          role="button"
          tabIndex={0}
          onClick={onSelect}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect();
            }
          }}
          aria-current={isSelected ? "true" : undefined}
          className="flex min-w-0 flex-1 gap-4 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
        >
          {rowContent}
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 gap-4">{rowContent}</div>
      )}
      {statusLabel ? (
        <RequestStatusBadge
          label={statusLabel}
          tone={statusTone}
          className="absolute bottom-3 right-3 z-20"
        />
      ) : null}
    </div>
  );
}
