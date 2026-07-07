import crypto from "node:crypto";

import { BillingPersistenceError } from "@/domains/billing/server/profile-billing";
import {
  BepaidConfigError,
  getBepaidPublicKey,
} from "@/domains/billing/server/bepaid-config";
import type { BepaidSubscription } from "@/domains/billing/server/bepaid-client";
import { syncBepaidSubscription } from "@/domains/billing/server/subscription-sync";

export const runtime = "nodejs";

function verifyBepaidSignature(rawBody: string, signature: string): boolean {
  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(rawBody);
  verifier.end();
  return verifier.verify(getBepaidPublicKey(), Buffer.from(signature, "base64"));
}

function isBepaidSubscription(value: unknown): value is BepaidSubscription {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === "string" && typeof record.state === "string";
}

export async function POST(request: Request) {
  let rawBody: string;
  let payload: unknown;
  try {
    const signature = request.headers.get("content-signature");
    if (!signature) {
      return Response.json(
        { error: "Missing bePaid signature" },
        { status: 400 },
      );
    }

    rawBody = await request.text();
    if (!verifyBepaidSignature(rawBody, signature)) {
      return Response.json({ error: "Invalid webhook" }, { status: 400 });
    }
    payload = JSON.parse(rawBody) as unknown;
  } catch (error) {
    if (error instanceof BepaidConfigError) {
      console.error("[billing] bePaid webhook is not configured:", error);
      return Response.json(
        { error: "Billing is not configured" },
        { status: 503 },
      );
    }
    console.error("[billing] Invalid bePaid webhook:", error);
    return Response.json({ error: "Invalid webhook" }, { status: 400 });
  }

  try {
    if (isBepaidSubscription(payload)) {
      await syncBepaidSubscription(payload);
    }
    return Response.json({ received: true });
  } catch (error) {
    if (error instanceof BillingPersistenceError) {
      console.error("[billing] Billing persistence is not configured:", error);
      return Response.json(
        { error: "Billing is not configured" },
        { status: 503 },
      );
    }
    console.error("[billing] Failed to process bePaid webhook:", error);
    return Response.json(
      { error: "Could not process webhook" },
      { status: 500 },
    );
  }
}
