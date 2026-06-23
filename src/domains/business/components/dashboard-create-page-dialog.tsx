"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { getOwnerLimitCodeFromError } from "@/domains/auth/owner-limit-error";
import { DEFAULT_BUSINESS_CATEGORY } from "@/domains/business/business-categories";
import { BusinessCategorySelect } from "@/domains/business/components/business-category-select";
import { useDashboardWorkspace } from "@/domains/business/components/dashboard-workspace-context";
import { useCreateBusiness } from "@/domains/business/mutations";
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
import { useRouter } from "@/shared/i18n/navigation";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogFooterClass,
  popupDialogFormStackClass,
  popupDialogHeaderClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "my-page";
}

function uniqueSlug(base: string): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}

type DashboardCreatePageDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (slug: string) => void;
}>;

export function DashboardCreatePageDialog({
  open,
  onOpenChange,
  onCreated,
}: DashboardCreatePageDialogProps) {
  const t = useTranslations("dashboard.pages");
  const tLimits = useTranslations("dashboard.limits");
  const router = useRouter();
  const { subscription } = useDashboardWorkspace();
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

    if (subscription && !subscription.canCreateBusiness) {
      toast.error(tLimits("businesses"), {
        action: {
          label: tLimits("upgradeCta"),
          onClick: () => router.push("/pricing"),
        },
      });
      return;
    }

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
      toast.success(t("createSubmit"));
      handleOpenChange(false);
      onCreated(business.slug);
    } catch (error) {
      const limitCode = getOwnerLimitCodeFromError(error);
      if (limitCode === "OWNER_LIMIT_BUSINESSES") {
        toast.error(tLimits("businesses"), {
          action: {
            label: tLimits("upgradeCta"),
            onClick: () => router.push("/pricing"),
          },
        });
        return;
      }
      toast.error(t("createError"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={cn("sm:rounded-xl", popupDialogContentClass)}>
        <form onSubmit={handleSubmit}>
          <DialogHeader className={popupDialogHeaderClass}>
            <DialogTitleRow>
              <DialogTitle>{t("createDialogTitle")}</DialogTitle>
            </DialogTitleRow>
            <DialogDescription>{t("createDialogDescription")}</DialogDescription>
          </DialogHeader>
          <div className={popupDialogBodyClass}>
            <div className={popupDialogFormStackClass}>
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
          <DialogFooter className={popupDialogFooterClass}>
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
