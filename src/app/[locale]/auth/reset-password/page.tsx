"use client";

import * as React from "react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { AuthFormBackButton } from "@/domains/auth/components/auth-form-back-button";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { PasswordInput } from "@/domains/auth/components/password-input";
import { PasswordSuggestButton } from "@/domains/auth/components/password-suggestions";
import { Label } from "@/shared/components/ui/label";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { useUpdatePassword } from "@/domains/auth/mutations/use-update-password";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { createClient } from "@/shared/lib/supabase/auth/client";

/**
 * Recovery tokens are delivered in the URL hash; only this page uses the
 * browser Supabase client so the session can be established from the hash.
 */
function hashHasRecoveryType(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash.replace(/^#/, "");
  return new URLSearchParams(hash).get("type") === "recovery";
}

export default function ResetPasswordPage() {
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [canReset, setCanReset] = React.useState(false);
  const [deadlinePassed, setDeadlinePassed] = React.useState(false);
  const t = useTranslations("Auth");
  const router = useRouter();
  const updatePassword = useUpdatePassword();
  // After recovery, send users to sign-in (not home) so they can enter the new password.
  const signOut = useSignOut({ redirectTo: "/sign-in" });

  React.useEffect(() => {
    queueMicrotask(() => {
      if (hashHasRecoveryType()) {
        setCanReset(true);
      }
    });

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setCanReset(true);
      }
    });

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session && hashHasRecoveryType()) {
        setCanReset(true);
      }
    });

    const id = window.setTimeout(() => setDeadlinePassed(true), 2800);
    return () => {
      window.clearTimeout(id);
      subscription.unsubscribe();
    };
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }
    updatePassword.mutate(
      { password },
      {
        onSuccess: () => {
          toast.success(t("passwordUpdated"));
          signOut.mutate(undefined, {
            onError: () => {
              router.replace("/sign-in");
            },
          });
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  const isSubmitting = updatePassword.isPending || signOut.isPending;
  const showInvalid = deadlinePassed && !canReset;

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40">
      <div className="w-full max-w-md px-4 py-8">
        <Card className="p-6 shadow-lg border border-border">
          <AuthFormBackButton />
          {showInvalid ? (
              <div className="space-y-3 text-center">
                <h1 className="text-2xl font-heading font-bold tracking-tight">
                  {t("resetLinkInvalidTitle")}
                </h1>
                <p className="text-sm text-muted-foreground">{t("resetLinkInvalidBody")}</p>
                <Button asChild className="w-full">
                  <Link href="/forgot-password">{t("requestNewReset")}</Link>
                </Button>
                <Button variant="outline" asChild className="w-full">
                  <Link href="/sign-in">{t("backToSignIn")}</Link>
                </Button>
              </div>
            ) : (
              <>
                <div className="mb-5 text-center">
                  <h1 className="text-2xl font-heading font-bold tracking-tight">
                    {t("resetPasswordTitle")}
                  </h1>
                </div>

                <form className="space-y-3" onSubmit={handleSubmit}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="new-password">{t("newPassword")}</Label>
                      <PasswordSuggestButton
                        onPasswordGenerated={(value) => {
                          setPassword(value);
                          setConfirmPassword(value);
                        }}
                      />
                    </div>
                    <PasswordInput
                      id="new-password"
                      autoComplete="new-password"
                      placeholder={t("passwordPlaceholder")}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      disabled={!canReset}
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirm-new-password">{t("confirmPassword")}</Label>
                    <PasswordInput
                      id="confirm-new-password"
                      autoComplete="new-password"
                      placeholder={t("confirmPasswordPlaceholder")}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      disabled={!canReset}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={isSubmitting || !canReset}>
                    {isSubmitting ? t("updatingPassword") : t("updatePassword")}
                  </Button>
                </form>
              </>
            )}
        </Card>
      </div>
    </div>
  );
}
