"use client";

import * as React from "react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { AuthChromeHeader } from "@/domains/auth/components/auth-chrome-header";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { useSignInWithGoogle } from "@/domains/auth/mutations/use-sign-in-with-google";
import { useSignUp } from "@/domains/auth/mutations/use-sign-up";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "@/shared/lib/utils";

export default function SignUpPage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [defaultBusinessMemberRole, setDefaultBusinessMemberRole] = React.useState<
    "editor" | "viewer"
  >("editor");
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const signUpMutation = useSignUp();
  const googleMutation = useSignInWithGoogle();

  function handleEmailSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }
    signUpMutation.mutate(
      { email: email.trim(), password, locale, defaultBusinessMemberRole },
      {
        onSuccess: (hasSession) => {
          if (hasSession) {
            router.replace("/dashboard");
            return;
          }
          toast.success(t("checkEmailToConfirm"));
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  function handleGoogleSignUp() {
    googleMutation.mutate(
      { locale },
      {
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  const isSubmitting = signUpMutation.isPending;
  const isGoogleLoading = googleMutation.isPending;

  return (
    <div className="min-h-screen flex flex-col bg-muted/40">
      <AuthChromeHeader />
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md px-4 py-10">
          <Card className="p-8 shadow-lg border border-border">
            <div className="mb-6 text-center space-y-1">
              <h1 className="text-2xl font-heading font-bold tracking-tight">{t("signUpTitle")}</h1>
              <p className="text-sm text-muted-foreground">{t("signUpSubtitle")}</p>
            </div>

            <form className="space-y-4" onSubmit={handleEmailSignUp}>
              <div>
                <Label htmlFor="email">{t("email")}</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t("emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">{t("password")}</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
                <p className="mt-1 text-xs text-muted-foreground">{t("passwordHint")}</p>
              </div>
              <div>
                <Label htmlFor="confirmPassword">{t("confirmPassword")}</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>

              <div className="space-y-2 rounded-md border border-border p-3">
                <div className="space-y-1">
                  <Label htmlFor="defaultBusinessMemberRole" className="text-sm font-medium">
                    {t("defaultMemberRoleLegend")}
                  </Label>
                  <p id="default-member-role-hint" className="text-xs text-muted-foreground">
                    {t("defaultMemberRoleHint")}
                  </p>
                </div>
                <select
                  id="defaultBusinessMemberRole"
                  name="defaultBusinessMemberRole"
                  value={defaultBusinessMemberRole}
                  onChange={(e) =>
                    setDefaultBusinessMemberRole(e.target.value as "editor" | "viewer")
                  }
                  aria-describedby="default-member-role-hint default-member-role-detail"
                  className={cn(
                    "mt-2 flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm",
                    "ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <option value="editor">{t("defaultMemberRoleEditorOptionLabel")}</option>
                  <option value="viewer">{t("defaultMemberRoleViewerOptionLabel")}</option>
                </select>
                <div
                  id="default-member-role-detail"
                  className="mt-3 rounded-md bg-muted/60 px-3 py-2.5 text-sm space-y-1 border border-border/60"
                  role="region"
                  aria-live="polite"
                >
                  <p className="font-medium text-foreground">
                    {defaultBusinessMemberRole === "editor"
                      ? t("defaultMemberRoleEditorTitle")
                      : t("defaultMemberRoleViewerTitle")}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {defaultBusinessMemberRole === "editor"
                      ? t("defaultMemberRoleEditorDescription")
                      : t("defaultMemberRoleViewerDescription")}
                  </p>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting || isGoogleLoading}>
                {isSubmitting ? t("signingUp") : t("signUpSubmit")}
              </Button>
            </form>

            <div className="mt-6">
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">{t("orContinueWith")}</span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full flex items-center justify-center gap-2"
                onClick={handleGoogleSignUp}
                disabled={isGoogleLoading || isSubmitting}
              >
                <span className="text-lg">G</span>
                <span>{isGoogleLoading ? t("oauthRedirecting") : t("continueWithGoogle")}</span>
              </Button>
            </div>

            <p className="mt-4 text-sm text-center text-muted-foreground">
              {t("alreadyHaveAccount")}{" "}
              <Link href="/sign-in" className="text-primary hover:underline">
                {t("signIn")}
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
