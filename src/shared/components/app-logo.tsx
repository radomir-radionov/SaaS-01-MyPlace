import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const MONOCHROME_LOGO_FILL = "#171717";
const DOORWAY_SCALE = 0.38;

export type AppLogoProps = Readonly<{
  href?: string;
  showLabel?: boolean;
  /** Applied to the wordmark when visible. */
  labelClassName?: string;
  className?: string;
  logoVariant?: "brand" | "monochrome";
}>;

type BrandLogoIconProps = Readonly<{
  size?: number;
  className?: string;
  variant?: "brand" | "monochrome";
}>;

/** Squircle with doorway cut + white M — brand gradient or monochrome for navigation chrome. */
export function BrandLogoIcon({
  size = 32,
  className,
  variant = "brand",
}: BrandLogoIconProps) {
  const fontSize = Math.round(size * 0.42);
  const radius = Math.round(size * 0.28);
  const cut = Math.round(size * DOORWAY_SCALE);

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden font-black text-white",
        variant === "brand" &&
          "bg-gradient-to-r from-primary to-price shadow-[var(--shadow-primary)]",
        className,
      )}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: variant === "monochrome" ? MONOCHROME_LOGO_FILL : undefined,
        fontSize,
      }}
      aria-hidden
    >
      <span
        className="absolute bottom-0 right-0 bg-white"
        style={{
          width: cut,
          height: cut,
          borderTopLeftRadius: Math.round(size * 0.12),
        }}
      />
      <span className="relative z-10">M</span>
    </span>
  );
}

function AppLogoContent({
  showLabel,
  labelClassName,
  logoVariant = "brand",
}: Pick<AppLogoProps, "showLabel" | "labelClassName" | "logoVariant">) {
  return (
    <>
      <BrandLogoIcon size={32} className="shrink-0" variant={logoVariant} />
      <p
        className={cn(
          "truncate font-bold tracking-tight text-foreground transition-[margin,opacity,width] duration-200 ease-out",
          showLabel
            ? "ml-0 min-w-0 flex-1 opacity-100"
            : "pointer-events-none ml-0 w-0 overflow-hidden opacity-0",
          labelClassName,
        )}
      >
        MyPlace
      </p>
    </>
  );
}

export function AppLogo({
  href = "/",
  showLabel = true,
  labelClassName,
  className,
  logoVariant = "brand",
}: AppLogoProps) {
  return (
    <Link
      href={href}
      className={cn("flex min-w-0 items-center gap-3", className)}
      title="MyPlace"
    >
      <AppLogoContent
        showLabel={showLabel}
        labelClassName={labelClassName}
        logoVariant={logoVariant}
      />
    </Link>
  );
}
