"use client";

import * as React from "react";

import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/shared/components/turnstile-widget";
import {
  clearHumanSessionUiCookie,
  hasHumanSessionUiCookie,
  isTurnstileVerificationError,
  shouldShowTurnstileWidget,
} from "@/shared/lib/abuse/turnstile-client";

export type TurnstileAction =
  | "sign-in"
  | "sign-up"
  | "forgot-password"
  | "contact";

type TurnstileWidgetProps = React.ComponentProps<typeof TurnstileWidget>;

/**
 * Shared Turnstile token state for protected forms.
 * Shows the widget only when this browser has not already passed recently
 * (once per ~12h session via server cookies).
 */
export function useTurnstileField(action: TurnstileAction) {
  const [token, setToken] = React.useState<string | null>(null);
  const [showWidget, setShowWidget] = React.useState(shouldShowTurnstileWidget);
  const ref = React.useRef<TurnstileWidgetHandle>(null);

  const required = showWidget;
  const blocked = required && !token;

  function reset() {
    ref.current?.reset();
  }

  /** Re-show the widget after a stale human-session or failed siteverify. */
  function recoverFromVerificationFailure() {
    clearHumanSessionUiCookie();
    setShowWidget(true);
    setToken(null);
    ref.current?.reset();
  }

  function handleSubmitError(error: unknown) {
    const message = error instanceof Error ? error.message : "";
    if (isTurnstileVerificationError(message)) {
      recoverFromVerificationFailure();
    } else {
      reset();
    }
  }

  function ensureReady(onMissing: () => void): boolean {
    // Re-check cookie in case another tab just verified.
    if (!shouldShowTurnstileWidget()) {
      setShowWidget(false);
      return true;
    }
    if (!token) {
      onMissing();
      return false;
    }
    return true;
  }

  function tokenFields(): { turnstileToken?: string } {
    if (hasHumanSessionUiCookie() && !token) return {};
    return token ? { turnstileToken: token } : {};
  }

  const widgetProps = {
    ref,
    action,
    onTokenChange: setToken,
  } satisfies TurnstileWidgetProps & {
    ref: React.RefObject<TurnstileWidgetHandle | null>;
  };

  return {
    token,
    required,
    blocked,
    showWidget,
    reset,
    recoverFromVerificationFailure,
    handleSubmitError,
    ensureReady,
    tokenFields,
    widgetProps,
  };
}
