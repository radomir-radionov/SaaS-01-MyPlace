import Link from "next/link";
import {AlertCircle} from "lucide-react";

import {Button} from "@/shared/components/ui/button";
import {Card, CardContent} from "@/shared/components/ui/card";
/**
 * Fallback when no closer `not-found` applies (e.g. outside `[locale]`).
 * Sends users to the default locale home; `/` also redirects by Accept-Language/cookie.
 */
export default function GlobalNotFound() {
  const homeHref = "/";

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-muted/30">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2 items-center">
            <AlertCircle className="h-8 w-8 text-destructive shrink-0" aria-hidden />
            <h1 className="text-2xl font-bold text-foreground">404 Page Not Found</h1>
          </div>
          <p className="mt-4 text-sm text-muted-foreground mb-6">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
          <Button asChild>
            <Link href={homeHref}>Back to Home</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
