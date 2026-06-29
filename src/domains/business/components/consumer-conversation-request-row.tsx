"use client";

import { useTranslations } from "next-intl";
import {
  RequestDeliveryIndicator,
  RequestUnreadBadge,
  type RequestDeliveryState,
} from "@/domains/business/components/request-status-badge";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  REQUEST_ROW_THUMBNAIL_SIZE_PX,
  REQUEST_ROW_THUMBNAIL_SIZES,
} from "@/domains/business/lib/request-row-thumbnail-image";
import type { ConversationThread } from "@/domains/chat/schemas";
import { cn } from "@/shared/lib/utils";

export type ConsumerConversationRequestRowProps = Readonly<{
  thread: ConversationThread;
  isOwnerViewer: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  deliveryState?: RequestDeliveryState;
  deliverySentLabel?: string;
  deliveryReadLabel?: string;
  showUnreadBadge?: boolean;
  unreadBadgeLabel?: string;
  photoLabel: string;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
}>;

export function ConsumerConversationRequestRow({
  thread,
  isOwnerViewer,
  isSelected = false,
  onSelect,
  deliveryState = "none",
  deliverySentLabel = "Sent",
  deliveryReadLabel = "Read",
  showUnreadBadge = false,
  unreadBadgeLabel = "1 new message",
  photoLabel,
  priority = false,
  fetchPriority,
  className,
}: ConsumerConversationRequestRowProps) {
  const t = useTranslations("dashboard.consumer.requests");
  const imageUrl = isOwnerViewer
    ? thread.peer?.avatarUrl
    : thread.business.logo;
  const imageFallback = (
    <CatalogMediaPlaceholder variant="business" className="[&_svg]:size-9" />
  );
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
        {imageUrl ? (
          <CatalogImage
            src={imageUrl}
            alt=""
            width={REQUEST_ROW_THUMBNAIL_SIZE_PX}
            height={REQUEST_ROW_THUMBNAIL_SIZE_PX}
            sizes={REQUEST_ROW_THUMBNAIL_SIZES}
            fetchPriority={fetchPriority ?? (priority ? "high" : undefined)}
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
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
        <div className="flex items-end justify-between gap-2">
          <p className="line-clamp-2 min-w-0 flex-1 text-xs leading-snug text-muted-foreground">
            {preview}
          </p>
          {deliveryState !== "none" ? (
            <RequestDeliveryIndicator
              state={deliveryState}
              sentLabel={deliverySentLabel}
              readLabel={deliveryReadLabel}
              className="shrink-0"
            />
          ) : null}
        </div>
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
      {showUnreadBadge ? (
        <RequestUnreadBadge
          className="pointer-events-none absolute bottom-3 right-3 z-20"
          ariaLabel={unreadBadgeLabel}
        />
      ) : null}
    </div>
  );
}
