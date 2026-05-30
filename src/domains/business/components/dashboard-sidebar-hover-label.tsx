import { cn } from "@/shared/lib/utils";

type DashboardSidebarHoverLabelProps = Readonly<{
  label: string;
  className?: string;
}>;

export function DashboardSidebarHoverLabel({
  label,
  className,
}: DashboardSidebarHoverLabelProps) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute left-[calc(100%+0.625rem)] top-1/2 z-[100] -translate-y-1/2",
        "whitespace-nowrap rounded-full bg-neutral-900 px-3 py-1.5 text-sm font-medium leading-none text-white shadow-md",
        "opacity-0 transition-opacity duration-150",
        "group-hover/sidebar-item:opacity-100",
        className,
      )}
      aria-hidden
    >
      {label}
    </span>
  );
}

export function dashboardSidebarItemShellClassName(className?: string) {
  return cn("group/sidebar-item relative", className);
}
