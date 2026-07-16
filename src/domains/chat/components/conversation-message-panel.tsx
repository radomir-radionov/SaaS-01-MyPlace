"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, CheckCheck, Loader2, MessageCircle, Plus, Send, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { BusinessCatalogueItemDetailDialog } from "@/domains/business/components/business-catalogue-item-detail-dialog";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  ConsumerCatalogItemRow,
  consumerCatalogItemMoreButtonClassName,
} from "@/domains/business/components/consumer-catalog-item-row";
import {
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import {
  resolveLastMessageDeliveryState,
} from "@/domains/business/components/request-status-badge";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";
import {
  acknowledgeConversationRead,
  MESSAGES_POLL_MS,
  syncConversationFromMessage,
  useConversationMessages,
  type ConversationThread,
} from "@/domains/chat/queries";
import { useSendConversationMessage } from "@/domains/chat/mutations";
import type { ConversationMessage } from "@/domains/chat/schemas";
import { ApiError } from "@/domains/chat/queries/api-client";
import { ConversationRequestedItemStrip } from "@/domains/chat/components/conversation-requested-item-strip";
import { ConversationImageLightbox } from "@/domains/chat/components/conversation-image-lightbox";
import { isMessageReadByPeer } from "@/domains/chat/lib/is-message-read-by-peer";
import { ReportUserButton } from "@/domains/marketing/components/report-user-button";
import { useHomeMobileChromeMenu } from "@/domains/marketing/components/home-mobile-chrome-context";
import {
  extForConversationImageMime,
  MAX_CONVERSATION_IMAGE_BYTES,
} from "@/domains/chat/image-constants";

const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp";

function formatMessageTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

type MessageMetaProps = Readonly<{
  message: ConversationMessage;
  isOwn: boolean;
  isRead: boolean;
  locale: string;
  sentLabel: string;
  readLabel: string;
  className?: string;
}>;

function MessageMeta({
  message,
  isOwn,
  isRead,
  locale,
  sentLabel,
  readLabel,
  className,
}: MessageMetaProps) {
  const statusIconClassName = cn(
    "size-3.5 shrink-0",
    isRead ? "text-price" : "text-price/45",
  );

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs leading-none",
        className,
      )}
    >
      <time dateTime={message.createdAt}>
        {formatMessageTime(message.createdAt, locale)}
      </time>
      {isOwn ? (
        isRead ? (
          <CheckCheck
            className={statusIconClassName}
            strokeWidth={2.5}
            aria-label={readLabel}
          />
        ) : (
          <Check className={statusIconClassName} aria-label={sentLabel} />
        )
      ) : null}
    </span>
  );
}

type MessageBubbleProps = Readonly<{
  message: ConversationMessage;
  isOwn: boolean;
  isRead: boolean;
  locale: string;
  sentLabel: string;
  readLabel: string;
  imagePreviewLabel: string;
  onImageClick: (imageUrl: string) => void;
}>;

function MessageBubble({
  message,
  isOwn,
  isRead,
  locale,
  sentLabel,
  readLabel,
  imagePreviewLabel,
  onImageClick,
}: MessageBubbleProps) {
  const hasImage = message.imageUrl != null && message.imageUrl.length > 0;
  const hasText = message.body.trim().length > 0;
  const metaClassName = "text-muted-foreground";

  const meta = (
    <MessageMeta
      message={message}
      isOwn={isOwn}
      isRead={isRead}
      locale={locale}
      sentLabel={sentLabel}
      readLabel={readLabel}
      className={metaClassName}
    />
  );

  return (
    <div
      className={cn(
        "w-fit overflow-hidden rounded-2xl text-sm",
        hasImage
          ? "max-w-[min(100%,220px)] sm:max-w-[min(100%,240px)]"
          : "min-w-[7.5rem] max-w-[min(100%,92%)] sm:max-w-[min(100%,85%)]",
        isOwn
          ? "border border-border/70 bg-background text-foreground shadow-sm"
          : "bg-muted text-foreground",
        hasImage ? "p-1" : "px-3 py-1.5 sm:px-3.5",
      )}
    >
      {hasImage ? (
        <button
          type="button"
          onClick={() => onImageClick(message.imageUrl!)}
          aria-label={imagePreviewLabel}
          className="block w-full cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <CatalogImage
            src={message.imageUrl!}
            alt=""
            width={240}
            height={240}
            className="h-auto max-h-44 w-full object-cover sm:max-h-48"
            fallback={
              <CatalogMediaPlaceholder
                variant="gallery"
                className="min-h-24"
              />
            }
          />
        </button>
      ) : null}

      {hasText ? (
        <div className={cn("relative", hasImage && "px-2 pb-1.5 pt-1")}>
          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
            {message.body}
            {/* Reserves last-line space so absolute meta never overlaps text. */}
            <span
              aria-hidden
              className={cn(
                "inline-block align-bottom",
                isOwn ? "w-[4.75rem]" : "w-[3.25rem]",
              )}
            />
          </p>
          <span className="absolute bottom-0 right-0 leading-none">{meta}</span>
        </div>
      ) : (
        <div
          className={cn(
            "flex justify-end",
            hasImage ? "px-2 pb-1.5 pt-1" : undefined,
          )}
        >
          {meta}
        </div>
      )}
    </div>
  );
}

