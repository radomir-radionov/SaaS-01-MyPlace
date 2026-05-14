import {getTranslations, setRequestLocale} from "next-intl/server";
import {Badge} from "@/shared/components/ui/badge";
import {Button} from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {Input} from "@/shared/components/ui/input";
import {Label} from "@/shared/components/ui/label";
import {DashboardTeamCard} from "@/domains/business/components/dashboard-team-card";

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

/**
 * Example settings payload — replace with `fetch` to `/api/*` once profile and
 * preferences endpoints exist.
 */
const EXAMPLE_SETTINGS = {
  account: {
    displayName: "Alex Johnson",
    email: "alex.johnson@example.com",
    provider: "Google",
  },
  preferences: {
    timezone: "Europe/Belgrade",
  },
  publicPage: {
    slug: "myplace-demo-cafe",
    customDomain: "",
  },
  notifications: [
    {id: "bookings" as const, enabled: true},
    {id: "reviews" as const, enabled: true},
    {id: "digest" as const, enabled: false},
  ] as const,
} as const;

const NOTIFICATION_LABEL_KEYS: Record<
  (typeof EXAMPLE_SETTINGS.notifications)[number]["id"],
  "settings.notifyBookings" | "settings.notifyReviews" | "settings.notifyDigest"
> = {
  bookings: "settings.notifyBookings",
  reviews: "settings.notifyReviews",
  digest: "settings.notifyDigest",
};

export default async function DashboardSettingsPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations("dashboard");

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("settings.title")}</h1>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
          <Badge variant="secondary" className="w-fit shrink-0">
            {t("settings.exampleBadge")}
          </Badge>
          <p className="text-sm text-muted-foreground">{t("settings.exampleIntro")}</p>
        </div>
      </div>

      <DashboardTeamCard />

      <Card>
        <CardHeader>
          <CardTitle>{t("settings.accountTitle")}</CardTitle>
          <CardDescription>{t("settings.accountDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="settings-example-display-name">{t("settings.displayNameLabel")}</Label>
            <Input
              id="settings-example-display-name"
              readOnly
              defaultValue={EXAMPLE_SETTINGS.account.displayName}
              className="bg-muted/50"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-example-email">{t("settings.emailLabel")}</Label>
            <Input
              id="settings-example-email"
              readOnly
              defaultValue={EXAMPLE_SETTINGS.account.email}
              className="bg-muted/50"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-example-provider">{t("settings.providerLabel")}</Label>
            <Input
              id="settings-example-provider"
              readOnly
              defaultValue={EXAMPLE_SETTINGS.account.provider}
              className="bg-muted/50"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("settings.preferencesTitle")}</CardTitle>
          <CardDescription>{t("settings.preferencesDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="settings-example-language">{t("settings.languageLabel")}</Label>
            <Input
              id="settings-example-language"
              readOnly
              defaultValue={t("settings.exampleLanguageValue")}
              className="bg-muted/50"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-example-timezone">{t("settings.timezoneLabel")}</Label>
            <Input
              id="settings-example-timezone"
              readOnly
              defaultValue={EXAMPLE_SETTINGS.preferences.timezone}
              className="bg-muted/50"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("settings.publicPageTitle")}</CardTitle>
          <CardDescription>{t("settings.publicPageDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="settings-example-slug">{t("settings.slugLabel")}</Label>
            <Input
              id="settings-example-slug"
              readOnly
              defaultValue={EXAMPLE_SETTINGS.publicPage.slug}
              className="bg-muted/50 font-mono text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-example-domain">{t("settings.domainLabel")}</Label>
            <Input
              id="settings-example-domain"
              readOnly
              placeholder={t("settings.domainPlaceholder")}
              defaultValue={EXAMPLE_SETTINGS.publicPage.customDomain}
              className="bg-muted/50 font-mono text-sm"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("settings.notificationsTitle")}</CardTitle>
          <CardDescription>{t("settings.notificationsDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border rounded-lg border">
            {EXAMPLE_SETTINGS.notifications.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span className="font-medium">{t(NOTIFICATION_LABEL_KEYS[row.id])}</span>
                <Badge variant={row.enabled ? "default" : "outline"}>
                  {row.enabled ? t("settings.on") : t("settings.off")}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">{t("settings.saveHint")}</p>
          <Button type="button" disabled className="sm:w-auto">
            {t("settings.saveDisabled")}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
