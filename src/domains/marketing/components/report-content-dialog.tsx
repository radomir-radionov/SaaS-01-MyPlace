"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import type { ContentReportReason, ContentReportTarget } from "@/domains/marketing/schemas/report";
import { useSubmitContentReport } from "@/domains/marketing/mutations/use-submit-content-report";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogFooterClass,
  popupDialogFormStackBottomClass,
  popupDialogFormStackClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Textarea } from "@/shared/components/ui/textarea";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const REPORT_REASONS: ContentReportReason[] = [
  "spam",
  "fraud",
  "illegal",
  "harassment",
  "other",
];

type ReportContentDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ContentReportTarget;
  title: string;
}>;

export function ReportContentDialog({
  open,
  onOpenChange,
  target,
  title,
}: ReportContentDialogProps) {
  const t = useTranslations("report");
  const access = useConsumerAccess();
  const submitReport = useSubmitContentReport();
  const [reason, setReason] = React.useState<ContentReportReason>("spam");
  const [details, setDetails] = React.useState("");

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setReason("spam");
      setDetails("");
    }
    onOpenChange(nextOpen);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedDetails = details.trim();
    submitReport.mutate(
      {
        ...target,
        reason,
        ...(trimmedDetails.length > 0 ? { details: trimmedDetails } : {}),
      },
      {
        onSuccess: () => {
          toast.success(t("reportSuccess"));
          handleOpenChange(false);
        },
        onError: (error) => {
          toast.error(
            error instanceof Error ? error.message : t("reportError"),
          );
        },
      },
    );
  }

  if (access.isGuest) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className={cn("max-w-md rounded-xl", popupDialogContentClass)}>
          <DialogHeader className={popupDialogHeaderClass}>
            <DialogTitleRow>
              <DialogTitle>{title}</DialogTitle>
            </DialogTitleRow>
            <DialogDescription className="mt-2 leading-6">
              {t("reportSignInRequired")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className={cn(popupDialogFooterClass, "sm:gap-2")}>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              {t("reportCancel")}
            </Button>
            <Button asChild>
              <Link href="/sign-in">{t("reportSignInCta")}</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={cn("max-w-md rounded-xl", popupDialogContentClass)}>
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <DialogHeader className={popupDialogHeaderClass}>
            <DialogTitleRow>
              <DialogTitle>{title}</DialogTitle>
            </DialogTitleRow>
            <DialogDescription className="mt-2 leading-6">
              {t("reportDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className={popupDialogBodyClass}>
            <div
              className={cn(
                popupDialogFormStackClass,
                popupDialogFormStackBottomClass,
                "gap-4",
              )}
            >
              <div className="space-y-2">
                <Label htmlFor="report-reason">{t("reportReasonLabel")}</Label>
                <Select
                  value={reason}
                  onValueChange={(value) => setReason(value as ContentReportReason)}
                >
                  <SelectTrigger id="report-reason" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REPORT_REASONS.map((value) => (
                      <SelectItem key={value} value={value}>
                        {t(`reasons.${value}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="report-details">{t("reportDetailsLabel")}</Label>
                <Textarea
                  id="report-details"
                  value={details}
                  onChange={(event) => setDetails(event.currentTarget.value)}
                  placeholder={t("reportDetailsPlaceholder")}
                  rows={4}
                  maxLength={2000}
                />
              </div>
            </div>
          </div>

          <DialogFooter className={cn(popupDialogFooterClass, "sm:gap-2")}>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitReport.isPending}
            >
              {t("reportCancel")}
            </Button>
            <Button type="submit" disabled={submitReport.isPending}>
              {submitReport.isPending ? t("reportSubmitting") : t("reportSubmit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
