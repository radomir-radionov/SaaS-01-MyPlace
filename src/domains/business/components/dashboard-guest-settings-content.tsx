"use client";

import {useTranslations} from "next-intl";

import {CookiePreferencesButton} from "@/domains/marketing/components/cookie-consent-banner";
import {SettingsLanguageField} from "@/domains/business/components/settings-language-field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {Label} from "@/shared/components/ui/label";

export function DashboardGuestSettingsContent() {
  const t = useTranslations("dashboard.settings");
  const tc = useTranslations("cookieConsent.settings");

  return (
    <div className="w-full space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
      </div>

      <Card>
        <CardContent className="space-y-2 pt-6">
          <Label htmlFor="settings-language">{t("languageLabel")}</Label>
          <SettingsLanguageField />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tc("title")}</CardTitle>
          <CardDescription>{tc("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <CookiePreferencesButton />
        </CardContent>
      </Card>
    </div>
  );
}
