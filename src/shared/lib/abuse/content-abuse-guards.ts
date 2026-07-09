import { getClientIp } from "@/shared/lib/abuse/client-ip";
import {
  enforceRateLimits,
  type RateLimitConfig,
} from "@/shared/lib/abuse/rate-limit";

const DAY = 86_400;
const HOUR = 3_600;

/**
 * Content/report/upload limits stay on in production.
 * Local `next dev` skips them unless CONTENT_RATE_LIMIT_ENABLED=true.
 */
function shouldEnforceContentRateLimits(): boolean {
  if (process.env.CONTENT_RATE_LIMIT_ENABLED === "true") return true;
  if (process.env.CONTENT_RATE_LIMIT_ENABLED === "false") return false;
  return process.env.NODE_ENV === "production";
}

export function tooManyRequestsResponse(): Response {
  return Response.json(
    { error: "Too many requests. Try again later." },
    { status: 429 },
  );
}

async function enforceOrSkip(
  limits: readonly RateLimitConfig[],
): Promise<Response | null> {
  if (!shouldEnforceContentRateLimits()) return null;
  const allowed = await enforceRateLimits(limits);
  if (!allowed) return tooManyRequestsResponse();
  return null;
}

/** 10 reports / user / day, 30 / IP / day */
export async function enforceContentReportRateLimits(
  request: Request,
  userId: string,
): Promise<Response | null> {
  const ip = getClientIp(request);
  return enforceOrSkip([
    {
      bucketKey: `content-report:user:${userId}`,
      windowSeconds: DAY,
      maxCount: 10,
    },
    {
      bucketKey: `content-report:ip:${ip}`,
      windowSeconds: DAY,
      maxCount: 30,
    },
  ]);
}

/** Shared per-user image upload cap (avatar, portfolio, review, chat). */
export async function enforceImageUploadRateLimits(
  request: Request,
  userId: string,
  surface: "avatar" | "portfolio" | "review" | "chat",
): Promise<Response | null> {
  const ip = getClientIp(request);
  return enforceOrSkip([
    {
      bucketKey: `image-upload:user:${userId}:${surface}`,
      windowSeconds: HOUR,
      maxCount: 30,
    },
    {
      bucketKey: `image-upload:ip:${ip}`,
      windowSeconds: HOUR,
      maxCount: 60,
    },
  ]);
}
