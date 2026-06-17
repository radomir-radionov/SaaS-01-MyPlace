"use client";

import type { ReactNode } from "react";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";

export type ConsumerSavedEmptyStateProps = Readonly<{
  title: string;
  description: string;
  signInLabel?: string;
  signInHref?: string;
  action?: ReactNode;
}>;

export function ConsumerSavedEmptyPage({
  children,
  className,
}: Readonly<{
  children: ReactNode;
  className?: string;
}>) {
  return (
    <div
      className={cn(
        "flex w-full min-h-[calc(100dvh-10rem)] flex-col items-center justify-center",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ConsumerSavedEmptyState({
  title,
  description,
  signInLabel,
  signInHref = "/sign-in",
  action,
}: ConsumerSavedEmptyStateProps) {
  return (
    <Card className="mx-auto w-full max-w-lg border-dashed text-center">
      <CardHeader className="items-center">
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap justify-center gap-3">
        {signInLabel ? (
          <Button asChild>
            <Link href={signInHref}>{signInLabel}</Link>
          </Button>
        ) : null}
        {action}
      </CardContent>
    </Card>
  );
}
