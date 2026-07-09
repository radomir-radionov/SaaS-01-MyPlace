import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

export type RateLimitConfig = Readonly<{
  bucketKey: string;
  windowSeconds: number;
  maxCount: number;
}>;

export async function checkRateLimit(
  config: RateLimitConfig,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return true;
  }

  const { data, error } = await supabase.rpc("check_api_rate_limit", {
    p_bucket_key: config.bucketKey,
    p_window_seconds: config.windowSeconds,
    p_max_count: config.maxCount,
  });

  if (error) {
    console.error("[abuse/rate-limit] check failed:", error.message);
    return true;
  }

  return data === true;
}

export async function enforceRateLimits(
  limits: readonly RateLimitConfig[],
): Promise<boolean> {
  for (const limit of limits) {
    const allowed = await checkRateLimit(limit);
    if (!allowed) {
      return false;
    }
  }
  return true;
}
