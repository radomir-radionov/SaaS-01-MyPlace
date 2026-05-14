"use client";

import { Calendar } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/shared/components/ui/button";
import { Link, useRouter } from "@/shared/i18n/navigation";

export function AuthChromeHeader() {
  const router = useRouter();
  const t = useTranslations("Auth");

  return (
    <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2 cursor-pointer">
          <div className="size-8 shrink-0 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200">
            <Calendar className="size-5" />
          </div>
          <span className="font-heading font-bold text-xl tracking-tight truncate text-slate-900">
            MyPlace
          </span>
        </Link>
        <Button
          type="button"
          variant="ghost"
          className="shrink-0 text-slate-600 font-medium"
          onClick={() => router.back()}
        >
          {t("back")}
        </Button>
      </div>
    </header>
  );
}
