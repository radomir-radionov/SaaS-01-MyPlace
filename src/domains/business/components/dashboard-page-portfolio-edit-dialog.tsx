"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type { BusinessPublic } from "@/domains/business/schemas";
import { mergeSocialLinksWithPortfolio } from "@/domains/business/lib/portfolio-gallery";
import { useUpdateBusiness } from "@/domains/business/mutations";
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

const MAX_IMAGES = 6;

type DashboardPagePortfolioEditDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  business: BusinessPublic;
  slug: string;
  initialImages: string[];
  previewOnly?: boolean;
}>;

function DashboardPagePortfolioEditForm({
  onOpenChange,
  business,
  slug,
  initialImages,
  previewOnly = false,
}: Omit<DashboardPagePortfolioEditDialogProps, "open">) {
  const t = useTranslations("dashboard.pages.workspace");
  const updateBusiness = useUpdateBusiness(business.id, slug);
  const [urls, setUrls] = useState<string[]>(() =>
    initialImages.length > 0 ? [...initialImages] : [""],
  );

  function updateUrl(index: number, value: string) {
    setUrls((prev) => prev.map((url, i) => (i === index ? value : url)));
  }

  function addRow() {
    setUrls((prev) => (prev.length >= MAX_IMAGES ? prev : [...prev, ""]));
  }

  function removeRow(index: number) {
    setUrls((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [""];
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const images = urls.map((url) => url.trim()).filter(Boolean).slice(0, MAX_IMAGES);
    if (previewOnly) {
      toast.info(t("previewSaveNotice"));
      onOpenChange(false);
      return;
    }
    try {
      await updateBusiness.mutateAsync({
        socialLinks: mergeSocialLinksWithPortfolio(business.socialLinks, images),
      });
      toast.success(t("saveSuccess"));
      onOpenChange(false);
    } catch {
      toast.error(t("saveError"));
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)}>
          <DialogHeader>
            <DialogTitle>{t("sectionPortfolio")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{t("portfolioDialogHint")}</p>
          <div className="grid gap-3 py-4">
            {urls.map((url, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="grid flex-1 gap-2">
                  <Label>
                    {t("portfolioImageLabel", { index: index + 1 })}
                  </Label>
                  <Input
                    value={url}
                    onChange={(e) => updateUrl(index, e.target.value)}
                    placeholder="https://…"
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  aria-label={t("portfolioRemoveImage")}
                  onClick={() => removeRow(index)}
                  disabled={urls.length === 1 && !url.trim()}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
            {urls.length < MAX_IMAGES ? (
              <Button type="button" variant="outline" size="sm" onClick={addRow}>
                <Plus className="mr-1 size-4" aria-hidden />
                {t("portfolioAddImage")}
              </Button>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={updateBusiness.isPending}>
              {updateBusiness.isPending ? t("saving") : t("saveSection")}
            </Button>
          </DialogFooter>
    </form>
  );
}

export function DashboardPagePortfolioEditDialog({
  open,
  onOpenChange,
  initialImages,
  ...formProps
}: DashboardPagePortfolioEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {open ? (
          <DashboardPagePortfolioEditForm
            key={initialImages.join("\0")}
            onOpenChange={onOpenChange}
            initialImages={initialImages}
            {...formProps}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