export type ConversationMessagePanelProps = Readonly<{
  thread: ConversationThread | null;
  currentUserId: string | undefined;
  /** Resolved catalogue entry for the active request in this thread. */
  requestedItem?: CatalogueItem | null;
  headerAction?: ReactNode;
}>;

export function ConversationMessagePanel({
  thread,
  currentUserId,
  requestedItem = null,
  headerAction,
}: ConversationMessagePanelProps) {
  const t = useTranslations("dashboard.consumer.messages");
  const tRequests = useTranslations("dashboard.consumer.requests");
  const tBusiness = useTranslations("business");
  const locale = useLocale();
  const access = useConsumerAccess();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const queryClient = useQueryClient();
  const shellMenuSlot = useHomeMobileChromeMenu();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [itemDetailOpen, setItemDetailOpen] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const formatCategory = useCallback(
    (category: string) =>
      category === UNCATEGORIZED ? tBusiness("otherCategory") : category,
    [tBusiness],
  );

  const handleAddToFavorites = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToFavorites) return;
      if (clientFavorites.isFavorite(entry)) {
        clientFavorites.removeFromFavorites(entry);
        return;
      }
      clientFavorites.addToFavorites(entry);
    },
    [access.canAddToFavorites, clientFavorites],
  );

  const handleAddToRequest = useCallback(
    (entry: CatalogueItem) => {
      if (!access.canAddToRequest) return;
      if (clientRequests.isInRequest(entry)) {
        clientRequests.removeFromRequest(entry);
        toast.success(tBusiness("catalogue.removedFromRequest"));
        return;
      }
      clientRequests.addToRequest(entry);
      toast.success(tBusiness("catalogue.addedToRequest"));
    },
    [access.canAddToRequest, clientRequests, tBusiness],
  );

  const attachmentPreviewUrl = useMemo(() => {
    if (!attachedFile) return null;
    return URL.createObjectURL(attachedFile);
  }, [attachedFile]);

  useEffect(() => {
    if (!attachmentPreviewUrl) return;
    return () => URL.revokeObjectURL(attachmentPreviewUrl);
  }, [attachmentPreviewUrl]);

  const { data, isLoading, isError, error } = useConversationMessages(thread?.id, {
    enabled: thread != null,
    refetchInterval: thread != null ? MESSAGES_POLL_MS : false,
  });

  const latestMessage = data?.messages.at(-1);
  const latestMessageId = latestMessage?.id;

  const lastSyncedReadRef = useRef<number | null>(null);

  useEffect(() => {
    lastSyncedReadRef.current = null;
  }, [thread?.id]);

  useEffect(() => {
    if (!thread?.id) return;
    acknowledgeConversationRead(queryClient, thread.id);
  }, [queryClient, thread?.id]);

  useEffect(() => {
    if (!thread || isLoading || latestMessage == null || latestMessageId == null) {
      return;
    }
    // Re-ack when a stale conversations poll flips hasUnread back on.
    if (lastSyncedReadRef.current === latestMessageId && !thread.hasUnread) {
      return;
    }
    lastSyncedReadRef.current = latestMessageId;
    acknowledgeConversationRead(queryClient, thread.id, latestMessage);
    syncConversationFromMessage(
      queryClient,
      thread.id,
      latestMessage,
      currentUserId,
      { markRead: true },
    );
  }, [
    currentUserId,
    isLoading,
    latestMessage,
    latestMessageId,
    queryClient,
    thread,
  ]);

  const sendMessage = useSendConversationMessage(thread?.id, currentUserId);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length, thread?.id]);

  useEffect(() => {
    if (!thread || !isError) return;
    const isConversationMissing =
      error instanceof ApiError && error.message === "Conversation not found";
    if (!isConversationMissing) return;

    queryClient.setQueryData<ConversationThread[]>(["conversations"], (old) =>
      old?.filter((row) => row.id !== thread.id) ?? old,
    );
    void queryClient.removeQueries({
      queryKey: ["conversation-messages", thread.id],
    });
    void queryClient.removeQueries({
      queryKey: ["open-conversation", thread.businessId],
    });
    void queryClient.invalidateQueries({ queryKey: ["conversations"] });
  }, [error, isError, queryClient, thread]);

  const clearAttachment = useCallback(() => {
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handlePickImage = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      if (!extForConversationImageMime(file.type)) {
        toast.error(t("imageTypeError"));
        event.target.value = "";
        return;
      }

      if (file.size > MAX_CONVERSATION_IMAGE_BYTES) {
        toast.error(t("imageSizeError"));
        event.target.value = "";
        return;
      }

      setAttachedFile(file);
    },
    [t],
  );

  const canSend =
    access.canSendMessage &&
    (draft.trim().length > 0 || attachedFile != null);

  const handleSend = useCallback(() => {
    if (!canSend || !thread || !access.canSendMessage) return;

    sendMessage.mutate(
      {
        body: draft,
        file: attachedFile,
      },
      {
        onSuccess: () => {
          setDraft("");
          clearAttachment();
        },
        onError: () => toast.error(t("sendError")),
      },
    );
  }, [
    access.canSendMessage,
    attachedFile,
    canSend,
    clearAttachment,
    draft,
    sendMessage,
    t,
    thread,
  ]);

  if (!thread) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        {t("selectThread")}
      </div>
    );
  }

  const messages = data?.messages ?? [];
  const peerLastReadMessageId = data?.peerLastReadMessageId ?? null;
  const isLatestOutgoingRead =
    latestMessage != null &&
    latestMessage.senderUserId === currentUserId &&
    isMessageReadByPeer(latestMessage, peerLastReadMessageId);
  const deliveryState = resolveLastMessageDeliveryState(thread, currentUserId, {
    isLastMessageReadByPeer: isLatestOutgoingRead,
  });
  const isOwnerViewer = currentUserId === thread.ownerUserId;
  const headerTitle = isOwnerViewer
    ? (thread.peer?.displayName ?? tRequests("unknownClient"))
    : thread.business.name;
  const headerSubtitle = isOwnerViewer
    ? thread.peer?.handle
      ? `@${thread.peer.handle}`
      : `@${thread.business.slug}`
    : `@${thread.business.slug}`;
  const isMobileChatChrome = headerAction != null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header
        className={cn(
          "border-b border-border/60 bg-card",
          isMobileChatChrome
            ? "sticky top-0 z-30 px-2 py-2 md:static md:border-0 md:px-4 md:py-3"
            : "px-3 py-3 sm:px-4",
        )}
      >
        {isMobileChatChrome ? (
          <div className="flex items-center gap-1 md:hidden">
            {headerAction}
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold text-foreground">
                {headerTitle}
              </h2>
              <p className="truncate text-xs text-muted-foreground">
                {headerSubtitle}
              </p>
            </div>
            {thread.peer?.userId ? (
              <ReportUserButton
                userId={thread.peer.userId}
                conversationId={thread.id}
                iconOnly
              />
            ) : null}
            {shellMenuSlot ? (
              <div className="shrink-0">{shellMenuSlot}</div>
            ) : null}
          </div>
        ) : null}

        <div
          className={cn(
            "flex items-center justify-between gap-3",
            isMobileChatChrome && "hidden md:flex",
          )}
        >
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-heading text-lg font-semibold">
              {headerTitle}
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              {headerSubtitle}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {thread.peer?.userId ? (
              <ReportUserButton
                userId={thread.peer.userId}
                conversationId={thread.id}
              />
            ) : null}
            {headerAction}
          </div>
        </div>
        {requestedItem ? (
          <div
            className={cn(
              isMobileChatChrome ? "mt-1.5" : "mt-3",
              "md:hidden",
            )}
          >
            {isMobileChatChrome ? (
              <ConversationRequestedItemStrip
                entry={requestedItem}
                onOpen={() => setItemDetailOpen(true)}
              />
            ) : (
              <ConsumerCatalogItemRow
                entry={requestedItem}
                isSelected
                deliveryState={deliveryState}
                deliverySentLabel={t("messageSent")}
                deliveryReadLabel={t("messageRead")}
                footerAction={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={consumerCatalogItemMoreButtonClassName}
                    onClick={() => setItemDetailOpen(true)}
                  >
                    {tRequests("viewRequestedItem")}
                  </Button>
                }
              />
            )}
          </div>
        ) : null}
      </header>

      <div className="relative min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4 sm:py-4">
        {isLoading ? (
          <div className="flex flex-col gap-3 py-2" aria-hidden>
            <div className="flex justify-start">
              <Skeleton className="h-16 w-[68%] rounded-2xl" />
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-14 w-[54%] rounded-2xl" />
            </div>
            <div className="flex justify-start">
              <Skeleton className="h-20 w-[74%] rounded-2xl" />
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-12 w-[44%] rounded-2xl" />
            </div>
          </div>
        ) : isError ? (
          <p className="py-8 text-center text-sm text-destructive">
            {t("loadError")}
          </p>
        ) : messages.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <MessageCircle className="size-6 text-muted-foreground/70" aria-hidden />
            <p>{t("emptyThread")}</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {messages.map((message) => {
              const isOwn = message.senderUserId === currentUserId;
              const isRead = isMessageReadByPeer(
                message,
                peerLastReadMessageId,
              );
              return (
                <li
                  key={message.id}
                  className={cn(
                    "flex flex-col gap-1",
                    isOwn ? "items-end" : "items-start",
                  )}
                >
                  <div className={cn("flex", isOwn ? "justify-end" : "justify-start")}>
                    <MessageBubble
                      message={message}
                      isOwn={isOwn}
                      isRead={isRead}
                      locale={locale}
                      sentLabel={t("messageSent")}
                      readLabel={t("messageRead")}
                      imagePreviewLabel={t("imageOnlyPreview")}
                      onImageClick={setLightboxImageUrl}
                    />
                  </div>
                </li>
              );
            })}
            <div ref={bottomRef} />
          </ul>
        )}
      </div>

      <footer className="border-border p-3 sm:p-4">
        <form
          className="mx-auto flex w-full max-w-3xl flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          {attachmentPreviewUrl ? (
            <div className="relative w-fit max-w-[8rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachmentPreviewUrl}
                alt={t("imageOnlyPreview")}
                className="h-20 w-20 rounded-lg border border-border object-cover"
              />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute -right-2 -top-2 size-6 rounded-full"
                onClick={clearAttachment}
                aria-label={t("removeImage")}
              >
                <X className="size-3.5" aria-hidden />
              </Button>
            </div>
          ) : null}

          <div className="flex items-center gap-1 rounded-full border border-border bg-background px-2 py-1.5 shadow-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              className="sr-only"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              onClick={handlePickImage}
              disabled={sendMessage.isPending}
              aria-label={t("attachImage")}
            >
              <Plus className="size-5" strokeWidth={2} aria-hidden />
            </Button>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("composePlaceholder")}
              rows={1}
              maxLength={2000}
              className="max-h-32 min-h-9 flex-1 resize-none border-0 bg-transparent px-1 py-2 shadow-none focus-visible:border-0 focus-visible:ring-0"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button
              type="submit"
              variant="gradient"
              size="icon"
              className="size-9 shrink-0 cursor-pointer rounded-full disabled:opacity-50"
              disabled={!canSend || sendMessage.isPending}
              aria-label={t("send")}
            >
              {sendMessage.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
            </Button>
          </div>
        </form>
      </footer>

      <ConversationImageLightbox
        imageUrl={lightboxImageUrl}
        onClose={() => setLightboxImageUrl(null)}
      />

      {requestedItem ? (
        <BusinessCatalogueItemDetailDialog
          businessId={thread.business.id}
          slug={thread.business.slug}
          businessName={thread.business.name}
          entry={requestedItem}
          open={itemDetailOpen}
          onOpenChange={setItemDetailOpen}
          formatCategory={formatCategory}
          onAddToFavorites={
            access.canAddToFavorites ? handleAddToFavorites : undefined
          }
          onAddToRequest={
            access.canAddToRequest ? handleAddToRequest : undefined
          }
          isFavorite={clientFavorites.isFavorite(requestedItem)}
          isInRequest={clientRequests.isInRequest(requestedItem)}
        />
      ) : null}
    </div>
  );
}
