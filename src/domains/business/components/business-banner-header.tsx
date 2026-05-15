import { ArrowLeft } from "lucide-react";
import { Link } from "@/shared/i18n/navigation";
import { Button } from "@/shared/components/ui/button";

export type BusinessBannerHeaderProps = {
  businessName: string;
  bannerUrl?: string | null;
  backHref: string;
  backLabel: string;
  showBack?: boolean;
};

/**
 * Shared hero banner for public business routes (profile + reviews).
 * Matches the visual header on `/business/[slug]`.
 */
export function BusinessBannerHeader({
  businessName,
  bannerUrl,
  backHref,
  backLabel,
  showBack = true,
}: BusinessBannerHeaderProps) {
  return (
    <div className="h-48 md:h-64 w-full bg-slate-900 relative overflow-hidden">
      {bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={bannerUrl}
          alt={businessName}
          className="w-full h-full object-cover opacity-80"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-primary/30 to-accent/30" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
      {showBack ? (
        <Link href={backHref}>
          <Button
            variant="secondary"
            size="sm"
            className="absolute top-4 left-4 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm"
          >
            <ArrowLeft className="mr-2 size-4" />
            {backLabel}
          </Button>
        </Link>
      ) : null}
    </div>
  );
}
