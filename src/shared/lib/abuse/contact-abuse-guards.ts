import { assertSameSiteOrigin } from "@/shared/lib/abuse/origin";
import { getClientIp } from "@/shared/lib/abuse/client-ip";
import { enforceRateLimits } from "@/shared/lib/abuse/rate-limit";
import { assertTurnstileToken } from "@/shared/lib/abuse/turnstile";

const HOUR = 3_600;
const DAY = 86_400;

/**
 * Contact limits stay on in production.
 * Local `next dev` skips them unless CONTACT_RATE_LIMIT_ENABLED=true.
 */
function shouldEnforceContactRateLimits(): boolean {
  if (process.env.CONTACT_RATE_LIMIT_ENABLED === "true") return true;
  if (process.env.CONTACT_RATE_LIMIT_ENABLED === "false") return false;
  return process.env.NODE_ENV === "production";
}

function invalidRequestResponse(): Response {
  return Response.json({ error: "Invalid request" }, { status: 403 });
}

function tooManyAttemptsResponse(): Response {
  return Response.json(
    { error: "Too many attempts. Try again later." },
    { status: 429 },
  );
}

/**
 * Origin + Turnstile + per-IP rate limits for `POST /api/marketing/contact`.
 */
export async function enforceContactAbuseGuards(
  request: Request,
  turnstileToken?: string,
): Promise<Response | null> {
  if (!assertSameSiteOrigin(request)) {
    return invalidRequestResponse();
  }

  const turnstileResponse = await assertTurnstileToken(request, turnstileToken);
  if (turnstileResponse) return turnstileResponse;

  if (shouldEnforceContactRateLimits()) {
    const ip = getClientIp(request);
    const allowed = await enforceRateLimits([
      {
        bucketKey: `marketing-contact:ip:${ip}`,
        windowSeconds: HOUR,
        maxCount: 5,
      },
      {
        bucketKey: `marketing-contact:ip-day:${ip}`,
        windowSeconds: DAY,
        maxCount: 20,
      },
    ]);
    if (!allowed) return tooManyAttemptsResponse();
  }

  return null;
}
