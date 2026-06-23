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
  catalogPriceRowClassName,
  formatCataloguePrice,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import {
  RequestStatusBadge,
  requestStatusTone,
  resolveRequestStatusKey,
  type RequestStatusTone,
} from "@/domains/business/components/request-status-badge";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";
import {
  useConversationMessages,
  type ConversationThread,
} from "@/domains/chat/queries";
import { useSendConversationMessage } from "@/domains/chat/mutations";
import type { ConversationMessage } from "@/domains/chat/schemas";
import { ChatApiError } from "@/domains/chat/queries/api-client";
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

function isMessageReadByPeer(
  message: ConversationMessage,
  peerLastReadMessageId: number | null | undefined,
): boolean {
  return peerLastReadMessageId != null && message.id <= peerLastReadMessageId;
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
        "inline-flex shrink-0 items-center gap-1 text-xs leading-none",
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
}>;

function MessageBubble({
  message,
  isOwn,
  isRead,
  locale,
  sentLabel,
  readLabel,
}: MessageBubbleProps) {
  const hasImage = message.imageUrl != null && message.imageUrl.length > 0;
  const hasText = message.body.trim().length > 0;
  const metaClassName = "text-muted-foreground";

  return (
    <div
      className={cn(
        "max-w-[92%] overflow-hidden rounded-2xl text-sm sm:max-w-[85%]",
        isOwn
          ? "bg-price/10 text-foreground ring-1 ring-price/20"
          : "bg-muted text-foreground",
        hasImage ? "p-1" : "px-3 py-2 sm:px-3.5",
      )}
    >
      {hasImage ? (
        <div className="relative">
          <a
            href={message.imageUrl ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-xl"
          >
            <CatalogImage
              src={message.imageUrl!}
              alt=""
              width={280}
              height={280}
              className="max-h-72 w-auto max-w-full object-cover"
              fallback={
                <CatalogMediaPlaceholder
                  variant="gallery"
                  className="min-h-32"
                />
              }
            />
          </a>
          {!hasText ? (
            <div className="absolute bottom-1.5 right-2 rounded-md bg-black/45 px-1.5 py-0.5">
              <MessageMeta
                message={message}
                isOwn={isOwn}
                isRead={isRead}
                locale={locale}
                sentLabel={sentLabel}
                readLabel={readLabel}
                className="text-white/90"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {hasText || !hasImage ? (
        <div
          className={cn(
            "flex flex-wrap items-end gap-x-2 gap-y-0.5",
            hasImage && "px-2 pb-2 pt-1",
          )}
        >
          {hasText ? (
            <p className="min-w-[3rem] flex-1 whitespace-pre-wrap break-words">
              {message.body}
            </p>
          ) : null}
          {hasText || !hasImage ? (
            <MessageMeta
              message={message}
              isOwn={isOwn}
              isRead={isRead}
              locale={locale}
              sentLabel={sentLabel}
              readLabel={readLabel}
              className={cn("ml-auto", metaClassName)}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export type ConversationMessagePanelProps = Readonly<{
  thread: ConversationThread | null;
  currentUserId: string | undefined;
  /** Resolved catalogue entry for the active request in this thread. */
  requestedItem?: CatalogueItem | null;
  requestedItemLabel?: string;
  headerAction?: ReactNode;
}>;

type RequestedItemBannerProps = Readonly<{
  entry: CatalogueItem;
  label: string;
  onClick: () => void;
  viewLabel: string;
  statusLabel?: string;
  statusTone?: RequestStatusTone;
}>;

function RequestedItemBanner({
  entry,
  label,
  onClick,
  viewLabel,
  statusLabel,
  statusTone = "neutral",
}: RequestedItemBannerProps) {
  const t = useTranslations("dashboard.consumer");
  const item = entry.item;
  const kindLabel =
    entry.kind === "service" ? t("itemKindService") : t("itemKindProduct");

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={viewLabel}
      className="mt-3 flex w-full gap-3 rounded-lg border border-border/60 bg-muted/40 p-3 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 md:hidden"
    >
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
        {item.image ? (
          <CatalogImage
            src={item.image}
            alt=""
            width={56}
            height={56}
            className="h-full w-full object-cover"
            fallback={
              <CatalogMediaPlaceholder
                variant={entry.kind === "service" ? "service" : "product"}
                className="[&_svg]:size-7"
              />
            }
          />
        ) : (
          <CatalogMediaPlaceholder
            variant={entry.kind === "service" ? "service" : "product"}
            className="[&_svg]:size-7"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-brand-muted sm:tracking-widest">
          {label}
        </p>
        <p className="truncate text-sm font-semibold text-foreground">
          {item.name}
        </p>
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-brand-muted sm:tracking-widest">
          {kindLabel}
        </p>
        <p className={catalogPriceRowClassName}>
          {formatCataloguePrice(item.price, undefined, item.currency)}
        </p>
        {statusLabel ? (
          <RequestStatusBadge
            label={statusLabel}
            tone={statusTone}
            className="mt-2"
          />
        ) : null}
      </div>
    </button>
  );
}

export function ConversationMessagePanel({
  thread,
  currentUserId,
  requestedItem = null,
  requestedItemLabel,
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [itemDetailOpen, setItemDetailOpen] = useState(false);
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
        toast.success(tBusiness("catalogue.removedFromFavorites"));
        return;
      }
      clientFavorites.addToFavorites(entry);
      toast.success(tBusiness("catalogue.addedToFavorites"));
    },
    [access.canAddToFavorites, clientFavorites, tBusiness],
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
    refetchInterval: thread != null ? 5000 : false,
  });

  const latestMessage = data?.messages.at(-1);
  const latestMessageId = latestMessage?.id;

  const lastSyncedReadRef = useRef<number | null>(null);

  useEffect(() => {
    lastSyncedReadRef.current = null;
  }, [thread?.id]);

  useEffect(() => {
    if (!thread || isLoading || latestMessageId == null) return;
    if (lastSyncedReadRef.current === latestMessageId) return;
    lastSyncedReadRef.current = latestMessageId;

    queryClient.setQueryData<ConversationThread[]>(["conversations"], (old) => {
      if (!old) return old;
      return old.map((row) => {
        if (row.id !== thread.id) return row;
        return {
          ...row,
          hasUnread: false,
          lastMessage: latestMessage
            ? {
                body: latestMessage.body,
                imageUrl: latestMessage.imageUrl,
                senderUserId: latestMessage.senderUserId,
                createdAt: latestMessage.createdAt,
              }
            : row.lastMessage,
        };
      });
    });
  }, [thread, isLoading, latestMessage, latestMessageId, queryClient]);

  const sendMessage = useSendConversationMessage(thread?.id);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length, thread?.id]);

  useEffect(() => {
    if (!thread || !isError) return;
    const isConversationMissing =
      error instanceof ChatApiError && error.message === "Conversation not found";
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

  const canSend = draft.trim().length > 0 || attachedFile != null;

  const handleSend = useCallback(() => {
    if (!canSend || !thread) return;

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
  }, [attachedFile, canSend, clearAttachment, draft, sendMessage, t, thread]);

  if (!thread) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
        {t("selectThread")}
      </div>
    );
  }

  const messages = data?.messages ?? [];
  const peerLastReadMessageId = data?.peerLastReadMessageId ?? null;
  const requestStatusKey = resolveRequestStatusKey(
    thread,
    currentUserId,
    latestMessage,
  );
  const requestStatusLabel = tRequests(`status.${requestStatusKey}`);
  const isOwnerViewer = currentUserId === thread.ownerUserId;
  const headerTitle = isOwnerViewer
    ? (thread.peer?.displayName ?? tRequests("unknownClient"))
    : thread.business.name;
  const headerSubtitle = isOwnerViewer
    ? thread.peer?.handle
      ? `@${thread.peer.handle}`
      : `@${thread.business.slug}`
    : `@${thread.business.slug}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="px-3 py-3 sm:px-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-heading text-lg font-semibold">
              {headerTitle}
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              {headerSubtitle}
            </p>
          </div>
          {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
        </div>
        {requestedItem ? (
          <RequestedItemBanner
            entry={requestedItem}
            label={requestedItemLabel ?? tRequests("requestedItemLabel")}
            onClick={() => setItemDetailOpen(true)}
            viewLabel={tRequests("viewRequestedItem")}
            statusLabel={requestStatusLabel}
            statusTone={requestStatusTone(requestStatusKey)}
          />
        ) : null}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4 sm:py-4">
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
                    "flex",
                    isOwn ? "justify-end" : "justify-start",
                  )}
                >
                  <MessageBubble
                    message={message}
                    isOwn={isOwn}
                    isRead={isRead}
                    locale={locale}
                    sentLabel={t("messageSent")}
                    readLabel={t("messageRead")}
                  />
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
