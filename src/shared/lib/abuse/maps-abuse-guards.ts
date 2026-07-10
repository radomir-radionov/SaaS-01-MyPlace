import { getClientIp } from "@/shared/lib/abuse/client-ip";
import {
  enforceRateLimits,
  type RateLimitConfig,
} from "@/shared/lib/abuse/rate-limit";

const MINUTE = 60;
const HOUR = 3_600;

/**
 * Maps proxy limits stay on in production.
 * Local `next dev` skips them unless MAPS_RATE_LIMIT_ENABLED=true.
 */
function shouldEnforceMapsRateLimits(): boolean {
  if (process.env.MAPS_RATE_LIMIT_ENABLED === "true") return true;
  if (process.env.MAPS_RATE_LIMIT_ENABLED === "false") return false;
  return process.env.NODE_ENV === "production";
}

export function tooManyMapsRequestsResponse(): Response {
  return Response.json(
    { error: "Too many requests. Try again later." },
    { status: 429 },
  );
}

async function enforceOrSkip(
  limits: readonly RateLimitConfig[],
): Promise<Response | null> {
  if (!shouldEnforceMapsRateLimits()) return null;
  const allowed = await enforceRateLimits(limits);
  if (!allowed) return tooManyMapsRequestsResponse();
  return null;
}

/**
 * Per-IP limits for Nominatim / static map proxies.
 * Geocode + reverse share a bucket; static map images are capped separately.
 */
export async function enforceMapsGeocodeRateLimits(
  request: Request,
): Promise<Response | null> {
  const ip = getClientIp(request);
  return enforceOrSkip([
    {
      bucketKey: `maps-geocode:ip:${ip}`,
      windowSeconds: MINUTE,
      maxCount: 30,
    },
    {
      bucketKey: `maps-geocode:ip-hour:${ip}`,
      windowSeconds: HOUR,
      maxCount: 300,
    },
  ]);
}

export async function enforceMapsStaticRateLimits(
  request: Request,
): Promise<Response | null> {
  const ip = getClientIp(request);
  return enforceOrSkip([
    {
      bucketKey: `maps-static:ip:${ip}`,
      windowSeconds: MINUTE,
      maxCount: 60,
    },
    {
      bucketKey: `maps-static:ip-hour:${ip}`,
      windowSeconds: HOUR,
      maxCount: 600,
    },
  ]);
}
