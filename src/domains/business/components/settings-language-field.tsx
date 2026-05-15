"use client";

import {Suspense} from "react";
import {useTranslations} from "next-intl";

import {LanguageSwitcher} from "@/shared/i18n/language-switcher";

function LanguageSwitcherFallback() {
  const t = useTranslations("common");
  return (
    <select
      id="settings-language"
      name="locale"
      disabled
      className="bg-muted border border-border rounded-md px-2 py-1 text-sm text-muted-foreground"
      aria-label={t("languageSwitcher.label")}
    >
      {(["en", "ru"] as const).map((l) => (
        <option key={l} value={l}>
          {t(`languageSwitcher.${l}`)}
        </option>
      ))}
    </select>
  );
}

export function SettingsLanguageField() {
  return (
    <Suspense fallback={<LanguageSwitcherFallback />}>
      <LanguageSwitcher className="text-foreground" selectId="settings-language" />
    </Suspense>
  );
}
