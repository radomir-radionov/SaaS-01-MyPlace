import { cn } from "@/shared/lib/utils";

type CatalogueSaleBadgeProps = Readonly<{
  label: string;
  className?: string;
}>;

export function CatalogueSaleBadge({ label, className }: CatalogueSaleBadgeProps) {
  return (
    <span
      data-cy="catalog-sale-badge"
      className={cn(
        "absolute left-2 top-2 z-10 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-destructive-foreground shadow-sm",
        className,
      )}
    >
      {label}
    </span>
  );
}
