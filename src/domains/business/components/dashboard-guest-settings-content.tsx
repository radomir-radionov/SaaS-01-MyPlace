"use client";

import {useTranslations} from "next-intl";

import {useCurrentUser} from "@/domains/auth/queries/use-current-user";
import {CookiePreferencesButton} from "@/domains/marketing/components/cookie-consent-banner";
import {SettingsLanguageField} from "@/domains/business/components/settings-language-field";
import {Link} from "@/shared/i18n/navigation";
import {Button} from "@/shared/components/ui/button";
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
  const {data: user} = useCurrentUser();
  const isPlatformAdmin = Boolean(user?.isPlatformAdmin);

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

      {isPlatformAdmin ? (
        <Card>
          <CardHeader>
            <CardTitle>Platform admin</CardTitle>
            <CardDescription>
              Review contact and report messages submitted through the app.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/support-inbox">Open support inbox</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
