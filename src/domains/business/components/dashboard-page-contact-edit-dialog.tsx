"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { dashboardDialogPrimaryButtonClass } from "@/domains/business/components/dashboard-dialog-styles";
import type { BusinessContactDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";

type DashboardPageContactEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: BusinessContactDraft;
  onDraftChange: (draft: BusinessContactDraft) => void;
  onSave: (draft: BusinessContactDraft) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageContactEditForm({
  onOpenChange,
  draft,
  onDraftChange,
  onSave,
  isSaving,
}: Omit<DashboardPageContactEditDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const [local, setLocal] = useState(draft);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDraftChange(local);
    await onSave(local);
    onOpenChange(false);
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogHeader>
            <DialogTitle>{t("sectionContact")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-4">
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
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              variant="outline"
              className={dashboardDialogPrimaryButtonClass}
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
  ...formProps
}: DashboardPageContactEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {open ? (
          <DashboardPageContactEditForm
            key="editing"
            onOpenChange={onOpenChange}
            {...formProps}
          />
        ) : null}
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
