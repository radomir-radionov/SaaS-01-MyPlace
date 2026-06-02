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

export type ConsumerSavedEmptyStateProps = Readonly<{
  title: string;
  description: string;
  signInLabel?: string;
  signInHref?: string;
  action?: ReactNode;
}>;

export function ConsumerSavedEmptyState({
  title,
  description,
  signInLabel,
  signInHref = "/sign-in",
  action,
}: ConsumerSavedEmptyStateProps) {
  return (
    <Card className="mx-auto w-full max-w-lg border-dashed">
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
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
