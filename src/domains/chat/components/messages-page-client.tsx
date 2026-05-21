"use client";

import { useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { canAccessMessages } from "@/domains/auth/user-role";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { useConversations } from "@/domains/chat/queries";
import { ConversationThreadList } from "@/domains/chat/components/conversation-thread-list";
import { ConversationMessagePanel } from "@/domains/chat/components/conversation-message-panel";

export function MessagesPageClient() {
  const t = useTranslations("dashboard.consumer.messages");
  const router = useRouter();
  const searchParams = useSearchParams();
  const conversationFromUrl = searchParams.get("conversation");
  const { data: user, isLoading: sessionLoading } = useCurrentUser();
  const canAccess = canAccessMessages(user);
  const { data: threads = [], isLoading: threadsLoading, isError } =
    useConversations(canAccess, { refetchInterval: 10_000 });

  const selectedId = useMemo(() => {
    if (conversationFromUrl) return conversationFromUrl;
    return threads[0]?.id ?? null;
  }, [conversationFromUrl, threads]);

  const selectedThread = useMemo(
    () => threads.find((thread) => thread.id === selectedId) ?? null,
    [threads, selectedId],
  );

  const handleSelectThread = useCallback(
    (id: string) => {
      router.replace(`/messages?conversation=${id}`);
    },
    [router],
  );

  if (sessionLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-hidden />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (!canAccess) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeader title={t("title")} description={t("guestDescription")} />
        <ConsumerSavedEmptyState
          title={t("emptyGuestTitle")}
          description={t("emptyGuestDescription")}
          signInLabel={t("signInCta")}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader title={t("title")} description={t("description")} />

      <div
        className={cn(
          "flex min-h-[min(70vh,640px)] overflow-hidden rounded-xl border border-border bg-card shadow-sm",
          "flex-col md:flex-row",
        )}
      >
        <aside
          className={cn(
            "flex w-full flex-col border-border md:w-80 md:shrink-0 md:border-r",
            selectedId != null && "hidden md:flex",
          )}
        >
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-medium text-muted-foreground">
              {t("inboxLabel")}
            </h2>
          </div>
          {threadsLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" aria-hidden />
            </div>
          ) : isError ? (
            <p className="px-4 py-8 text-center text-sm text-destructive">
              {t("loadError")}
            </p>
          ) : (
            <ConversationThreadList
              threads={threads}
              selectedId={selectedId}
              currentUserId={user?.id}
              onSelect={handleSelectThread}
              emptyLabel={t("emptyInbox")}
              photoLabel={t("lastMessagePhoto")}
            />
          )}
          {threads.length === 0 && !threadsLoading && !isError ? (
            <div className="px-4 pb-4">
              <Button variant="outline" size="sm" asChild>
                <Link href="/">{t("browseCta")}</Link>
              </Button>
            </div>
          ) : null}
        </aside>

        <section
          className={cn(
            "flex min-h-[min(50vh,480px)] min-w-0 flex-1 flex-col",
            selectedId == null && "hidden md:flex",
          )}
        >
          {selectedId != null ? (
            <div className="flex items-center border-b border-border px-3 py-2 md:hidden">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => router.replace("/messages")}
              >
                {t("backToInbox")}
              </Button>
            </div>
          ) : null}
          <ConversationMessagePanel
            thread={selectedThread}
            currentUserId={user?.id}
          />
        </section>
      </div>
    </div>
  );
}

function PageHeader({
  title,
  description,
}: Readonly<{ title: string; description: string }>) {
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
