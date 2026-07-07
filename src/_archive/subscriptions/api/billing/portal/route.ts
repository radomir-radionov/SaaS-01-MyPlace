import { z } from "zod";

import { BillingPersistenceError } from "@/domains/billing/server/profile-billing";
import {
  BepaidConfigError,
} from "@/domains/billing/server/bepaid-config";
import {
  BepaidApiError,
  cancelBepaidSubscription,
} from "@/domains/billing/server/bepaid-client";
import { syncBepaidSubscription } from "@/domains/billing/server/subscription-sync";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";

export const runtime = "nodejs";

const createPortalSessionSchema = z.object({
  locale: z.enum(["en", "ru"]).default("en"),
});

function requestOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  return new URL(request.url).origin;
}

function configErrorResponse(error: BepaidConfigError | BillingPersistenceError) {
  console.error("[billing] bePaid subscription management is not configured:", error);
  return Response.json(
    { error: "Billing is not configured" },
    { status: 503 },
  );
}

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createPortalSessionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const profile = await getOrCreateUserProfile(
    sessionUser.id,
    readRoleFromUserMetadata(sessionUser.user_metadata) ?? "client",
  );
  if (profile.role !== "owner") {
    return Response.json(
      { error: "Only owner accounts can manage billing" },
      { status: 403 },
    );
  }
  if (!profile.bepaidSubscriptionId) {
    return Response.json(
      { error: "No active billing subscription found" },
      { status: 400 },
    );
  }

  try {
    const origin = requestOrigin(request);
    const returnPath = withLocalePrefix(parsed.data.locale, "/pricing");
    const subscription = await cancelBepaidSubscription(profile.bepaidSubscriptionId);
    await syncBepaidSubscription(subscription, sessionUser.id);
    return Response.json({
      url: new URL(`${returnPath}?billing=cancelled`, origin).toString(),
    });
  } catch (error) {
    if (
      error instanceof BepaidConfigError ||
      error instanceof BillingPersistenceError
    ) {
      return configErrorResponse(error);
    }
    if (error instanceof BepaidApiError) {
      console.error("[billing] bePaid cancel request failed:", error);
      return Response.json(
        { error: "Could not update billing subscription" },
        { status: error.status === 422 ? 400 : 502 },
      );
    }
    console.error("[billing] Failed to manage bePaid subscription:", error);
    return Response.json(
      { error: "Could not update billing subscription" },
      { status: 500 },
    );
  }
}
