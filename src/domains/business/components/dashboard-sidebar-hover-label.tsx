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
        "whitespace-nowrap rounded-full bg-black px-3 py-1.5 text-sm font-medium leading-none text-white",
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

/** Fixed-width slot so icons and logo stay aligned when the sidebar collapses. */
export function dashboardSidebarIconRailClassName(className?: string) {
  return cn("flex h-9 w-9 shrink-0 items-center justify-center", className);
}

export function dashboardSidebarNavLabelClassName(
  collapsed: boolean,
  className?: string,
) {
  return cn(
    "truncate text-left transition-[margin,opacity,width] duration-200 ease-out",
    collapsed
      ? "pointer-events-none ml-0 w-0 overflow-hidden opacity-0"
      : "ml-0 min-w-0 flex-1 opacity-100",
    className,
  );
}
