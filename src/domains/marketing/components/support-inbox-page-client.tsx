"use client";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import {
  useMarkSupportMessageRead,
  useSupportMessages,
} from "@/domains/marketing/queries/use-support-messages";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

function formatWhen(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SupportInboxPageClient() {
  const { data: user, isSessionLoading } = useCurrentUser();
  const isPlatformAdmin = Boolean(user?.isPlatformAdmin);

  const listQuery = useSupportMessages({
    limit: 50,
    enabled: isPlatformAdmin,
  });
  const markRead = useMarkSupportMessageRead();

  if (isSessionLoading) {
    return (
      <div className="w-full space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!isPlatformAdmin) {
    return (
      <div className="w-full space-y-2">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Support inbox
        </h1>
        <p className="text-muted-foreground">
          This page is only available to platform administrators.
        </p>
      </div>
    );
  }

  const messages = listQuery.data?.messages ?? [];

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Support inbox
        </h1>
        <p className="mt-1 text-muted-foreground">
          Contact and report messages submitted through the app.
        </p>
      </div>

      {listQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : null}

      {listQuery.isError ? (
        <p className="text-destructive">
          {listQuery.error instanceof Error
            ? listQuery.error.message
            : "Could not load messages."}
        </p>
      ) : null}

      {!listQuery.isLoading && !listQuery.isError && messages.length === 0 ? (
        <p className="text-muted-foreground">No support messages yet.</p>
      ) : null}

      <ul className="space-y-4">
        {messages.map((message) => {
          const unread = message.readAt == null;
          return (
            <li key={message.id}>
              <Card>
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base">{message.email}</CardTitle>
                    <Badge variant={unread ? "default" : "secondary"}>
                      {unread ? "Unread" : "Read"}
                    </Badge>
                    <Badge variant="outline">{message.category}</Badge>
                  </div>
                  <CardDescription>
                    {formatWhen(message.createdAt)}
                    {message.locale ? ` · ${message.locale}` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="whitespace-pre-wrap text-sm">{message.message}</p>
                  {unread ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={markRead.isPending}
                      onClick={() => markRead.mutate(message.id)}
                    >
                      Mark read
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
