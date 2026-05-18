import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

export type AppLogoProps = Readonly<{
  href?: string;
  showLabel?: boolean;
  /** Applied to the wordmark when visible. */
  labelClassName?: string;
  className?: string;
}>;

function AppLogoContent({
  showLabel,
  labelClassName,
}: Pick<AppLogoProps, "showLabel" | "labelClassName">) {
  return (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-primary text-sm font-black text-white">
        M
      </span>
      {showLabel ? (
        <p
          className={cn(
            "truncate font-bold tracking-tight text-brand-text",
            labelClassName,
          )}
        >
          MyPlace
        </p>
      ) : null}
    </>
  );
}

export function AppLogo({
  href = "/",
  showLabel = true,
  labelClassName,
  className,
}: AppLogoProps) {
  return (
    <Link
      href={href}
      className={cn("flex min-w-0 items-center gap-3", className)}
      title="MyPlace"
    >
      <AppLogoContent showLabel={showLabel} labelClassName={labelClassName} />
    </Link>
  );
}
