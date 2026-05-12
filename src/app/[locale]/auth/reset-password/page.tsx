"use client";

import * as React from "react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { Calendar } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { useSignOut } from "@/domains/auth/mutations/use-sign-out";
import { useUpdatePassword } from "@/domains/auth/mutations/use-update-password";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { createClient } from "@/utils/supabase/client";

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
  const signOut = useSignOut();

  React.useEffect(() => {
    if (hashHasRecoveryType()) {
      setCanReset(true);
    }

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
            onSuccess: () => {
              router.replace("/sign-in");
            },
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
    <div className="min-h-screen flex flex-col bg-muted/40">
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="size-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200">
                <Calendar className="size-5" />
              </div>
              <span className="font-heading font-bold text-xl tracking-tight">MyPlace</span>
            </div>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md px-4 py-10">
          <Card className="p-8 shadow-lg border border-border">
            {showInvalid ? (
              <div className="space-y-4 text-center">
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
                <div className="mb-6 text-center space-y-1">
                  <h1 className="text-2xl font-heading font-bold tracking-tight">
                    {t("resetPasswordTitle")}
                  </h1>
                  <p className="text-sm text-muted-foreground">{t("resetPasswordSubtitle")}</p>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>
                  <div>
                    <Label htmlFor="new-password">{t("newPassword")}</Label>
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      disabled={!canReset}
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirm-new-password">{t("confirmPassword")}</Label>
                    <Input
                      id="confirm-new-password"
                      type="password"
                      autoComplete="new-password"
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
    </div>
  );
}
