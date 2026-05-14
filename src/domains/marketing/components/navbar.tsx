"use client";

import {Link, usePathname, useRouter} from "@/shared/i18n/navigation";
import {Button} from "@/shared/components/ui/button";
import {Calendar, LayoutDashboard, LogOut, Menu} from "lucide-react";
import {useState} from "react";
import {Sheet, SheetContent, SheetTrigger} from "@/shared/components/ui/sheet";
import {LanguageSwitcher} from "@/shared/i18n/language-switcher";
import {useTranslations} from "next-intl";
import {useCurrentUser} from "@/domains/auth/queries/use-current-user";
import {useSignOut} from "@/domains/auth/mutations/use-sign-out";
import type {ServerAuthSnapshot} from "@/domains/auth/types/server-auth-snapshot";

export type NavbarProps = Readonly<{
  /** From RSC: hydrates the client session query and avoids a redundant `/api/auth/me` on mount. */
  serverSession?: ServerAuthSnapshot;
}>;

export function Navbar({serverSession}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const signOut = useSignOut();
  const [isOpen, setIsOpen] = useState(false);
  const t = useTranslations("common");
  const {data, isError} = useCurrentUser(serverSession);
  const authUser = isError ? null : data;

  const isLoggedIn = authUser != null;

  return (
    <nav className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="mx-auto flex h-16 w-full max-w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="min-w-0 shrink">
          <div className="flex items-center gap-2 cursor-pointer group">
            <div className="size-8 shrink-0 rounded-lg bg-indigo-600 flex items-center justify-center text-white group-hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight text-slate-900 truncate">
              MyPlace
            </span>
          </div>
        </Link>

        <div className="flex min-w-0 flex-1 items-center justify-end">
          <div className="hidden lg:flex items-center gap-8">
            <Link href="/features">
              <span
                className={`text-sm font-medium cursor-pointer transition-colors ${
                  pathname.startsWith("/features")
                    ? "text-primary"
                    : "text-slate-500 hover:text-primary"
                }`}
                aria-current={pathname.startsWith("/features") ? "page" : undefined}
              >
                {t("nav.features")}
              </span>
            </Link>
            <Link href="/pricing">
              <span
                className={`text-sm font-medium cursor-pointer transition-colors ${
                  pathname.startsWith("/pricing")
                    ? "text-primary"
                    : "text-slate-500 hover:text-primary"
                }`}
                aria-current={pathname.startsWith("/pricing") ? "page" : undefined}
              >
                {t("nav.pricing")}
              </span>
            </Link>
            <Link href="/business/demo-cafe" prefetch={true}>
              <span
                className={`text-sm font-medium cursor-pointer transition-colors ${
                  pathname.startsWith("/business")
                    ? "text-primary"
                    : "text-slate-500 hover:text-primary"
                }`}
                aria-current={pathname.startsWith("/business") ? "page" : undefined}
              >
                {t("nav.demoPage")}
              </span>
            </Link>

            <div className="flex items-center gap-3 ml-4">
              {isLoggedIn ? (
                <>
                  <Link href="/dashboard" prefetch={true}>
                    <Button className="bg-primary text-primary-foreground border-none shadow-sm">
                      <LayoutDashboard className="mr-2 size-4" />
                      {t("nav.dashboard")}
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-slate-200 text-slate-700 shadow-sm"
                    disabled={signOut.isPending}
                    onClick={() =>
                      signOut.mutate(undefined, {
                        onSuccess: () => {
                          router.replace("/");
                          router.refresh();
                        },
                      })
                    }
                  >
                    <LogOut className="mr-2 size-4" />
                    {t("nav.logOut")}
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/sign-in">
                    <Button variant="ghost">{t("nav.logIn")}</Button>
                  </Link>

                  <Link href="/sign-up">
                    <Button className="bg-slate-900 hover:bg-slate-800 text-white border-none shadow-sm">
                      {t("nav.getStarted")}
                    </Button>
                  </Link>
                </>
              )}
              <LanguageSwitcher />
            </div>
          </div>

          <div className="flex lg:hidden items-center">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("nav.menu")}
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[300px] sm:w-[400px]" aria-label="Main navigation menu">
                <div className="flex flex-col gap-6 mt-8">
                  <Link href="/">
                    <span
                      onClick={() => setIsOpen(false)}
                      className="text-lg font-medium cursor-pointer hover:text-primary"
                    >
                      {t("nav.home")}
                    </span>
                  </Link>
                  <Link href="/features">
                    <span
                      onClick={() => setIsOpen(false)}
                      className={`text-lg font-medium cursor-pointer ${
                        pathname.startsWith("/features")
                          ? "text-primary"
                          : "hover:text-primary"
                      }`}
                    >
                      {t("nav.features")}
                    </span>
                  </Link>
                  <Link href="/pricing">
                    <span
                      onClick={() => setIsOpen(false)}
                      className={`text-lg font-medium cursor-pointer ${
                        pathname.startsWith("/pricing")
                          ? "text-primary"
                          : "hover:text-primary"
                      }`}
                    >
                      {t("nav.pricing")}
                    </span>
                  </Link>
                  <Link href="/business/demo-cafe" prefetch={true}>
                    <span
                      onClick={() => setIsOpen(false)}
                      className={`text-lg font-medium cursor-pointer ${
                        pathname.startsWith("/business")
                          ? "text-primary"
                          : "hover:text-primary"
                      }`}
                    >
                      {t("nav.demoPage")}
                    </span>
                  </Link>
                  <div className="h-px bg-border my-2" />
                  {isLoggedIn ? (
                    <>
                      <Link href="/dashboard" prefetch={true}>
                        <Button
                          onClick={() => setIsOpen(false)}
                          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          <LayoutDashboard className="mr-2 size-4" />
                          {t("nav.dashboard")}
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full border-slate-200"
                        disabled={signOut.isPending}
                        onClick={() =>
                          signOut.mutate(undefined, {
                            onSuccess: () => {
                              setIsOpen(false);
                              router.replace("/");
                              router.refresh();
                            },
                          })
                        }
                      >
                        <LogOut className="mr-2 size-4" />
                        {t("nav.logOut")}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link href="/sign-in">
                        <Button
                          onClick={() => setIsOpen(false)}
                          variant="ghost"
                          className="w-full justify-start"
                        >
                          {t("nav.logIn")}
                        </Button>
                      </Link>
                      <Link href="/sign-up">
                        <Button
                          onClick={() => setIsOpen(false)}
                          className="w-full bg-primary text-white hover:bg-primary/90"
                        >
                          {t("nav.getStarted")}
                        </Button>
                      </Link>
                    </>
                  )}
                  <div className="h-px bg-border my-2" />
                  <LanguageSwitcher className="w-full max-w-full" />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
}
