"use client";

import * as React from "react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { Calendar } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { useSignInWithGoogle } from "@/domains/auth/mutations/use-sign-in-with-google";
import { useSignUp } from "@/domains/auth/mutations/use-sign-up";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

export default function SignUpPage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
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
      { email: email.trim(), password, locale },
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
