"use client";

import * as React from "react";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { Calendar } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  nextParamToAppHref,
  sanitizeNextPath,
} from "@/shared/lib/i18n/auth-paths";
import { useSignInWithGoogle } from "@/domains/auth/mutations/use-sign-in-with-google";
import { useSignInWithPassword } from "@/domains/auth/mutations/use-sign-in-with-password";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

export default function SignInPage() {
  const [showPassword, setShowPassword] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const authErrorToastShown = React.useRef(false);
  const signInMutation = useSignInWithPassword();
  const googleMutation = useSignInWithGoogle();

  React.useEffect(() => {
    if (searchParams.get("error") !== "auth") return;
    if (authErrorToastShown.current) return;
    authErrorToastShown.current = true;
    toast.error(t("authErrorGeneric"));
    router.replace("/sign-in");
  }, [searchParams, router, t]);

  function postSignInHref(): string {
    const raw = searchParams.get("next");
    const safe = raw ? sanitizeNextPath(raw, locale) : null;
    if (safe) return nextParamToAppHref(safe);
    return "/dashboard";
  }

  function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    signInMutation.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () => {
          router.replace(postSignInHref());
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  function handleGoogleSignIn() {
    googleMutation.mutate(
      { locale },
      {
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : t("authErrorGeneric"));
        },
      },
    );
  }

  const isSubmitting = signInMutation.isPending;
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
              <h1 className="text-2xl font-heading font-bold tracking-tight">{t("signIn")}</h1>
              <p className="text-sm text-muted-foreground">{t("signInSubtitle")}</p>
            </div>

            <form className="space-y-4" onSubmit={handleEmailSignIn}>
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
              <div className="space-y-2">
                <div>
                  <Label htmlFor="password">{t("password")}</Label>
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-muted-foreground">
                    <input
                      type="checkbox"
                      className="h-3 w-3 rounded border-border"
                      checked={showPassword}
                      onChange={(e) => setShowPassword(e.target.checked)}
                    />
                    {t("showPassword")}
                  </label>
                  <Link href="/forgot-password" className="text-primary hover:underline">
                    {t("forgotPassword")}
                  </Link>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? t("signingIn") : t("signIn")}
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
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading || isSubmitting}
              >
                <span className="text-lg">G</span>
                <span>{isGoogleLoading ? t("oauthRedirecting") : t("continueWithGoogle")}</span>
              </Button>
            </div>

            <p className="mt-4 text-sm text-center text-muted-foreground">
              {t("noAccount")}{" "}
              <Link href="/sign-up" className="text-primary hover:underline">
                {t("signUp")}
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
