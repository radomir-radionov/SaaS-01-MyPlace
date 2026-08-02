import type { ReactNode } from "react";

import { AuthFormBackButton } from "@/domains/auth/components/auth-form-back-button";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";

type AuthFormShellProps = Readonly<{
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}>;

export function AuthFormShell({
  title,
  subtitle,
  children,
  footer,
  className,
}: AuthFormShellProps) {
  return (
    <div
      className={cn(
        "relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-muted/30 px-4 py-6 sm:py-8",
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,hsl(var(--primary)/0.12),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-1/4 size-72 rounded-full bg-accent/5 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 bottom-1/4 size-72 rounded-full bg-secondary blur-3xl"
      />

      <Card className="relative z-10 w-full max-w-[420px] overflow-hidden border-border/80 shadow-xl shadow-primary/[0.06]">
        <header className="border-b border-border/70 px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="font-heading text-xl font-bold tracking-tight text-foreground">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-1 text-sm leading-snug text-muted-foreground">{subtitle}</p>
              ) : null}
            </div>
            <AuthFormBackButton className="shrink-0" />
          </div>
        </header>

        <div className="px-4 py-4 sm:px-5">{children}</div>

        {footer ? (
          <footer className="border-t border-border/70 bg-muted/30 px-4 py-3 sm:px-5">
            {footer}
          </footer>
        ) : null}
      </Card>
    </div>
  );
}

export function AuthFormDivider({ label }: Readonly<{ label: string }>) {
  return (
    <div className="relative my-4">
      <div className="absolute inset-0 flex items-center" aria-hidden>
        <span className="w-full border-t border-border" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-card px-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
      </div>
    </div>
  );
}
