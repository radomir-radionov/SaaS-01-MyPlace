"use client";

import {Link, usePathname} from "@/shared/i18n/navigation";
import {Button} from "@/shared/components/ui/button";
import {Calendar, LayoutDashboard, Menu} from "lucide-react";
import {useEffect, useState} from "react";
import {Sheet, SheetContent, SheetTrigger} from "@/shared/components/ui/sheet";
import {LanguageSwitcher} from "@/shared/i18n/language-switcher";
import {useTranslations} from "next-intl";

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileSheetMounted, setIsMobileSheetMounted] = useState(false);
  const t = useTranslations("common");

  useEffect(() => {
    setIsMobileSheetMounted(true);
  }, []);

  const isLoggedIn = pathname.includes("/dashboard");

  return (
    <nav className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/">
          <div className="flex items-center gap-2 cursor-pointer group">
            <div className="size-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white group-hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200">
              <Calendar className="size-5" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight text-slate-900">
              MyPlace
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-8">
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
          <Link href="/business/demo-cafe">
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
              <Link href="/dashboard">
                <Button className="bg-primary text-primary-foreground border-none shadow-sm">
                  <LayoutDashboard className="mr-2 size-4" />
                  {t("nav.dashboard")}
                </Button>
              </Link>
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

        {isMobileSheetMounted ? (
          <div className="hidden">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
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
                  <Link href="/business/demo-cafe">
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
                </div>
              </SheetContent>
            </Sheet>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
