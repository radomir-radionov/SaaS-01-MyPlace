import { cn } from "@/shared/lib/utils";

type CatalogSearchCardImageCtaProps = Readonly<{
  label: string;
  className?: string;
  /** Tailwind group name when the card uses `group/<name>` (e.g. catalogue editor tiles). */
  hoverGroup?: string;
}>;

/** Decorative CTA inside a card link; shown on group-hover over the image area. */
export function CatalogSearchCardImageCta({
  label,
  className,
  hoverGroup,
}: CatalogSearchCardImageCtaProps) {
  const hoverIn = hoverGroup
    ? `group-hover/${hoverGroup}:opacity-100 group-focus-visible/${hoverGroup}:opacity-100`
    : "group-hover:opacity-100 group-focus-visible:opacity-100";

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-[1] flex flex-col justify-end opacity-0 transition-opacity duration-300",
        hoverIn,
        className,
      )}
      aria-hidden
    >
      <div className="h-1/2 min-h-[3rem] bg-gradient-to-t from-black/55 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-8 pt-3">
        <span className="business-btn-secondary pointer-events-auto !px-5 !py-2 hover:!bg-[rgb(250_250_250/var(--tw-bg-opacity,1))]">
          {label}
        </span>
      </div>
    </div>
  );
}
