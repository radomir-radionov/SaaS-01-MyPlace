"use client";

import {
  ChevronRight,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";

import { Badge } from "@/shared/components/ui/badge";
import { Card } from "@/shared/components/ui/card";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const pageCardShellClass = cn(
  "group relative flex h-full min-h-[11rem] flex-col overflow-hidden",
  "rounded-2xl border border-border/50 bg-card shadow-none",
  "shadow-[0_1px_2px_hsl(0_0%_0%/0.04)]",
  "transition-[transform,box-shadow,border-color] duration-300 ease-out",
  "hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
);

const pageCardIconActionClass = cn(
  "inline-flex size-8 shrink-0 items-center justify-center rounded-full",
  "bg-muted/60 text-muted-foreground backdrop-blur-sm",
  "transition-all duration-200",
  "hover:bg-neutral-100 hover:text-neutral-900 hover:shadow-sm hover:ring-1 hover:ring-neutral-200",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2",
  "disabled:pointer-events-none disabled:opacity-50",
);

const pageCardViewLiveClass = cn(
  "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full",
  "bg-blue-50 text-blue-700 backdrop-blur-sm",
  "transition-all duration-200",
  "hover:bg-blue-100 hover:text-blue-800 hover:shadow-sm hover:ring-1 hover:ring-blue-200",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2",
);

type DashboardPageGridCardProps = Readonly<{
  name: string;
  slug: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string | null;
  badge?: string;
  badgeVariant?: "secondary" | "success";
  isExample?: boolean;
  isInactive?: boolean;
  activateLabel?: string;
  onActivate?: () => void;
  isActivating?: boolean;
  editHref?: string;
  editLabel?: string;
  viewHref: string;
  viewLabel: string;
  deleteLabel?: string;
  onDelete?: () => void;
  isDeleting?: boolean;
}>;

export function DashboardPageGridCard({
  name,
  slug,
  subtitle,
  description,
  imageUrl,
  badge,
  badgeVariant = "secondary",
  isExample = false,
  isInactive = false,
  activateLabel,
  onActivate,
  isActivating = false,
  editHref,
  editLabel,
  viewHref,
  viewLabel,
  deleteLabel,
  onDelete,
  isDeleting = false,
}: DashboardPageGridCardProps) {
  return (
    <Card
      className={cn(
        pageCardShellClass,
        isExample && "ring-1 ring-neutral-200 hover:ring-neutral-300",
        isInactive && "opacity-90 saturate-[0.92]",
      )}
    >
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <PageAvatar name={name} imageUrl={imageUrl} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="line-clamp-2 font-semibold leading-snug tracking-tight">
                {name}
              </p>
              {badge ? (
                <Badge
                  variant={badgeVariant}
                  className="shrink-0 rounded-full px-2 text-[10px] font-medium"
                >
                  {badge}
                </Badge>
              ) : null}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {subtitle ?? `@${slug}`}
            </p>
          </div>
        </div>
        {description ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}

        <PageCardActions
          editHref={isInactive ? undefined : editHref}
          editLabel={editLabel}
          viewHref={viewHref}
          viewLabel={viewLabel}
          deleteLabel={deleteLabel}
          onDelete={onDelete}
          isDeleting={isDeleting}
          activateLabel={isInactive ? activateLabel : undefined}
          onActivate={isInactive ? onActivate : undefined}
          isActivating={isActivating}
        />
      </div>
    </Card>
  );
}

export function DashboardPageCreateCard({
  ariaLabel,
  onClick,
  disabled = false,
}: Readonly<{
  ariaLabel: string;
  onClick: () => void;
  disabled?: boolean;
}>) {
  return (
    <button
      type="button"
      className={cn(
        "group h-full min-h-[11rem] w-full min-w-0 text-left",
        disabled && "cursor-not-allowed opacity-60",
      )}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={onClick}
    >
      <Card
        className={cn(
          "flex h-full min-h-[11rem] flex-col items-center justify-center gap-2 rounded-2xl p-4",
          "border border-dashed border-border/60 bg-muted/30 shadow-none",
          "transition-[transform,box-shadow,border-color,background-color] duration-300 ease-out",
          !disabled &&
            "hover:-translate-y-0.5 hover:border-neutral-400 hover:bg-neutral-50 hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.06)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2",
        )}
      >
        <span
          className={cn(
            "flex size-12 items-center justify-center rounded-full",
            "bg-muted text-muted-foreground",
            "transition-colors group-hover:bg-neutral-200 group-hover:text-neutral-900",
          )}
        >
          <Plus className="size-6" aria-hidden />
        </span>
      </Card>
    </button>
  );
}

function PageAvatar({
  name,
  imageUrl,
}: Readonly<{ name: string; imageUrl?: string | null }>) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className="size-11 shrink-0 rounded-full object-cover ring-2 ring-background shadow-sm"
      />
    );
  }
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full",
        "bg-neutral-100 text-sm font-semibold text-neutral-700 ring-2 ring-background",
      )}
    >
      {initial}
    </span>
  );
}

function PageCardActions({
  editHref,
  editLabel,
  viewHref,
  viewLabel,
  deleteLabel,
  onDelete,
  isDeleting,
  activateLabel,
  onActivate,
  isActivating,
}: Readonly<{
  editHref?: string;
  editLabel?: string;
  viewHref: string;
  viewLabel: string;
  deleteLabel?: string;
  onDelete?: () => void;
  isDeleting: boolean;
  activateLabel?: string;
  onActivate?: () => void;
  isActivating?: boolean;
}>) {
  if (activateLabel && onActivate) {
    return (
      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          className={cn(
            "inline-flex min-w-0 items-center gap-0.5 text-sm font-medium text-foreground",
            "transition-colors hover:text-neutral-900",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 rounded-sm",
            "disabled:pointer-events-none disabled:opacity-50",
          )}
          onClick={onActivate}
          disabled={isActivating}
        >
          <span className="truncate">
            {isActivating ? "…" : activateLabel}
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          {onDelete && deleteLabel ? (
            <button
              type="button"
              title={deleteLabel}
              aria-label={deleteLabel}
              className={cn(
                pageCardIconActionClass,
                "hover:bg-destructive/10 hover:text-destructive hover:ring-destructive/25",
              )}
              onClick={onDelete}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-3.5" aria-hidden />
              )}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const primaryHref = editHref ?? viewHref;
  const primaryLabel = editLabel ?? viewLabel;
  const primaryOpensNewTab = editHref == null;

  return (
    <div className="mt-auto flex items-center justify-between gap-3 pt-1">
      <Link
        href={primaryHref}
        {...(primaryOpensNewTab
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
        className={cn(
          "inline-flex min-w-0 items-center gap-0.5 text-sm font-medium text-foreground",
          "transition-colors hover:text-neutral-900",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 rounded-sm",
        )}
      >
        <span className="truncate">{primaryLabel}</span>
        <ChevronRight
          className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden
        />
      </Link>
      <div className="flex shrink-0 items-center gap-1">
        <Link
          href={viewHref}
          target="_blank"
          rel="noopener noreferrer"
          title={viewLabel}
          aria-label={viewLabel}
          className={pageCardViewLiveClass}
        >
          <ExternalLink className="size-3.5" aria-hidden />
        </Link>
        {onDelete && deleteLabel ? (
          <button
            type="button"
            title={deleteLabel}
            aria-label={deleteLabel}
            className={cn(
              pageCardIconActionClass,
              "hover:bg-destructive/10 hover:text-destructive hover:ring-destructive/25",
            )}
            onClick={onDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Trash2 className="size-3.5" aria-hidden />
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
