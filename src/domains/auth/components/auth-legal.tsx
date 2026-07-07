"use client";

import { useTranslations } from "next-intl";

import { authLinkClassName } from "@/domains/auth/components/auth-control-styles";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

type PrivacyConsentFieldProps = Readonly<{
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
}>;

export function PrivacyConsentField({
  checked,
  onCheckedChange,
  disabled = false,
  id = "privacy-consent",
}: PrivacyConsentFieldProps) {
  const t = useTranslations("Auth");

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-muted/20 p-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onCheckedChange(event.currentTarget.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-neutral-300 accent-neutral-950"
        required
      />
      <label htmlFor={id} className="text-sm leading-snug text-muted-foreground">
        {t("privacyConsentLabel")}{" "}
        <Link
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className={cn(authLinkClassName, "font-medium")}
        >
          {t("privacyPolicyLink")}
        </Link>
      </label>
    </div>
  );
}

export function AuthLegalFooter() {
  const tc = useTranslations("common");

  return (
    <p className="mt-6 text-center text-xs text-muted-foreground">
      <Link href="/privacy" className={authLinkClassName}>
        {tc("footer.privacy")}
      </Link>
      {" · "}
      <Link href="/help/contact" className={authLinkClassName}>
        {tc("footer.support")}
      </Link>
    </p>
  );
}
