"use client";

import { useState, type ReactNode } from "react";
import { Globe, Mail, Phone } from "lucide-react";
import type { BusinessContactLink } from "@/domains/business/components/business-contact-links";
import {
  BusinessContactWithTooltip,
  isCopyableContactHref,
} from "@/domains/business/components/business-contact-copy-link";
import { cn } from "@/shared/lib/utils";
import {
  connectLinkBrandIconClass,
  SocialBrandIcon,
  type SocialBrand,
} from "@/domains/business/components/social-brand-icons";

function ConnectLinkIcon({
  brand,
  href,
}: {
  brand: SocialBrand | null;
  href: string;
}) {
  if (brand) {
    return <SocialBrandIcon brand={brand} className={connectLinkBrandIconClass(brand)} />;
  }
  if (href.startsWith("tel:")) {
    return (
      <Phone className="size-5 shrink-0 text-brand-muted" strokeWidth={2} aria-hidden />
    );
  }
  if (href.startsWith("mailto:")) {
    return (
      <Mail className="size-5 shrink-0 text-brand-muted" strokeWidth={2} aria-hidden />
    );
  }
  return (
    <Globe className="size-5 shrink-0 text-brand-muted" strokeWidth={2} aria-hidden />
  );
}

function connectLinkKey(link: BusinessContactLink): string {
  return `${link.kind}:${link.href}`;
}

function connectLinkUsesCompactBorder(href: string): boolean {
  return href.startsWith("tel:") || href.startsWith("mailto:");
}

function ConnectLinkItem({
  link,
  editable,
  tooltipOpen,
  onTooltipHoverChange,
  onTogglePinned,
}: {
  link: BusinessContactLink;
  editable: boolean;
  tooltipOpen: boolean;
  onTooltipHoverChange: (open: boolean) => void;
  onTogglePinned: () => void;
}) {
  const isCopyable = isCopyableContactHref(link.href);
  const bordered = connectLinkUsesCompactBorder(link.href);
  const iconClassName = cn(
    "flex size-10 items-center justify-center rounded-lg transition-all",
    bordered
      ? "business-contact-link-compact"
      : "border-0 bg-transparent shadow-none hover:opacity-85",
  );
  const icon = <ConnectLinkIcon brand={link.brand} href={link.href} />;

  if (editable) {
    return (
      <span className={iconClassName} aria-hidden>
        {icon}
      </span>
    );
  }

  return (
    <BusinessContactWithTooltip
      href={link.href}
      label={link.label}
      className={iconClassName}
      variant={isCopyable ? "copy" : "link"}
      tooltipOpen={tooltipOpen}
      onTooltipHoverChange={onTooltipHoverChange}
      onTogglePinned={onTogglePinned}
    >
      {icon}
    </BusinessContactWithTooltip>
  );
}

export type BusinessConnectLinksProps = Readonly<{
  links: BusinessContactLink[];
  editable?: boolean;
  className?: string;
  title?: string;
}>;

export function BusinessConnectLinks({
  links,
  editable = false,
  className,
  title,
}: BusinessConnectLinksProps) {
  const [tooltipState, setTooltipState] = useState<{
    key: string;
    pinned: boolean;
  } | null>(null);

  if (links.length === 0) return null;

  return (
    <div className={className}>
      {title ? (
        <p className="business-section-label mb-2">{title}</p>
      ) : null}
      <div className="flex flex-wrap gap-1.5">
        {links.map((link) => {
          const key = connectLinkKey(link);
          const isOpen = tooltipState?.key === key;

          return (
            <ConnectLinkItem
              key={key}
              link={link}
              editable={editable}
              tooltipOpen={isOpen}
              onTooltipHoverChange={(open) => {
                setTooltipState((current) => {
                  if (open) {
                    if (current?.pinned && current.key !== key) {
                      return current;
                    }
                    return { key, pinned: false };
                  }
                  if (current?.key === key && !current.pinned) {
                    return null;
                  }
                  return current;
                });
              }}
              onTogglePinned={() => {
                setTooltipState((current) =>
                  current?.key === key && current.pinned
                    ? null
                    : { key, pinned: true },
                );
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
