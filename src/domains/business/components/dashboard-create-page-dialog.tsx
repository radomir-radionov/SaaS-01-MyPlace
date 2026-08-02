"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { DEFAULT_BUSINESS_CATEGORY } from "@/domains/business/business-categories";
import { BusinessCategorySelect } from "@/domains/business/components/business-category-select";
import { useCreateBusiness } from "@/domains/business/mutations";
import { ApiError } from "@/domains/business/queries/api-client";
import type { BusinessPublic } from "@/domains/business/schemas";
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
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogFooterClass,
  popupDialogFooterActionsClass,
  popupDialogFormStackBottomClass,
  popupDialogFormStackClass,
  popupDialogHeaderClass,
  popupDialogMessageClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

import { slugify, uniqueSlug } from "@/shared/lib/slugify";

type DashboardCreatePageDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (business: BusinessPublic) => void;
}>;

export function DashboardCreatePageDialog({
  open,
  onOpenChange,
  onCreated,
}: DashboardCreatePageDialogProps) {
  const t = useTranslations("dashboard.pages");
  const tWorkspace = useTranslations("dashboard.pages.workspace");
  const tLimits = useTranslations("dashboard.limits");
  const createBusiness = useCreateBusiness();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(DEFAULT_BUSINESS_CATEGORY);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setName("");
      setCategory(DEFAULT_BUSINESS_CATEGORY);
    }
    onOpenChange(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const slug = uniqueSlug(slugify(trimmed));
    // One contact email per listing (DB unique index) — never reuse the auth account email.
    const email = `owner-${slug}@example.com`;

    try {
      const business = await createBusiness.mutateAsync({
        slug,
        name: trimmed,
        email,
        password: crypto.randomUUID(),
        description: "",
        category,
        address: "",
        phone: "",
        businessHours: null,
        logo: null,
        banner: null,
        instagram: null,
        telegram: null,
        socialLinks: null,
      });
      onCreated(business);
      handleOpenChange(false);
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.code === "OWNER_LIMIT_BUSINESSES" &&
        err.limit != null
      ) {
        toast.error(tLimits("businesses", { limit: err.limit }));
        return;
      }
      if (err instanceof ApiError && err.code === "CONTENT_BLOCKED") {
        toast.error(tWorkspace("contentBlocked"));
        return;
      }
      if (
        err instanceof ApiError &&
        err.code === "CONTENT_MODERATION_UNAVAILABLE"
      ) {
        toast.error(tWorkspace("contentModerationUnavailable"));
        return;
      }
      toast.error(t("createError"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={cn("rounded-xl", popupDialogContentClass)}>
        <form onSubmit={handleSubmit}>
          <DialogHeader className={popupDialogHeaderClass}>
            <DialogTitleRow>
              <DialogTitle>{t("createDialogTitle")}</DialogTitle>
            </DialogTitleRow>
          </DialogHeader>
          <DialogDescription className={popupDialogMessageClass}>
            {t("createDialogDescription")}
          </DialogDescription>
          <div className={popupDialogBodyClass}>
            <div className={cn(popupDialogFormStackClass, popupDialogFormStackBottomClass)}>
            <div className="grid gap-2">
              <Label htmlFor="create-page-name">{t("createNameLabel")}</Label>
              <Input
                id="create-page-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("createNamePlaceholder")}
                autoFocus
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create-page-category">{t("createCategoryLabel")}</Label>
              <BusinessCategorySelect
                id="create-page-category"
                value={category}
                onValueChange={setCategory}
                aria-label={t("createCategoryLabel")}
                placeholder={t("categoryPlaceholder")}
              />
            </div>
            </div>
          </div>
          <DialogFooter
            className={cn(popupDialogFooterClass, popupDialogFooterActionsClass)}
          >
            <Button
              type="button"
              variant="outline"
              className="focus-visible:ring-ring"
              onClick={() => handleOpenChange(false)}
            >
              {t("workspace.cancel")}
            </Button>
            <Button
              type="submit"
              variant="gradient"
              disabled={createBusiness.isPending}
            >
              {createBusiness.isPending ? t("creating") : t("createSubmit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
