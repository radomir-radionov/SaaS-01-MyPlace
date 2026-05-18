"use client";

import { useTranslations } from "next-intl";

import type { CatalogFormState, CatalogKind } from "@/domains/business/hooks/use-dashboard-page-catalog-edit";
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

type DashboardPageCatalogItemDialogProps = Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: CatalogKind;
  editingId: number | null;
  form: CatalogFormState;
  setForm: React.Dispatch<React.SetStateAction<CatalogFormState>>;
  dialogTitle: string;
  onSubmit: (e: React.FormEvent) => void;
  onDelete?: () => void;
  isPending: boolean;
}>;

export function DashboardPageCatalogItemDialog({
  open,
  onOpenChange,
  kind,
  editingId,
  form,
  setForm,
  dialogTitle,
  onSubmit,
  onDelete,
  isPending,
}: DashboardPageCatalogItemDialogProps) {
  const t = useTranslations("dashboard.pages.workspace");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-4">
            <Field
              label={t("itemName")}
              value={form.name}
              onChange={(v) => setForm((f) => ({ ...f, name: v }))}
              required
            />
            <div className="grid gap-2">
              <Label>{t("itemDescription")}</Label>
              <Textarea
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                rows={3}
              />
            </div>
            <Field
              label={t("itemPrice")}
              value={form.price}
              onChange={(v) => setForm((f) => ({ ...f, price: v }))}
              required
            />
            <Field
              label={t("itemCategory")}
              value={form.category}
              onChange={(v) => setForm((f) => ({ ...f, category: v }))}
            />
            <Field
              label={t("itemImage")}
              value={form.image}
              onChange={(v) => setForm((f) => ({ ...f, image: v }))}
            />
            <div className="grid gap-2">
              <Label>{t("itemActive")}</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={form.active ? "default" : "outline"}
                  onClick={() => setForm((f) => ({ ...f, active: true }))}
                >
                  {t("itemActiveYes")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={!form.active ? "default" : "outline"}
                  onClick={() => setForm((f) => ({ ...f, active: false }))}
                >
                  {t("itemActiveNo")}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            {editingId != null && onDelete ? (
              <Button
                type="button"
                variant="destructive"
                onClick={onDelete}
                disabled={isPending}
              >
                {t("deleteItem")}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={isPending}>
                {editingId == null ? t("createItem") : t("updateItem")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  type = "text",
}: Readonly<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
}>) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      />
    </div>
  );
}
