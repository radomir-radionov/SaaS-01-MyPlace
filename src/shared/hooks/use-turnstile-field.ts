"use client";

import * as React from "react";

import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/shared/components/turnstile-widget";
import {
  hasHumanSessionUiCookie,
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
 * (once per ~12h session / IP via server cookies).
 */
export function useTurnstileField(action: TurnstileAction) {
  const [token, setToken] = React.useState<string | null>(null);
  const [showWidget, setShowWidget] = React.useState(false);
  const ref = React.useRef<TurnstileWidgetHandle>(null);

  React.useEffect(() => {
    setShowWidget(shouldShowTurnstileWidget());
  }, []);

  const required = showWidget;
  const blocked = required && !token;

  function reset() {
    ref.current?.reset();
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
    ensureReady,
    tokenFields,
    widgetProps,
  };
}
