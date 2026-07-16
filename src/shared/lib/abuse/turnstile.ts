import {
  clearHumanSession,
  hasValidHumanSession,
  markHumanSession,
} from "@/shared/lib/abuse/human-session";
import {
  TURNSTILE_FAILED_ERROR,
  TURNSTILE_NOT_CONFIGURED_ERROR,
} from "@/shared/lib/abuse/turnstile-constants";

export { TURNSTILE_FAILED_ERROR, TURNSTILE_NOT_CONFIGURED_ERROR };

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type SiteverifyResponse = {
  success?: boolean;
  "error-codes"?: string[];
};

/**
 * Turnstile is enforced when explicitly enabled, or in production.
 * Local/dev skips by default so Cypress and manual API calls stay usable even
 * when widget keys are present for UI testing. Set TURNSTILE_ENABLED=true to
 * exercise siteverify locally.
 */
export function shouldEnforceTurnstile(): boolean {
  if (process.env.TURNSTILE_ENABLED === "false") return false;
  if (process.env.TURNSTILE_ENABLED === "true") return true;
  return process.env.NODE_ENV === "production";
}

export function getTurnstileSiteKey(): string | null {
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  return key || null;
}

async function turnstileFailedResponse(): Promise<Response> {
  await clearHumanSession();
  return Response.json({ error: TURNSTILE_FAILED_ERROR }, { status: 400 });
}

function turnstileNotConfiguredResponse(): Response {
  return Response.json(
    { error: TURNSTILE_NOT_CONFIGURED_ERROR },
    { status: 503 },
  );
}

/**
 * Validates a Turnstile token via Cloudflare Siteverify, or skips when this
 * browser already passed within the human-session window.
 * Returns a Response on failure, or null when verification passes / is skipped.
 */
export async function assertTurnstileToken(
  request: Request,
  token: string | undefined | null,
): Promise<Response | null> {
  if (!shouldEnforceTurnstile()) {
    return null;
  }

  if (await hasValidHumanSession()) {
    return null;
  }

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return turnstileNotConfiguredResponse();
  }

  const trimmed = typeof token === "string" ? token.trim() : "";
  if (!trimmed) {
    return turnstileFailedResponse();
  }

  try {
    // Omit remoteip: VPN/proxy exit IPs often differ from x-forwarded-for and
    // cause siteverify to reject otherwise valid tokens.
    const result = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret,
        response: trimmed,
      }),
    });

    if (!result.ok) {
      console.error("[turnstile] siteverify HTTP", result.status);
      return turnstileFailedResponse();
    }

    const data = (await result.json()) as SiteverifyResponse;
    if (!data.success) {
      console.warn(
        "[turnstile] siteverify rejected",
        data["error-codes"] ?? [],
      );
      return turnstileFailedResponse();
    }

    await markHumanSession();
    return null;
  } catch (error) {
    console.error("[turnstile] siteverify failed", error);
    return turnstileFailedResponse();
  }
}
