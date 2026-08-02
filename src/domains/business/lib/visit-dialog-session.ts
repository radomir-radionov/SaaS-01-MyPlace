import type { BusinessContactDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";

function visitDialogOpenKey(businessId: number): string {
  return `myplace-visit-dialog-open:${businessId}`;
}

function visitDialogDraftKey(businessId: number): string {
  return `myplace-visit-dialog-draft:${businessId}`;
}

export function readVisitDialogOpen(businessId: number): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(visitDialogOpenKey(businessId)) === "1";
  } catch {
    return false;
  }
}

export function writeVisitDialogOpen(businessId: number, open: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (open) {
      sessionStorage.setItem(visitDialogOpenKey(businessId), "1");
      return;
    }
    sessionStorage.removeItem(visitDialogOpenKey(businessId));
    sessionStorage.removeItem(visitDialogDraftKey(businessId));
  } catch {
    // ignore quota / private mode
  }
}

export function readVisitDialogDraft(
  businessId: number,
): BusinessContactDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(visitDialogDraftKey(businessId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BusinessContactDraft;
    if (
      typeof parsed.address !== "string" ||
      typeof parsed.businessHours !== "string"
    ) {
      return null;
    }
    const mapLatitude =
      typeof parsed.mapLatitude === "number" &&
      Number.isFinite(parsed.mapLatitude)
        ? parsed.mapLatitude
        : null;
    const mapLongitude =
      typeof parsed.mapLongitude === "number" &&
      Number.isFinite(parsed.mapLongitude)
        ? parsed.mapLongitude
        : null;
    return { ...parsed, mapLatitude, mapLongitude };
  } catch {
    return null;
  }
}

export function writeVisitDialogDraft(
  businessId: number,
  draft: BusinessContactDraft,
): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(visitDialogDraftKey(businessId), JSON.stringify(draft));
  } catch {
    // ignore
  }
}
