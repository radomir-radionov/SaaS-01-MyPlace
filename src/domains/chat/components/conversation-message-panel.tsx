"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CheckCheck,
  ImagePlus,
  Loader2,
  Send,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";
import {
  useConversationMessages,
  type ConversationThread,
} from "@/domains/chat/queries";
import { useSendConversationMessage } from "@/domains/chat/mutations";
import type { ConversationMessage } from "@/domains/chat/schemas";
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
  return (
    peerLastReadMessageId != null && message.id <= peerLastReadMessageId
  );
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
    isRead ? "text-primary" : "text-primary/40",
  );

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 text-[11px] leading-none",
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
          <Check
            className={statusIconClassName}
            aria-label={sentLabel}
          />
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
        "max-w-[85%] overflow-hidden rounded-2xl text-sm",
        isOwn
          ? "bg-primary/15 text-foreground ring-1 ring-primary/10"
          : "bg-muted text-foreground",
        hasImage ? "p-1" : "px-3 py-2",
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
}>;

export function ConversationMessagePanel({
  thread,
  currentUserId,
}: ConversationMessagePanelProps) {
  const t = useTranslations("dashboard.consumer.messages");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const attachmentPreviewUrl = useMemo(() => {
    if (!attachedFile) return null;
    return URL.createObjectURL(attachedFile);
  }, [attachedFile]);

  useEffect(() => {
    if (!attachmentPreviewUrl) return;
    return () => URL.revokeObjectURL(attachmentPreviewUrl);
  }, [attachmentPreviewUrl]);

  const { data, isLoading, isError } = useConversationMessages(thread?.id, {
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
  }, [
    thread,
    isLoading,
    latestMessage,
    latestMessageId,
    queryClient,
  ]);

  const sendMessage = useSendConversationMessage(thread?.id);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length, thread?.id]);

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
    draft.trim().length > 0 || attachedFile != null;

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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="border-b border-border px-4 py-3">
        <h2 className="font-heading text-lg font-semibold">
          {thread.business.name}
        </h2>
        <p className="text-xs text-muted-foreground">@{thread.business.slug}</p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" aria-hidden />
            <span>{t("loadingMessages")}</span>
          </div>
        ) : isError ? (
          <p className="py-8 text-center text-sm text-destructive">
            {t("loadError")}
          </p>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t("emptyThread")}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {messages.map((message) => {
              const isOwn = message.senderUserId === currentUserId;
              const isRead = isMessageReadByPeer(message, peerLastReadMessageId);
              return (
                <li
                  key={message.id}
                  className={cn("flex", isOwn ? "justify-end" : "justify-start")}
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

      <footer className="border-t border-border p-4">
        <form
          className="flex flex-col gap-2"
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

          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              className="sr-only"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0 self-end"
              onClick={handlePickImage}
              disabled={sendMessage.isPending}
              aria-label={t("attachImage")}
            >
              <ImagePlus className="size-4" aria-hidden />
            </Button>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t("composePlaceholder")}
              rows={2}
              maxLength={2000}
              className="min-h-[2.5rem] resize-none focus-visible:ring-neutral-300"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button
              type="submit"
              size="icon"
              className="shrink-0 cursor-pointer self-end bg-neutral-900 text-white shadow-none hover:bg-neutral-800 focus-visible:ring-neutral-400 disabled:opacity-50"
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
    </div>
  );
}
