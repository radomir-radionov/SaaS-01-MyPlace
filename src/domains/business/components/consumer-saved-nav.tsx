"use client";

import { Heart, ShoppingCart } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type SavedNavItem = Readonly<{
  href: "/following" | "/cart";
  label: string;
  icon: LucideIcon;
}>;

type ConsumerSavedNavProps = Readonly<{
  className?: string;
}>;

const savedNavLinkClass = (isActive: boolean) =>
  cn(
    "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-300 focus-visible:ring-offset-2",
    isActive
      ? "border-neutral-300 bg-neutral-100 text-neutral-900"
      : "border-border bg-white text-neutral-900 hover:border-neutral-300 hover:bg-neutral-50",
  );

export function ConsumerSavedNav({ className }: ConsumerSavedNavProps) {
  const t = useTranslations("dashboard.layout");
  const tConsumer = useTranslations("dashboard.consumer");
  const pathname = usePathname();

  const items: SavedNavItem[] = [
    { href: "/following", label: t("following"), icon: Heart },
    { href: "/cart", label: t("cart"), icon: ShoppingCart },
  ];

  return (
    <nav
      className={cn("flex flex-wrap items-center gap-2", className)}
      aria-label={tConsumer("savedNavLabel")}
    >
      {items.map(({ href, label, icon: Icon }) => {
        const isActive =
          pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={savedNavLinkClass(isActive)}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
