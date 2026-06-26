import type { BillingPeriod } from "@/domains/billing/types";
import {
  getBepaidApiUrl,
  getBepaidAuthHeader,
  getOwnerProPlanId,
} from "@/domains/billing/server/bepaid-config";

export type BepaidSubscription = Readonly<{
  id: string;
  state: string;
  tracking_id?: string | null;
  redirect_url?: string | null;
  renew_at?: string | null;
  active_to?: string | null;
  customer?: { id?: string | null; email?: string | null } | null;
  plan?: { id?: string | null } | null;
  additional_data?: Record<string, unknown> | null;
}>;

export class BepaidApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "BepaidApiError";
  }
}

async function bepaidRequest<T>(
  path: string,
  init: RequestInit,
): Promise<T> {
  const res = await fetch(`${getBepaidApiUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: getBepaidAuthHeader(),
      Accept: "application/json",
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new BepaidApiError(
      data.message || "bePaid request failed",
      res.status,
    );
  }
  return data as T;
}

export async function createBepaidSubscription(input: {
  userId: string;
  email: string | undefined;
  period: BillingPeriod;
  locale: "en" | "ru";
  returnUrl: string;
  notificationUrl: string;
}): Promise<BepaidSubscription> {
  const planId = getOwnerProPlanId(input.period);

  return bepaidRequest<BepaidSubscription>("/subscriptions", {
    method: "POST",
    body: JSON.stringify({
      customer: input.email ? { email: input.email } : {},
      plan: { id: planId },
      tracking_id: input.userId,
      return_url: input.returnUrl,
      notification_url: input.notificationUrl,
      additional_data: {
        userId: input.userId,
        tier: "pro",
        billingPeriod: input.period,
      },
      settings: {
        language: input.locale,
      },
    }),
  });
}

export async function cancelBepaidSubscription(
  subscriptionId: string,
): Promise<BepaidSubscription> {
  return bepaidRequest<BepaidSubscription>(
    `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
    {
      method: "POST",
      body: JSON.stringify({ cancel_reason: "Customer's request" }),
    },
  );
}
