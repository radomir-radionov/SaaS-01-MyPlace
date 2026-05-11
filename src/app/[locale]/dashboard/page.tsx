"use client";

import {Button} from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {Plus, Users, DollarSign, Clock, Settings, Upload} from "lucide-react";
import {Input} from "@/shared/components/ui/input";
import {Label} from "@/shared/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import {Textarea} from "@/shared/components/ui/textarea";
import {useBusinessBySlug, useServicesByBusinessId} from "@/domains/business/queries";
import {Link} from "@/shared/i18n/navigation";
import {useTranslations} from "next-intl";

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const {data: business, isLoading: businessLoading} = useBusinessBySlug("luxe-salon");
  const {data: services = []} = useServicesByBusinessId(business?.id);

  if (businessLoading || !business) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <p className="text-muted-foreground">
          {businessLoading ? t("loading") : t("businessMissing")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">
            {t("welcome", {name: business.name})}
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Settings className="mr-2 size-4" />
                {t("editProfile")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>{t("editDialogTitle")}</DialogTitle>
                <DialogDescription>{t("editDialogDescription")}</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">{t("businessName")}</Label>
                  <Input id="name" defaultValue={business.name} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="desc">{t("description")}</Label>
                  <Textarea id="desc" defaultValue={business.description} />
                </div>
                <div className="grid gap-2">
                  <Label>{t("logo")}</Label>
                  <div className="flex items-center gap-4">
                    <div className="size-16 rounded-lg border bg-muted overflow-hidden">
                      {business.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={business.logo}
                          alt="Logo"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                          {t("noLogo")}
                        </div>
                      )}
                    </div>
                    <Button variant="secondary" size="sm">
                      <Upload className="mr-2 size-4" />
                      {t("uploadNew")}
                    </Button>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">{t("saveChanges")}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Link href={`/business/${business.slug}`}>
            <Button className="shrink-0">
              <Plus className="mr-2 size-4" />
              {t("viewPage")}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("totalRevenue")}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$1,234.00</div>
            <p className="text-xs text-muted-foreground">{t("revenueHint")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("clients")}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">573</div>
            <p className="text-xs text-muted-foreground">{t("clientsHint")}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{t("yourServices")}</CardTitle>
              <CardDescription>{t("yourServicesHint")}</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              {t("manageAll")}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {services.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t("noServices")}</p>
              ) : (
                services.map((service) => (
                  <div
                    key={service.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <div className="font-medium">{service.name}</div>
                      <div className="text-sm text-muted-foreground flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />{" "}
                          {t("durationMinutes", {
                            minutes: String(service.duration ?? ""),
                          })}
                        </span>
                        <span className="font-semibold text-foreground">${service.price}</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      {t("edit")}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
          <CardHeader>
            <CardTitle>{t("shareTitle")}</CardTitle>
            <CardDescription>{t("shareDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                value={`/business/${business.slug}`}
                readOnly
                className="bg-background"
              />
              <Button variant="secondary">{t("copy")}</Button>
            </div>
            <div className="mt-4 pt-4 border-t border-primary/10">
              <p className="text-sm text-muted-foreground mb-3">{t("embedHint")}</p>
              <code className="block bg-background p-2 rounded text-xs font-mono text-muted-foreground">
                &lt;script src=&quot;bookeasy.com/widget.js&quot;&gt;&lt;/script&gt;
              </code>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
