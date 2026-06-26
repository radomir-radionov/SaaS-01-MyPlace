import { createCheckoutSessionSchema } from "@/domains/billing/schemas/checkout";
import {
  BillingPersistenceError,
} from "@/domains/billing/server/profile-billing";
import {
  BepaidConfigError,
} from "@/domains/billing/server/bepaid-config";
import {
  BepaidApiError,
  createBepaidSubscription,
} from "@/domains/billing/server/bepaid-client";
import { syncBepaidSubscription } from "@/domains/billing/server/subscription-sync";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";

export const runtime = "nodejs";

function requestOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  return new URL(request.url).origin;
}

function configErrorResponse(error: BepaidConfigError | BillingPersistenceError) {
  console.error("[billing] bePaid checkout is not configured:", error);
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createCheckoutSessionSchema.safeParse(body);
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
      { error: "Only owner accounts can subscribe" },
      { status: 403 },
    );
  }

  try {
    const origin = requestOrigin(request);
    const pricingPath = withLocalePrefix(parsed.data.locale, "/pricing");
    const subscription = await createBepaidSubscription({
      userId: sessionUser.id,
      email: sessionUser.email,
      period: parsed.data.period,
      locale: parsed.data.locale,
      returnUrl: new URL(`${pricingPath}?checkout=return`, origin).toString(),
      notificationUrl: new URL("/api/billing/webhook", origin).toString(),
    });
    await syncBepaidSubscription(subscription, sessionUser.id);

    if (!subscription.redirect_url) {
      return Response.json(
        { error: "Could not create bePaid subscription" },
        { status: 500 },
      );
    }

    return Response.json({ url: subscription.redirect_url });
  } catch (error) {
    if (
      error instanceof BepaidConfigError ||
      error instanceof BillingPersistenceError
    ) {
      return configErrorResponse(error);
    }
    if (error instanceof BepaidApiError) {
      console.error("[billing] bePaid subscription request failed:", error);
      return Response.json(
        { error: "Could not start checkout" },
        { status: error.status === 422 ? 400 : 502 },
      );
    }
    console.error("[billing] Failed to create bePaid subscription:", error);
    return Response.json(
      { error: "Could not start checkout" },
      { status: 500 },
    );
  }
}
