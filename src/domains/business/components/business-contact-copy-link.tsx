"use client";

import { useCallback, useId, useState, type ReactNode } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/utils";

export function getContactDisplayValue(href: string): string {
  if (href.startsWith("tel:")) {
    return decodeURIComponent(href.slice(4));
  }
  if (href.startsWith("mailto:")) {
    return decodeURIComponent(href.slice(7));
  }
  return href;
}

export function isCopyableContactHref(href: string): boolean {
  return href.startsWith("tel:") || href.startsWith("mailto:");
}

type BusinessContactCopyLinkProps = {
  href: string;
  label: string;
  className?: string;
  children: ReactNode;
};

export function BusinessContactCopyLink({
  href,
  label,
  className,
  children,
}: BusinessContactCopyLinkProps) {
  const t = useTranslations("business.locationExperience");
  const value = getContactDisplayValue(href);
  const popoverId = useId();
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const showPopover = pinned || hovered;

  const copyValue = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("contactCopied"));
    } catch {
      toast.error(t("copyContactFailed"));
    }
  }, [t, value]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        className={className}
        aria-label={label}
        aria-expanded={showPopover}
        aria-controls={popoverId}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setPinned((current) => !current);
        }}
      >
        {children}
      </button>

      <div
        id={popoverId}
        role="tooltip"
        className={cn(
          "absolute bottom-full left-1/2 z-20 w-max max-w-[min(16rem,calc(100vw-2rem))] -translate-x-1/2 pb-2 transition-opacity",
          showPopover
            ? "pointer-events-auto visible opacity-100"
            : "pointer-events-none invisible opacity-0",
        )}
      >
        <div className="rounded-lg border border-brand-border bg-white p-2 shadow-md transition-colors hover:bg-neutral-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="min-w-0 truncate text-left text-xs text-brand-text"
              onClick={(event) => {
                event.stopPropagation();
                void copyValue();
              }}
            >
              {value}
            </button>
            <button
              type="button"
              className="shrink-0 rounded p-1 text-brand-muted transition-colors hover:text-brand-text"
              aria-label={t("copyContactLabel")}
              onClick={(event) => {
                event.stopPropagation();
                void copyValue();
              }}
            >
              <Copy className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
