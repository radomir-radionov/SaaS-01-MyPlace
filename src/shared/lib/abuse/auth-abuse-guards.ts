import { assertSameSiteOrigin } from "@/shared/lib/abuse/origin";
import { getClientIp } from "@/shared/lib/abuse/client-ip";
import {
  verifyFormTimingToken,
  type FormTimingVerification,
} from "@/shared/lib/abuse/form-timing";
import { isHoneypotTripped } from "@/shared/lib/abuse/honeypot";
import { enforceRateLimits } from "@/shared/lib/abuse/rate-limit";
import { assertTurnstileToken } from "@/shared/lib/abuse/turnstile";

const TOO_MANY_ATTEMPTS = "Too many attempts. Try again later.";
const INVALID_SUBMISSION = "Please wait a moment and try again.";
const INVALID_REQUEST = "Invalid request";

/**
 * Auth rate limits stay on in production. Local `next dev` skips them so
 * create/delete account testing is not blocked by the 1/email/hour bucket.
 * Set AUTH_RATE_LIMIT_ENABLED=true to force limits on in development.
 */
function shouldEnforceAuthRateLimits(): boolean {
  if (process.env.AUTH_RATE_LIMIT_ENABLED === "true") return true;
  if (process.env.AUTH_RATE_LIMIT_ENABLED === "false") return false;
  return process.env.NODE_ENV === "production";
}

function tooManyAttemptsResponse(): Response {
  return Response.json({ error: TOO_MANY_ATTEMPTS }, { status: 429 });
}

function invalidSubmissionResponse(): Response {
  return Response.json({ error: INVALID_SUBMISSION }, { status: 400 });
}

function invalidRequestResponse(): Response {
  return Response.json({ error: INVALID_REQUEST }, { status: 403 });
}

function honeypotSuccessResponse(): Response {
  return Response.json({ ok: true, hasSession: false });
}

function formTimingErrorResponse(result: FormTimingVerification): Response {
  if (!result.ok && result.reason === "too_fast") {
    return invalidSubmissionResponse();
  }
  return invalidSubmissionResponse();
}

async function assertOriginAndTurnstile(
  request: Request,
  turnstileToken?: string,
): Promise<Response | null> {
  if (!assertSameSiteOrigin(request)) {
    return invalidRequestResponse();
  }

  return assertTurnstileToken(request, turnstileToken);
}

export type SignUpAbuseInput = Readonly<{
  email: string;
  companyWebsite?: string;
  formToken: string;
  turnstileToken?: string;
}>;

export async function enforceSignUpAbuseGuards(
  request: Request,
  input: SignUpAbuseInput,
): Promise<Response | null> {
  if (isHoneypotTripped(input.companyWebsite)) {
    return honeypotSuccessResponse();
  }

  const timing = verifyFormTimingToken(input.formToken);
  if (!timing.ok) {
    return formTimingErrorResponse(timing);
  }

  const originOrTurnstile = await assertOriginAndTurnstile(
    request,
    input.turnstileToken,
  );
  if (originOrTurnstile) {
    return originOrTurnstile;
  }

  if (shouldEnforceAuthRateLimits()) {
    const ip = getClientIp(request);
    const email = input.email.trim().toLowerCase();
    const allowed = await enforceRateLimits([
      {
        bucketKey: `sign-up:ip:${ip}`,
        windowSeconds: 3_600,
        maxCount: 3,
      },
      {
        bucketKey: `sign-up:email:${email}`,
        windowSeconds: 3_600,
        maxCount: 1,
      },
    ]);

    if (!allowed) {
      return tooManyAttemptsResponse();
    }
  }

  return null;
}

export async function enforceForgotPasswordAbuseGuards(
  request: Request,
  email: string,
  turnstileToken?: string,
): Promise<Response | null> {
  const originOrTurnstile = await assertOriginAndTurnstile(
    request,
    turnstileToken,
  );
  if (originOrTurnstile) {
    return originOrTurnstile;
  }

  if (shouldEnforceAuthRateLimits()) {
    const ip = getClientIp(request);
    const normalizedEmail = email.trim().toLowerCase();
    const allowed = await enforceRateLimits([
      {
        bucketKey: `forgot-password:ip:${ip}`,
        windowSeconds: 3_600,
        maxCount: 3,
      },
      {
        bucketKey: `forgot-password:email:${normalizedEmail}`,
        windowSeconds: 3_600,
        maxCount: 1,
      },
    ]);

    if (!allowed) {
      return tooManyAttemptsResponse();
    }
  }

  return null;
}

export async function enforceSignInAbuseGuards(
  request: Request,
  turnstileToken?: string,
): Promise<Response | null> {
  const originOrTurnstile = await assertOriginAndTurnstile(
    request,
    turnstileToken,
  );
  if (originOrTurnstile) {
    return originOrTurnstile;
  }

  if (shouldEnforceAuthRateLimits()) {
    const ip = getClientIp(request);
    const allowed = await enforceRateLimits([
      {
        bucketKey: `sign-in:ip:${ip}`,
        windowSeconds: 900,
        maxCount: 10,
      },
    ]);

    if (!allowed) {
      return tooManyAttemptsResponse();
    }
  }

  return null;
}
