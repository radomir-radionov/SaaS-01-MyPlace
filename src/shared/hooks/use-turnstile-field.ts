"use client";

import * as React from "react";

import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/shared/components/turnstile-widget";
import { isTurnstileClientEnabled } from "@/shared/lib/abuse/turnstile-client";

export type TurnstileAction =
  | "sign-in"
  | "sign-up"
  | "forgot-password"
  | "contact";

type TurnstileWidgetProps = React.ComponentProps<typeof TurnstileWidget>;

/**
 * Shared Turnstile token state for protected forms.
 * Forms keep their own i18n toast for the missing-token case.
 */
export function useTurnstileField(action: TurnstileAction) {
  const [token, setToken] = React.useState<string | null>(null);
  const ref = React.useRef<TurnstileWidgetHandle>(null);
  const required = isTurnstileClientEnabled();
  const blocked = required && !token;

  function reset() {
    ref.current?.reset();
  }

  function ensureReady(onMissing: () => void): boolean {
    if (required && !token) {
      onMissing();
      return false;
    }
    return true;
  }

  function tokenFields(): { turnstileToken?: string } {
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
    reset,
    ensureReady,
    tokenFields,
    widgetProps,
  };
}
