"use client";

import {useEffect} from "react";
import {useTranslations} from "next-intl";
import {AlertTriangle} from "lucide-react";

import {Link} from "@/shared/i18n/navigation";
import {Button} from "@/shared/components/ui/button";
import {Card, CardContent} from "@/shared/components/ui/card";

export default function Error({
  error,
  reset,
}: Readonly<{
  error: Error & {digest?: string};
  reset: () => void;
}>) {
  const t = useTranslations("errorPage");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/30">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 items-center">
            <AlertTriangle className="h-8 w-8 text-destructive shrink-0" aria-hidden />
            <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
          </div>
          <p className="mt-4 text-sm text-muted-foreground mb-6">{t("description")}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" onClick={() => reset()}>
              {t("tryAgain")}
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/">{t("backHome")}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
