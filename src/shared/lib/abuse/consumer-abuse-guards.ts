import { getClientIp } from "@/shared/lib/abuse/client-ip";
import {
  enforceRateLimits,
  type RateLimitConfig,
} from "@/shared/lib/abuse/rate-limit";

const MINUTE = 60;
const HOUR = 3_600;

/**
 * Consumer favorites/follows/requests sync limits stay on in production.
 * Local `next dev` skips them unless CONSUMER_RATE_LIMIT_ENABLED=true.
 */
function shouldEnforceConsumerRateLimits(): boolean {
  if (process.env.CONSUMER_RATE_LIMIT_ENABLED === "true") return true;
  if (process.env.CONSUMER_RATE_LIMIT_ENABLED === "false") return false;
  return process.env.NODE_ENV === "production";
}

export function tooManyConsumerRequestsResponse(): Response {
  return Response.json(
    { error: "Too many requests. Try again later." },
    { status: 429 },
  );
}

async function enforceOrSkip(
  limits: readonly RateLimitConfig[],
): Promise<Response | null> {
  if (!shouldEnforceConsumerRateLimits()) return null;
  const allowed = await enforceRateLimits(limits);
  if (!allowed) return tooManyConsumerRequestsResponse();
  return null;
}

/**
 * Per-user + per-IP limits for `/api/consumer/*` sync (GET/PUT).
 * Shared bucket across favorites, follows, and requests.
 */
export async function enforceConsumerSyncRateLimits(
  request: Request,
  userId: string,
): Promise<Response | null> {
  const ip = getClientIp(request);
  return enforceOrSkip([
    {
      bucketKey: `consumer-sync:user:${userId}`,
      windowSeconds: MINUTE,
      maxCount: 60,
    },
    {
      bucketKey: `consumer-sync:ip:${ip}`,
      windowSeconds: MINUTE,
      maxCount: 120,
    },
    {
      bucketKey: `consumer-sync:user-hour:${userId}`,
      windowSeconds: HOUR,
      maxCount: 600,
    },
    {
      bucketKey: `consumer-sync:ip-hour:${ip}`,
      windowSeconds: HOUR,
      maxCount: 1_200,
    },
  ]);
}
