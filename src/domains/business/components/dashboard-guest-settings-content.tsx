"use client";

import {useTranslations} from "next-intl";

import {SettingsLanguageField} from "@/domains/business/components/settings-language-field";
import {Card, CardContent} from "@/shared/components/ui/card";
import {Label} from "@/shared/components/ui/label";

export function DashboardGuestSettingsContent() {
  const t = useTranslations("dashboard.settings");

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
      </div>

      <Card>
        <CardContent className="space-y-2 pt-6">
          <Label htmlFor="settings-language">{t("languageLabel")}</Label>
          <SettingsLanguageField />
        </CardContent>
      </Card>
    </div>
  );
}
