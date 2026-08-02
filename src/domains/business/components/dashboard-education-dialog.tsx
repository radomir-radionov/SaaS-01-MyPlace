"use client";

import { useTranslations } from "next-intl";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTitleRow,
} from "@/shared/components/ui/dialog";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogHeaderClass,
  popupDialogMessageClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

export const EDUCATION_NAV_HREF = "__education__";

const LOOM_EDUCATION_VIDEO_ID = "a4835e66f5864ceba9ec088843a5c659";

const LOOM_EMBED_SRC = `https://www.loom.com/embed/${LOOM_EDUCATION_VIDEO_ID}`;

type DashboardEducationDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>;

export function DashboardEducationDialog({
  open,
  onOpenChange,
}: DashboardEducationDialogProps) {
  const t = useTranslations("dashboard.layout");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-w-3xl rounded-xl",
          popupDialogContentClass,
          "flex max-h-[90vh] flex-col",
        )}
      >
        <DialogHeader className={popupDialogHeaderClass}>
          <DialogTitleRow>
            <DialogTitle>{t("educationDialogTitle")}</DialogTitle>
          </DialogTitleRow>
        </DialogHeader>
        <DialogDescription className={popupDialogMessageClass}>
          {t("educationDialogDescription")}
        </DialogDescription>
        <div className={cn(popupDialogBodyClass, "pb-4")}>
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
            {open ? (
              <iframe
                src={LOOM_EMBED_SRC}
                title={t("education")}
                allowFullScreen
                className="absolute inset-0 size-full"
              />
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
