"use client";

import {Link} from "@/shared/i18n/navigation";
import {Calendar} from "lucide-react";
import {Button} from "@/shared/components/ui/button";
import {Card} from "@/shared/components/ui/card";
import {Input} from "@/shared/components/ui/input";
import {Label} from "@/shared/components/ui/label";
import {useTranslations} from "next-intl";

export default function SignUpPage() {
  const t = useTranslations("Auth");

  return (
    <div className="min-h-screen flex flex-col bg-muted/40">
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="size-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200">
                <Calendar className="size-5" />
              </div>
              <span className="font-heading font-bold text-xl tracking-tight">MyPlace</span>
            </div>
          </Link>
        </div>
      </header>
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md px-4 py-10">
          <Card className="p-8 shadow-lg border border-border">
            <div className="mb-6 text-center space-y-1">
              <h1 className="text-2xl font-heading font-bold tracking-tight">{t("signUpTitle")}</h1>
              <p className="text-sm text-muted-foreground">{t("signUpSubtitle")}</p>
            </div>

            <form className="space-y-4">
              <div>
                <Label htmlFor="phone">{t("mobilePhone")}</Label>
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder={t("phonePlaceholder")}
                  required
                />
                <p className="mt-1 text-xs text-muted-foreground">{t("phoneHint")}</p>
              </div>

              <div>
                <Label htmlFor="email">{t("email")}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t("emailPlaceholder")}
                  required
                />
                <p className="mt-1 text-xs text-muted-foreground">{t("emailHint")}</p>
              </div>

              <Button type="submit" className="w-full">
                {t("signUpSubmit")}
              </Button>
            </form>

            <p className="mt-4 text-sm text-center text-muted-foreground">
              {t("alreadyHaveAccount")}{" "}
              <Link href="/sign-in" className="text-primary hover:underline">
                {t("signIn")}
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
