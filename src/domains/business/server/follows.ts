import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

export const BUSINESS_FOLLOWS_UNAVAILABLE = "BUSINESS_FOLLOWS_UNAVAILABLE";

function isPermissionDenied(error: { message?: string }): boolean {
  return (error.message ?? "").toLowerCase().includes("permission denied");
}

function isBusinessFollowsTableUnavailable(error: {
  code?: string;
  message?: string;
}): boolean {
  if (isPermissionDenied(error)) return false;

  const message = error.message ?? "";
  const code = error.code ?? "";
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    message.includes("Could not find the table") ||
    message.includes("schema cache")
  );
}

function assertBusinessFollowsAvailable(error: {
  code?: string;
  message?: string;
}): void {
  if (isBusinessFollowsTableUnavailable(error)) {
    throw new Error(BUSINESS_FOLLOWS_UNAVAILABLE);
  }
}

export function getRequestFingerprint(request: Request): string {
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  const ua = request.headers.get("user-agent") || "";
  return createHash("sha256").update(`${ip}|${ua}`).digest("hex");
}

export async function getBusinessFollowersCount(businessId: number): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) return 0;

  const { count, error } = await sb
    .from("business_follows")
    .select("*", { count: "exact", head: true })
    .eq("business_id", businessId);

  if (error) {
    if (isBusinessFollowsTableUnavailable(error)) return 0;
    throw error;
  }
  return count ?? 0;
}

export async function followBusinessByFingerprint(
  businessId: number,
  fingerprint: string,
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Database unavailable");

  const { error } = await sb.from("business_follows").upsert(
    {
      business_id: businessId,
      follower_fingerprint: fingerprint,
    },
    { onConflict: "business_id,follower_fingerprint" },
  );
  if (error) {
    assertBusinessFollowsAvailable(error);
    throw error;
  }
}

export async function unfollowBusinessByFingerprint(
  businessId: number,
  fingerprint: string,
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error("Database unavailable");

  const { error } = await sb
    .from("business_follows")
    .delete()
    .eq("business_id", businessId)
    .eq("follower_fingerprint", fingerprint);
  if (error) {
    assertBusinessFollowsAvailable(error);
    throw error;
  }
}

