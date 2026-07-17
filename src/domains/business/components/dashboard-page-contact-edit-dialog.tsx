"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";

import {
  dashboardDialogBodyScrollClass,
  dashboardDialogFooterClass,
  dashboardDialogFormStackClass,
  dashboardDialogHeaderClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import type { BusinessContactDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

type DashboardPageContactEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: BusinessContactDraft;
  onDraftChange: (draft: BusinessContactDraft) => void;
  onSave: (draft: BusinessContactDraft) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageContactEditForm({
  open,
  onOpenChange,
  draft,
  onDraftChange,
  onSave,
  isSaving,
}: DashboardPageContactEditDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const wasOpenRef = useRef(false);
  const [local, setLocal] = useState(draft);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setLocal(draft);
    }
    wasOpenRef.current = open;
  }, [open, draft]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDraftChange(local);
    await onSave(local);
    onOpenChange(false);
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex max-h-[90vh] min-h-0 flex-col overflow-hidden"
    >
      <DialogHeader className={dashboardDialogHeaderClass}>
        <DialogTitleRow>
          <DialogTitle>{t("sectionContact")}</DialogTitle>
        </DialogTitleRow>
      </DialogHeader>
      <div className={dashboardDialogBodyScrollClass}>
        <div className={dashboardDialogFormStackClass}>
          <Field
            label={t("phoneLabel")}
            value={local.phone}
            onChange={(v) => setLocal((s) => ({ ...s, phone: v }))}
          />
          <Field
            label={t("emailLabel")}
            value={local.email}
            onChange={(v) => setLocal((s) => ({ ...s, email: v }))}
          />
          <div className="grid gap-2">
            <Label>{t("hoursLabel")}</Label>
            <Textarea
              value={local.businessHours}
              onChange={(e) =>
                setLocal((s) => ({ ...s, businessHours: e.target.value }))
              }
              rows={4}
              placeholder="Mon–Fri 9:00–18:00"
            />
          </div>
          <Field
            label={t("instagramLabel")}
            value={local.instagram}
            onChange={(v) => setLocal((s) => ({ ...s, instagram: v }))}
          />
          <Field
            label={t("telegramLabel")}
            value={local.telegram}
            onChange={(v) => setLocal((s) => ({ ...s, telegram: v }))}
          />
        </div>
      </div>
      <DialogFooter className={dashboardDialogFooterClass}>
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
        >
          {t("cancel")}
        </Button>
        <Button
          type="submit"
          variant="gradient"
          disabled={isSaving}
        >
          {isSaving ? t("saving") : t("saveSection")}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function DashboardPageContactEditDialog({
  open,
  onOpenChange,
  draft,
  ...formProps
}: DashboardPageContactEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("max-w-lg rounded-xl", popupDialogContentClass)}>
        <DashboardPageContactEditForm
          key={`${draft.email}\0${draft.phone}\0${draft.businessHours}`}
          open={open}
          onOpenChange={onOpenChange}
          draft={draft}
          {...formProps}
        />
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  value,
  onChange,
}: Readonly<{
  label: string;
  value: string;
  onChange: (value: string) => void;
}>) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
