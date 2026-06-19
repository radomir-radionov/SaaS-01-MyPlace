import crypto from "node:crypto";

import type { BillingPeriod } from "@/domains/billing/types";

const DEFAULT_BEPAID_API_URL = "https://api.bepaid.by";

export type BepaidConfigErrorCode =
  | "missing_credentials"
  | "missing_public_key"
  | "missing_plan";

export class BepaidConfigError extends Error {
  constructor(
    public readonly code: BepaidConfigErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BepaidConfigError";
  }
}

export function getBepaidApiUrl(): string {
  return (process.env.BEPAID_API_URL ?? DEFAULT_BEPAID_API_URL).replace(/\/$/, "");
}

export function getBepaidAuthHeader(): string {
  const shopId = process.env.BEPAID_SHOP_ID;
  const secretKey = process.env.BEPAID_SECRET_KEY;
  if (!shopId || !secretKey) {
    throw new BepaidConfigError(
      "missing_credentials",
      "bePaid credentials are not configured",
    );
  }
  return `Basic ${Buffer.from(`${shopId}:${secretKey}`).toString("base64")}`;
}

export function getOwnerProPlanId(period: BillingPeriod): string {
  const planId =
    period === "monthly"
      ? process.env.BEPAID_OWNER_PRO_MONTHLY_PLAN_ID
      : process.env.BEPAID_OWNER_PRO_ANNUAL_PLAN_ID;
  if (!planId) {
    throw new BepaidConfigError(
      "missing_plan",
      `bePaid ${period} Pro plan is not configured`,
    );
  }
  return planId;
}

export function resolveOwnerProBillingPeriod(
  planId: string | null | undefined,
): BillingPeriod | null {
  if (!planId) return null;
  if (planId === process.env.BEPAID_OWNER_PRO_MONTHLY_PLAN_ID) return "monthly";
  if (planId === process.env.BEPAID_OWNER_PRO_ANNUAL_PLAN_ID) return "annual";
  return null;
}

export function getBepaidPublicKey(): crypto.KeyObject {
  const value = process.env.BEPAID_PUBLIC_KEY;
  if (!value) {
    throw new BepaidConfigError(
      "missing_public_key",
      "bePaid webhook public key is not configured",
    );
  }

  const normalized = value.replace(/\\n/g, "\n").trim();
  if (normalized.includes("BEGIN PUBLIC KEY")) {
    return crypto.createPublicKey(normalized);
  }

  return crypto.createPublicKey({
    key: Buffer.from(normalized, "base64"),
    format: "der",
    type: "spki",
  });
}
