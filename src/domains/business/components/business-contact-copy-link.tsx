"use client";

import { useCallback, useId, useState, type MouseEvent, type ReactNode } from "react";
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

function ContactLinkTooltip({
  popoverId,
  show,
  value,
  onCopy,
  copyLabel,
}: {
  popoverId: string;
  show: boolean;
  value: string;
  onCopy: () => void;
  copyLabel: string;
}) {
  return (
    <div
      id={popoverId}
      role="tooltip"
      className={cn(
        "absolute bottom-full left-1/2 z-30 w-max max-w-[min(16rem,calc(100vw-2rem))] -translate-x-1/2 pb-2 transition-opacity",
        show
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
              onCopy();
            }}
          >
            {value}
          </button>
          <button
            type="button"
            className="shrink-0 rounded p-1 text-brand-muted transition-colors hover:text-brand-text"
            aria-label={copyLabel}
            onClick={(event) => {
              event.stopPropagation();
              onCopy();
            }}
          >
            <Copy className="size-3.5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

export type BusinessContactWithTooltipProps = {
  href: string;
  label: string;
  className?: string;
  children: ReactNode;
  /** Phone/email: icon toggles tooltip. Social/web: icon opens link; hover shows tooltip. */
  variant: "copy" | "link";
  /** When set, only one row tooltip should be open at a time (connect links). */
  tooltipOpen?: boolean;
  onTooltipHoverChange?: (open: boolean) => void;
  onTogglePinned?: () => void;
};

export function BusinessContactWithTooltip({
  href,
  label,
  className,
  children,
  variant,
  tooltipOpen: tooltipOpenControlled,
  onTooltipHoverChange,
  onTogglePinned,
}: BusinessContactWithTooltipProps) {
  const t = useTranslations("business.locationExperience");
  const value = getContactDisplayValue(href);
  const popoverId = useId();
  const [pinnedInternal, setPinnedInternal] = useState(false);
  const [hoveredInternal, setHoveredInternal] = useState(false);
  const isControlled = tooltipOpenControlled !== undefined;
  const showPopover = isControlled
    ? tooltipOpenControlled
    : pinnedInternal || hoveredInternal;

  const copyValue = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("contactCopied"));
    } catch {
      toast.error(t("copyContactFailed"));
    }
  }, [t, value]);

  const opensExternally = href.startsWith("http");

  const handleMouseEnter = () => {
    if (isControlled) {
      onTooltipHoverChange?.(true);
    } else {
      setHoveredInternal(true);
    }
  };

  const handleMouseLeave = () => {
    if (isControlled) {
      onTooltipHoverChange?.(false);
    } else {
      setHoveredInternal(false);
    }
  };

  const handleCopyTriggerClick = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (isControlled) {
      onTogglePinned?.();
    } else {
      setPinnedInternal((current) => !current);
    }
  };

  return (
    <div
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {variant === "copy" ? (
        <button
          type="button"
          className={className}
          aria-label={label}
          aria-expanded={showPopover}
          aria-controls={popoverId}
          onClick={handleCopyTriggerClick}
        >
          {children}
        </button>
      ) : (
        <a
          href={href}
          target={opensExternally ? "_blank" : undefined}
          rel={opensExternally ? "noopener noreferrer" : undefined}
          className={className}
          aria-label={label}
          aria-describedby={showPopover ? popoverId : undefined}
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          {children}
        </a>
      )}

      <ContactLinkTooltip
        popoverId={popoverId}
        show={showPopover}
        value={value}
        onCopy={() => void copyValue()}
        copyLabel={t("copyContactLabel")}
      />
    </div>
  );
}

type BusinessContactCopyLinkProps = {
  href: string;
  label: string;
  className?: string;
  children: ReactNode;
};

/** @deprecated Prefer BusinessContactWithTooltip — kept as alias for copy variant. */
export function BusinessContactCopyLink(props: BusinessContactCopyLinkProps) {
  return <BusinessContactWithTooltip {...props} variant="copy" />;
}
