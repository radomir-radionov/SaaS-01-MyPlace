"use client";

import * as React from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";

type TurnstileWidgetProps = Readonly<{
  onTokenChange: (token: string | null) => void;
  action?: string;
  className?: string;
}>;

/**
 * Renders Cloudflare Turnstile when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set.
 * Exposes `reset()` via ref so forms can refresh after a failed submit
 * (tokens are single-use and expire after 5 minutes).
 */
export type TurnstileWidgetHandle = {
  reset: () => void;
};

export const TurnstileWidget = React.forwardRef<
  TurnstileWidgetHandle,
  TurnstileWidgetProps
>(function TurnstileWidget({ onTokenChange, action, className }, ref) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const widgetRef = React.useRef<TurnstileInstance | null>(null);

  React.useImperativeHandle(ref, () => ({
    reset: () => {
      widgetRef.current?.reset();
      onTokenChange(null);
    },
  }));

  if (!siteKey) {
    return null;
  }

  return (
    <div className={className}>
      <Turnstile
        ref={widgetRef}
        siteKey={siteKey}
        options={{
          theme: "auto",
          size: "flexible",
          refreshExpired: "auto",
          ...(action ? { action } : {}),
        }}
        onSuccess={(token) => onTokenChange(token)}
        onExpire={() => onTokenChange(null)}
        onError={() => onTokenChange(null)}
        onTimeout={() => onTokenChange(null)}
      />
    </div>
  );
});
