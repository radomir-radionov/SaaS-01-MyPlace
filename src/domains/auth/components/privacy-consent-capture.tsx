"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import {
  PrivacyConsentField,
} from "@/domains/auth/components/auth-legal";
import { useRecordPrivacyConsent } from "@/domains/auth/mutations/use-record-privacy-consent";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { Button } from "@/shared/components/ui/button";
import { Link, useRouter } from "@/shared/i18n/navigation";

export function PrivacyConsentCapture() {
  const [acceptedPrivacyPolicy, setAcceptedPrivacyPolicy] = React.useState(false);
  const t = useTranslations("Auth");
  const router = useRouter();
  const { data: user, isSessionLoading } = useCurrentUser();
  const recordConsent = useRecordPrivacyConsent();

  if (isSessionLoading) {
    return null;
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        <p>{t("privacyConsentSignInRequired")}</p>
        <Button asChild className="mt-3" variant="outline" size="sm">
          <Link href="/sign-up">{t("signUp")}</Link>
        </Button>
      </div>
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!acceptedPrivacyPolicy) {
      toast.error(t("privacyConsentRequired"));
      return;
    }

    recordConsent.mutate(undefined, {
      onSuccess: () => {
        toast.success(t("privacyConsentRecorded"));
        router.replace("/");
      },
      onError: (error) => {
        toast.error(
          error instanceof Error ? error.message : t("authErrorGeneric"),
        );
      },
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-border bg-background p-4 shadow-sm"
    >
      <PrivacyConsentField
        checked={acceptedPrivacyPolicy}
        onCheckedChange={setAcceptedPrivacyPolicy}
        disabled={recordConsent.isPending}
        id="privacy-consent-capture"
      />
      <Button
        type="submit"
        className="mt-4 w-full"
        disabled={!acceptedPrivacyPolicy || recordConsent.isPending}
      >
        {recordConsent.isPending ? t("privacyConsentSubmitting") : t("privacyConsentSubmit")}
      </Button>
    </form>
  );
}
