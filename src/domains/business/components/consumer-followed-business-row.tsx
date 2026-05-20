"use client";

import { useState } from "react";
import { UserMinus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import type { BusinessPublic } from "@/domains/business/schemas";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export type ConsumerFollowedBusinessRowProps = Readonly<{
  business: BusinessPublic;
  onUnfollow: () => void;
  className?: string;
}>;

export function ConsumerFollowedBusinessRow({
  business,
  onUnfollow,
  className,
}: ConsumerFollowedBusinessRowProps) {
  const t = useTranslations("dashboard.consumer");
  const [imageFailed, setImageFailed] = useState(false);
  const heroUrl = business.banner ?? business.logo;
  const showImage = Boolean(heroUrl) && !imageFailed;

  return (
    <div
      className={cn(
        "flex gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm",
        className,
      )}
    >
      <Link
        href={`/business/${business.slug}`}
        className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-neutral-100"
      >
        {showImage && heroUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-brand-accent/20 to-neutral-200" />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <Link
          href={`/business/${business.slug}`}
          className="truncate font-semibold text-foreground hover:text-brand-accent"
        >
          {business.name}
        </Link>
        {business.category ? (
          <p className="truncate text-sm text-brand-muted">{business.category}</p>
        ) : null}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 gap-1.5"
        onClick={onUnfollow}
      >
        <UserMinus className="h-4 w-4" aria-hidden />
        {t("unfollow")}
      </Button>
    </div>
  );
}
