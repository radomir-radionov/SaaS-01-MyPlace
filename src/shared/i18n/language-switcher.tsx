"use client";

import {useLocale, useTranslations} from "next-intl";
import {usePathname, useRouter} from "@/shared/i18n/navigation";
import {useSearchParams} from "next/navigation";
import {cn} from "@/shared/lib/utils";

import {routing} from "@/shared/i18n/routing";

type AppLocale = (typeof routing.locales)[number];

function buildQuery(searchParams: URLSearchParams): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of searchParams.entries()) {
    result[key] = value;
  }
  return result;
}

type LanguageSwitcherProps = {
  /** Optional wrapper classes (e.g. positioning) without changing the select styling. */
  className?: string;
  /** Optional id for the select, e.g. to pair with an external <Label htmlFor="…">. */
  selectId?: string;
};

export function LanguageSwitcher({className, selectId}: LanguageSwitcherProps) {
  const locale = useLocale();
  const t = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = buildQuery(searchParams);

  return (
    <label
      className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}
    >
      <span className="sr-only">{t("languageSwitcher.label")}</span>
      <select
        id={selectId}
        name="locale"
        value={locale}
        onChange={(e) => {
          const nextLocale = e.target.value as AppLocale;
          router.replace({pathname, query}, {locale: nextLocale});
        }}
        className="bg-background border border-border rounded-md px-2 py-1 text-sm"
        aria-label={t("languageSwitcher.label")}
      >
        {routing.locales.map((l) => (
          <option key={l} value={l}>
            {t(`languageSwitcher.${l}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
