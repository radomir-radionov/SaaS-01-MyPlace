"use client";

import { ChevronRight, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { BusinessLogoAvatar } from "@/domains/business/components/business-brand-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { getBusinessCategoryIconClassName } from "@/domains/business/business-category-icons";
import { useBusinessCategoryLabel } from "@/domains/business/hooks/use-business-category-label";
import { cn } from "@/shared/lib/utils";

export const DASHBOARD_PAGES_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-3 sm:gap-5";

const pageCardShellClass = cn(
  "group relative flex h-full min-h-[10.5rem] min-w-0 flex-col overflow-hidden sm:min-h-[12.5rem]",
  "rounded-2xl border border-border/50 bg-card shadow-none",
  "shadow-[0_1px_2px_hsl(0_0%_0%/0.04)]",
  "transition-[transform,box-shadow,border-color] duration-300 ease-out",
  "hover:-translate-y-0.5 hover:border-ring/40 hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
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
  category?: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string | null;
  badge?: string;
  badgeVariant?: "secondary" | "success";
  isExample?: boolean;
  editHref: string;
  editLabel: string;
  viewHref: string;
  viewLabel: string;
  onDelete?: () => void;
  deleteLabel?: string;
}>;

export function DashboardPageGridCard({
  name,
  slug,
  category,
  subtitle,
  description,
  imageUrl,
  badge,
  badgeVariant = "secondary",
  isExample = false,
  editHref,
  editLabel,
  viewHref,
  viewLabel,
  onDelete,
  deleteLabel,
}: DashboardPageGridCardProps) {
  const router = useRouter();

  const openEditor = () => {
    router.push(editHref);
  };

  return (
    <Card
      role="link"
      tabIndex={0}
      onClick={openEditor}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        openEditor();
      }}
      className={cn(
        pageCardShellClass,
        "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isExample && "ring-1 ring-border hover:ring-ring/40",
      )}
    >
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <PageAvatar name={name} imageUrl={imageUrl} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="line-clamp-2 font-semibold leading-snug tracking-tight">
                <BusinessDisplayName name={name} slug={slug} />
              </p>
              {badge ? (
                <Badge
                  variant={badgeVariant}
                  className="shrink-0 rounded-full px-2 text-xs font-medium"
                >
                  {badge}
                </Badge>
              ) : (
                <ChevronRight
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground md:hidden"
                  aria-hidden
                />
              )}
            </div>
            <PageCardMetaLine category={category} slug={slug} subtitle={subtitle} />
          </div>
        </div>
        {description ? (
          <p className="line-clamp-2 hidden text-xs leading-relaxed text-muted-foreground sm:block">
            {description}
          </p>
        ) : null}

        <PageCardActions
          editHref={editHref}
          editLabel={editLabel}
          viewHref={viewHref}
          viewLabel={viewLabel}
          onDelete={onDelete}
          deleteLabel={deleteLabel}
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
        "group h-full min-h-[12.5rem] w-full min-w-0 text-left",
        disabled && "cursor-not-allowed opacity-60",
      )}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={onClick}
    >
      <Card
        className={cn(
          "flex h-full min-h-[12.5rem] flex-col items-center justify-center gap-2.5 rounded-2xl p-5",
          "border border-dashed border-border/60 bg-muted/30 shadow-none",
          "transition-[transform,box-shadow,border-color,background-color] duration-300 ease-out",
          !disabled &&
            "hover:-translate-y-0.5 hover:border-ring/60 hover:bg-muted hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.06)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        )}
      >
        <span
          className={cn(
            "flex size-12 items-center justify-center rounded-full",
            "bg-muted text-muted-foreground",
            "transition-colors group-hover:bg-accent group-hover:text-accent-foreground",
          )}
        >
          <Plus className="size-6" aria-hidden />
        </span>
        <span className="text-center text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
          {ariaLabel}
        </span>
      </Card>
    </button>
  );
}

function PageCardMetaLine({
  category,
  slug,
  subtitle,
}: Readonly<{
  category?: string;
  slug: string;
  subtitle?: string;
}>) {
  const categoryLabel = useBusinessCategoryLabel(category ?? "");

  if (subtitle) {
    return (
      <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
    );
  }

  if (category?.trim()) {
    return (
      <p className="truncate text-xs text-muted-foreground">
        <span
          className={cn(
            "font-medium",
            getBusinessCategoryIconClassName(category),
          )}
        >
          {categoryLabel}
        </span>
        <span className="px-1" aria-hidden>
          ·
        </span>
        <span>{slug}</span>
      </p>
    );
  }

  return (
    <p className="truncate text-xs text-muted-foreground">@{slug}</p>
  );
}

function PageAvatar({
  name,
  imageUrl,
}: Readonly<{ name: string; imageUrl?: string | null }>) {
  if (imageUrl) {
    return (
      <div className="relative size-14 shrink-0 overflow-hidden rounded-full ring-2 ring-background shadow-sm">
        <BusinessLogoAvatar
          src={imageUrl}
          name={name}
          alt=""
          fill={false}
          width={56}
          height={56}
          className="size-14 rounded-full object-cover"
        />
      </div>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full",
        "ring-2 ring-background",
      )}
    >
      <CatalogMediaPlaceholder
        variant="business"
        className="bg-muted"
        iconClassName="size-7 opacity-55"
      />
    </span>
  );
}

function PageCardActions({
  editHref,
  editLabel,
  viewHref,
  viewLabel,
  onDelete,
  deleteLabel,
}: Readonly<{
  editHref: string;
  editLabel: string;
  viewHref: string;
  viewLabel: string;
  onDelete?: () => void;
  deleteLabel?: string;
}>) {
  return (
    <>
      <div
        className="mt-auto flex items-center gap-2 pt-2 md:hidden"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <Button
          asChild
          variant="secondary"
          size="sm"
          className="h-8 min-w-0 flex-1 px-2 text-xs"
        >
          <Link href={editHref}>
            <Pencil className="mr-1 size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{editLabel}</span>
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-8 min-w-0 flex-1 px-2 text-xs"
        >
          <Link href={viewHref} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-1 size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{viewLabel}</span>
          </Link>
        </Button>
        {onDelete && deleteLabel ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            aria-label={deleteLabel}
            title={deleteLabel}
          >
            <Trash2 className="size-3.5" strokeWidth={1.75} aria-hidden />
          </Button>
        ) : null}
      </div>

      <div
        className={cn(
          "pointer-events-none mt-auto hidden items-center justify-center gap-1.5 pt-1 opacity-0 md:flex",
          "transition-opacity duration-200",
          "group-hover:pointer-events-auto group-hover:opacity-100",
          "group-focus-within:pointer-events-auto group-focus-within:opacity-100",
        )}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
      <Link
        href={editHref}
        aria-label={editLabel}
        title={editLabel}
        className={cn(
          "group/edit inline-flex size-8 shrink-0 items-center justify-center rounded-full",
          "bg-amber-50 text-amber-700 transition-colors hover:bg-amber-100 hover:text-amber-800 hover:ring-1 hover:ring-amber-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2",
        )}
      >
        <Pencil className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      </Link>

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
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 rounded-full bg-red-50 text-red-700 transition-colors hover:bg-red-100 hover:text-red-800 hover:ring-1 hover:ring-red-200 focus-visible:ring-red-400"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          aria-label={deleteLabel}
          title={deleteLabel}
        >
          <Trash2 className="size-3.5" strokeWidth={1.75} aria-hidden />
        </Button>
      ) : null}
      </div>
    </>
  );
}
