import {getTranslations} from "next-intl/server";
import {Link} from "@/shared/i18n/navigation";
import {Card, CardContent} from "@/shared/components/ui/card";
import {Button} from "@/shared/components/ui/button";
import {AlertCircle} from "lucide-react";

export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/30">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 items-center">
            <AlertCircle className="h-8 w-8 text-destructive shrink-0" />
            <h1 className="text-2xl font-bold text-foreground">{t("title")}</h1>
          </div>
          <p className="mt-4 text-sm text-muted-foreground mb-6">{t("description")}</p>
          <Button asChild>
            <Link href="/">{t("backHome")}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
