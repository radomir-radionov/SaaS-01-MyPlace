"use client";

import {useEffect, useState, useSyncExternalStore, type ComponentProps} from "react";
import {ShieldCheck} from "lucide-react";
import {useTranslations} from "next-intl";
import {toast} from "sonner";

import {
  COOKIE_CONSENT_PREFERENCES_EVENT,
  createAcceptAllCookieConsent,
  createCustomCookieConsent,
  createRejectOptionalCookieConsent,
  getOptionalCookieConsentCategories,
  openCookiePreferences,
  type OptionalCookieConsentCategory,
  useCookieConsent,
} from "@/domains/marketing/lib/cookie-consent";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import {Button} from "@/shared/components/ui/button";
import {Card} from "@/shared/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {Label} from "@/shared/components/ui/label";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogFooterClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import {cn} from "@/shared/lib/utils";

type OptionalPreferences = Record<OptionalCookieConsentCategory, boolean>;

const optionalCategories = getOptionalCookieConsentCategories();
const subscribeToHydration = () => () => {};
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

function getOptionalPreferences(
  consent: ReturnType<typeof useCookieConsent>["consent"],
): OptionalPreferences {
  return {
    analytics: consent?.categories.analytics ?? false,
    marketing: consent?.categories.marketing ?? false,
  };
}

function PreferenceToggle({
  checked,
  description,
  id,
  onCheckedChange,
  title,
}: Readonly<{
  checked: boolean;
  description: string;
  id: string;
  onCheckedChange: (checked: boolean) => void;
  title: string;
}>) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border bg-background p-4">
      <div className="space-y-1">
        <Label htmlFor={id} className="text-sm font-semibold">
          {title}
        </Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onCheckedChange(event.currentTarget.checked)}
        className="mt-1 h-5 w-5 shrink-0 rounded border-neutral-300 accent-neutral-950"
      />
    </div>
  );
}

function NecessaryCookiesNotice() {
  const t = useTranslations("cookieConsent");

  return (
    <div className="rounded-xl border bg-muted/30 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {t("categories.necessary.title")}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("categories.necessary.description")}
          </p>
        </div>
        <span className="shrink-0 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
          {t("categories.necessary.alwaysOn")}
        </span>
      </div>
    </div>
  );
}

export function CookiePreferencesButton({
  className,
  variant = "outline",
}: Readonly<{
  className?: string;
  variant?: ComponentProps<typeof Button>["variant"];
}>) {
  const t = useTranslations("cookieConsent");

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      onClick={openCookiePreferences}
    >
      {t("settings.action")}
    </Button>
  );
}

export function CookieConsentBanner() {
  const t = useTranslations("cookieConsent");
  const {consent, hasStoredConsent, saveConsent} = useCookieConsent();
  const hasHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [preferences, setPreferences] = useState<OptionalPreferences>(() =>
    getOptionalPreferences(consent),
  );

  useEffect(() => {
    function handleOpenPreferences() {
      setPreferences(getOptionalPreferences(consent));
      setPreferencesOpen(true);
    }

    window.addEventListener(COOKIE_CONSENT_PREFERENCES_EVENT, handleOpenPreferences);
    return () => {
      window.removeEventListener(
        COOKIE_CONSENT_PREFERENCES_EVENT,
        handleOpenPreferences,
      );
    };
  }, [consent]);

  function acceptAll() {
    saveConsent(createAcceptAllCookieConsent());
    setPreferencesOpen(false);
  }

  function rejectOptional() {
    saveConsent(createRejectOptionalCookieConsent());
    setPreferencesOpen(false);
  }

  function savePreferences() {
    saveConsent(createCustomCookieConsent(preferences));
    setPreferencesOpen(false);
    toast.success(t("dialog.savedToast"));
  }

  const showBanner = hasHydrated && !hasStoredConsent;

  return (
    <>
      {showBanner ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 px-4 sm:bottom-6 sm:px-6">
          <div className="mx-auto flex w-full max-w-app justify-center">
            <Card className="pointer-events-auto w-full max-w-4xl border-border/80 bg-background/95 p-5 shadow-2xl backdrop-blur sm:p-6">
              <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {t("banner.eyebrow")}
                  </div>
                  <div className="space-y-2">
                    <h2 className="font-heading text-xl font-semibold tracking-tight">
                      {t("banner.title")}
                    </h2>
                    <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
                      {t("banner.description")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                  <Button type="button" onClick={acceptAll}>
                    {t("banner.acceptAll")}
                  </Button>
                  <Button type="button" variant="outline" onClick={rejectOptional}>
                    {t("banner.rejectOptional")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setPreferences(getOptionalPreferences(consent));
                      setPreferencesOpen(true);
                    }}
                  >
                    {t("banner.customize")}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      <Dialog open={preferencesOpen} onOpenChange={setPreferencesOpen}>
        <DialogContent className={cn("max-h-[calc(100vh-2rem)] max-w-2xl rounded-xl", popupDialogContentClass)}>
          <DialogHeader className={cn(popupDialogHeaderClass, "border-b pb-4")}>
            <DialogTitleRow>
              <DialogTitle className="font-heading text-2xl">
                {t("dialog.title")}
              </DialogTitle>
            </DialogTitleRow>
            <DialogDescription className="leading-6">
              {t("dialog.description")}
            </DialogDescription>
          </DialogHeader>

          <div className={cn(popupDialogBodyClass, "pb-4")}>
            <div className="space-y-4">
            <NecessaryCookiesNotice />

            <Accordion
              type="multiple"
              defaultValue={[...optionalCategories]}
              className="rounded-xl border px-4"
            >
              {optionalCategories.map((category) => {
                const inputId = `cookie-consent-${category}`;
                return (
                  <AccordionItem key={category} value={category}>
                    <AccordionTrigger className="text-left">
                      {t(`categories.${category}.title`)}
                    </AccordionTrigger>
                    <AccordionContent>
                      <PreferenceToggle
                        id={inputId}
                        title={t(`categories.${category}.title`)}
                        description={t(`categories.${category}.description`)}
                        checked={preferences[category]}
                        onCheckedChange={(checked) =>
                          setPreferences((current) => ({
                            ...current,
                            [category]: checked,
                          }))
                        }
                      />
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
            </div>
          </div>

          <DialogFooter className={cn(popupDialogFooterClass, "bg-muted/30 sm:gap-2")}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreferencesOpen(false)}
            >
              {t("dialog.cancel")}
            </Button>
            <Button type="button" variant="secondary" onClick={rejectOptional}>
              {t("banner.rejectOptional")}
            </Button>
            <Button type="button" onClick={savePreferences}>
              {t("dialog.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
