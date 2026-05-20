"use client";

import type { ReactNode } from "react";
import { ArrowLeft, Share2, ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { AppLogo } from "@/shared/components/app-logo";
import { cn } from "@/shared/lib/utils";

export type BusinessPublicChromeProps = {
  onShare: () => void;
  showBack?: boolean;
  backHref?: string;
  backLabel?: string;
  cartCount?: number;
  onCartClick?: () => void;
  account?: ReactNode;
};

const backButtonClassName =
  "business-btn-secondary flex shrink-0 items-center gap-2 !px-3 !py-2";

const iconButtonClassName =
  "business-btn-secondary relative flex h-10 w-10 shrink-0 items-center justify-center !p-0";

export function BusinessPublicChrome({
  onShare,
  showBack = false,
  backHref,
  backLabel,
  cartCount = 0,
  onCartClick,
  account,
}: BusinessPublicChromeProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const label = backLabel ?? t("back");
  const showCart = onCartClick != null;

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center border-b border-brand-border bg-white/80 backdrop-blur-md">
      <nav className="flex h-16 w-full max-w-app items-center justify-between px-4 sm:px-6">
        <AppLogo labelClassName="hidden sm:block" />

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onShare}
            className="business-btn-secondary flex shrink-0 items-center gap-2 !px-4 !py-2"
          >
            <Share2 className="size-4" />
            <span className="hidden sm:inline">{t("share")}</span>
          </button>

          {showCart ? (
            <button
              type="button"
              onClick={onCartClick}
              className={iconButtonClassName}
              aria-label={t("header.openCart", { count: cartCount })}
            >
              <ShoppingCart className="size-4" aria-hidden />
              {cartCount > 0 ? (
                <span
                  className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-accent px-1 text-[10px] font-bold text-white"
                  aria-hidden
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              ) : null}
            </button>
          ) : null}

          {account ? (
            <div className="flex shrink-0 items-center">{account}</div>
          ) : null}

          {showBack ? (
            backHref ? (
              <Link href={backHref} className={backButtonClassName}>
                <ArrowLeft className="size-4" />
                <span className="max-w-[9rem] truncate sm:max-w-none">
                  {label}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => router.back()}
                className={cn(backButtonClassName)}
              >
                <ArrowLeft className="size-4" />
                <span>{label}</span>
              </button>
            )
          ) : null}
        </div>
      </nav>
    </header>
  );
}
