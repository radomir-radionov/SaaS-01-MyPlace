import {getTranslations, setRequestLocale} from "next-intl/server";
import {Badge} from "@/shared/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {DashboardOverviewRoleBanner} from "@/domains/business/components/dashboard-overview-role-banner";
import {DashboardOverviewQuickActions} from "@/domains/business/components/dashboard-overview-quick-actions";

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

/**
 * Example dashboard payload — replace with `fetch` to `/api/*` or props from a
 * loader once business metrics and activity feeds exist.
 */
const EXAMPLE_OVERVIEW = {
  metrics: [
    {id: "pageViews" as const, value: "1,248", trend: "+12%"},
    {id: "bookings" as const, value: "18", trend: "−3"},
    {id: "revenue" as const, value: "$4,290", trend: "+8%"},
  ],
  activities: [
    {titleKey: "overview.activity1Title", metaKey: "overview.activity1Meta"},
    {titleKey: "overview.activity2Title", metaKey: "overview.activity2Meta"},
    {titleKey: "overview.activity3Title", metaKey: "overview.activity3Meta"},
  ] as const,
} as const;

const METRIC_LABEL_KEYS: Record<(typeof EXAMPLE_OVERVIEW.metrics)[number]["id"], string> = {
  pageViews: "overview.pageViewsLabel",
  bookings: "overview.bookingsLabel",
  revenue: "overview.revenueLabel",
};

export default async function DashboardPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations("dashboard");

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{t("title")}</h1>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
          <Badge variant="secondary" className="w-fit shrink-0">
            {t("overview.exampleBadge")}
          </Badge>
          <p className="text-sm text-muted-foreground">{t("overview.exampleIntro")}</p>
        </div>
        <div className="mt-4">
          <DashboardOverviewRoleBanner />
        </div>
      </div>

      <section aria-labelledby="overview-kpis-heading" className="space-y-3">
        <h2 id="overview-kpis-heading" className="text-lg font-semibold">
          {t("overview.kpisTitle")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {EXAMPLE_OVERVIEW.metrics.map((row) => (
            <Card key={row.id}>
              <CardHeader className="pb-2">
                <CardDescription>{t(METRIC_LABEL_KEYS[row.id])}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{row.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium tabular-nums text-foreground">{row.trend}</span>
                  <span aria-hidden="true"> · </span>
                  {t("overview.deltaHint")}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("overview.activityTitle")}</CardTitle>
            <CardDescription>{t("overview.activityFeedHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4 text-sm">
              {EXAMPLE_OVERVIEW.activities.map((item, index) => (
                <li
                  key={item.titleKey}
                  className="border-b border-border pb-4 last:border-0 last:pb-0"
                >
                  <p className="font-medium leading-snug">{t(item.titleKey)}</p>
                  <p className="mt-1 text-muted-foreground">{t(item.metaKey)}</p>
                  <p className="mt-1 text-xs text-muted-foreground/80 font-mono">
                    {t("overview.activityRowShape", {index: index + 1})}
                  </p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <DashboardOverviewQuickActions />
      </div>
    </div>
  );
}
