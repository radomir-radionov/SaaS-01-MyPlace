"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import {
  dashboardDialogBodyScrollClass,
  dashboardDialogFooterActionsClass,
  dashboardDialogFooterClass,
  dashboardDialogFormStackBottomClass,
  dashboardDialogFormStackClass,
  dashboardDialogHeaderClass,
} from "@/domains/business/components/dashboard-dialog-styles";
import type { BusinessContactDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import {
  readVisitDialogDraft,
  writeVisitDialogDraft,
  writeVisitDialogOpen,
} from "@/domains/business/lib/visit-dialog-session";
import type { MapCenter } from "@/domains/business/lib/map-embed";
import { BusinessAddressLocationPicker } from "@/domains/business/components/business-address-location-picker";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { popupDialogContentClass } from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

type DashboardPageContactEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessId: number;
  draft: BusinessContactDraft;
  onDraftChange: (draft: BusinessContactDraft) => void;
  onSave: (draft: BusinessContactDraft) => Promise<void>;
  isSaving: boolean;
}>;

function DashboardPageContactEditForm({
  open,
  onOpenChange,
  businessId,
  draft,
  onDraftChange,
  onSave,
  isSaving,
}: DashboardPageContactEditDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");
  const wasOpenRef = useRef(false);
  const initialDraftRef = useRef(draft);
  const [local, setLocal] = useState(draft);
  const [pickerEpoch, setPickerEpoch] = useState(0);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const restored =
        readVisitDialogDraft(businessId) ?? draft;
      setLocal(restored);
      initialDraftRef.current = draft;
      setPickerEpoch((epoch) => epoch + 1);
    }
    wasOpenRef.current = open;
  }, [open, draft, businessId]);

  useEffect(() => {
    if (!open) return;
    writeVisitDialogDraft(businessId, local);
  }, [open, businessId, local]);

  const handleMapCenterChange = useCallback((center: MapCenter | null) => {
    setLocal((s) => {
      const mapLatitude = center?.lat ?? null;
      const mapLongitude = center?.lon ?? null;
      if (s.mapLatitude === mapLatitude && s.mapLongitude === mapLongitude) {
        return s;
      }
      return { ...s, mapLatitude, mapLongitude };
    });
  }, []);

  function closeDialog() {
    writeVisitDialogOpen(businessId, false);
    onOpenChange(false);
  }

  function handleCancel() {
    onDraftChange(initialDraftRef.current);
    closeDialog();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onDraftChange(local);
    await onSave(local);
    closeDialog();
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
        <div
          className={cn(
            dashboardDialogFormStackClass,
            dashboardDialogFormStackBottomClass,
          )}
        >
          <div className="grid gap-2">
            <Label htmlFor="visit-address">{t("addressLabel")}</Label>
            <BusinessAddressLocationPicker
              key={pickerEpoch}
              id="visit-address"
              value={local.address}
              onChange={(address) => setLocal((s) => ({ ...s, address }))}
              mapLatitude={local.mapLatitude}
              mapLongitude={local.mapLongitude}
              onMapCenterChange={handleMapCenterChange}
              disabled={isSaving}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="visit-hours">{t("hoursLabel")}</Label>
            <Textarea
              id="visit-hours"
              value={local.businessHours}
              onChange={(e) =>
                setLocal((s) => ({ ...s, businessHours: e.target.value }))
              }
              rows={4}
              placeholder={t("hoursPlaceholder")}
            />
          </div>
        </div>
      </div>
      <DialogFooter
        className={cn(dashboardDialogFooterClass, dashboardDialogFooterActionsClass)}
      >
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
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
  businessId,
  draft,
  ...formProps
}: DashboardPageContactEditDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        writeVisitDialogOpen(businessId, nextOpen);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className={cn("max-w-xl rounded-xl", popupDialogContentClass)}
        onFocusOutside={(event) => {
          // Keep open when user verifies address in Yandex Maps (new tab).
          event.preventDefault();
        }}
        onInteractOutside={(event) => {
          const original = event.detail.originalEvent;
          const target = original?.target ?? event.target;
          if (
            target instanceof Element &&
            target.closest('a[target="_blank"]')
          ) {
            event.preventDefault();
          }
        }}
      >
        <DashboardPageContactEditForm
          open={open}
          onOpenChange={onOpenChange}
          businessId={businessId}
          draft={draft}
          {...formProps}
        />
      </DialogContent>
    </Dialog>
  );
}
