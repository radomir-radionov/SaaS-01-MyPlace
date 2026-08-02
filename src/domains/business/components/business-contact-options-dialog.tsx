"use client";

import { useMemo } from "react";
import { ChevronRight, Globe, Mail, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  buildBusinessContactLinks,
  type BusinessContactLink,
} from "@/domains/business/components/business-contact-links";
import {
  getContactDisplayValue,
} from "@/domains/business/components/business-contact-copy-link";
import {
  contactDialogBrandIconClass,
  socialBrandHoverClass,
  SocialBrandIcon,
  type SocialBrand,
} from "@/domains/business/components/social-brand-icons";
import { useBusinessBySlug } from "@/domains/business/queries";
import type { BusinessPublic } from "@/domains/business/schemas";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {
  popupDialogContentClass,
  popupDialogFooterClass,
  popupDialogHeaderClass,
  popupDialogMessageClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

function ContactOptionIcon({
  brand,
  href,
}: {
  brand: SocialBrand | null;
  href: string;
}) {
  if (brand) {
    return (
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted",
          socialBrandHoverClass(brand),
        )}
      >
        <SocialBrandIcon
          brand={brand}
          className={contactDialogBrandIconClass(brand)}
        />
      </span>
    );
  }
  if (href.startsWith("tel:")) {
    return (
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-brand-muted">
        <Phone className="size-6" strokeWidth={2} aria-hidden />
      </span>
    );
  }
  if (href.startsWith("mailto:")) {
    return (
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-brand-muted">
        <Mail className="size-6" strokeWidth={2} aria-hidden />
      </span>
    );
  }
  return (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-brand-muted">
      <Globe className="size-6" strokeWidth={2} aria-hidden />
    </span>
  );
}

function ContactOptionRow({ link }: { link: BusinessContactLink }) {
  const display = getContactDisplayValue(link.href);
  const external = link.href.startsWith("http");

  return (
    <a
      href={link.href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="flex w-full items-center gap-3 rounded-xl border border-border/60 bg-card px-3.5 py-3 text-left transition-colors hover:border-border hover:bg-muted/40"
    >
      <ContactOptionIcon brand={link.brand} href={link.href} />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-foreground">
          {link.label}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {display}
        </span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-muted-foreground"
        aria-hidden
      />
    </a>
  );
}

export type BusinessContactOptionsDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  businessName?: string;
  /** When set, contact links are built without an extra fetch. */
  business?: BusinessPublic | null;
}>;

export function BusinessContactOptionsDialog({
  open,
  onOpenChange,
  slug,
  businessName,
  business: businessProp,
}: BusinessContactOptionsDialogProps) {
  const t = useTranslations("business");
  const tLoc = useTranslations("business.locationExperience");
  const { data: fetchedBusiness, isLoading } = useBusinessBySlug(
    open && !businessProp ? slug : undefined,
    {
      initialData: businessProp ?? undefined,
    },
  );
  const business = businessProp ?? fetchedBusiness ?? null;

  const links = useMemo(() => {
    if (!business) return [];
    return buildBusinessContactLinks(business, {
      instagram: t("instagram"),
      telegram: t("telegram"),
      email: t("email"),
      phone: t("phone"),
    });
  }, [business, t]);

  const titleName = businessName?.trim() || business?.name?.trim() || "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          popupDialogContentClass,
          "z-[60] max-w-md gap-0 p-0 sm:max-w-md",
        )}
      >
        <DialogHeader className={popupDialogHeaderClass}>
          <DialogTitleRow>
            <DialogTitle className="text-lg font-semibold">
              {titleName
                ? t("catalogue.detail.contactOptionsTitle", { name: titleName })
                : t("catalogue.detail.contactSeller")}
            </DialogTitle>
          </DialogTitleRow>
        </DialogHeader>
        <DialogDescription className={popupDialogMessageClass}>
          {t("catalogue.detail.contactOptionsDescription")}
        </DialogDescription>

        <div className="flex flex-col gap-1.5 px-4 pb-4">
          {isLoading && !business ? (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          ) : links.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {tLoc("contactNotProvided")}
            </p>
          ) : (
            links.map((link) => (
              <ContactOptionRow key={`${link.kind}:${link.href}`} link={link} />
            ))
          )}
        </div>

        <div className={popupDialogFooterClass}>
          <Button
            type="button"
            variant="secondary"
            className="h-10 w-full rounded-xl"
            onClick={() => onOpenChange(false)}
          >
            {t("catalogue.detail.close")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
