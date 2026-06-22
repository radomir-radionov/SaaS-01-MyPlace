"use client";

import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type DataLoadErrorProps = Readonly<{
  title: string;
  description?: string;
  retryLabel: string;
  onRetry?: () => void;
  className?: string;
}>;

export function DataLoadError({
  title,
  description,
  retryLabel,
  onRetry,
  className,
}: DataLoadErrorProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm",
        className,
      )}
      role="alert"
    >
      <p className="font-medium text-destructive">{title}</p>
      {description ? (
        <p className="mt-1 text-muted-foreground">{description}</p>
      ) : null}
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
