"use client";

import {useTranslations} from "next-intl";

import type {AboutAudience} from "@/domains/marketing/components/about-audience";

type AboutMissionStripProps = Readonly<{
  audience: AboutAudience;
}>;

export function AboutMissionStrip({audience}: AboutMissionStripProps) {
  const t = useTranslations(`about.mission.${audience}`);

  return (
    <section className="border-b bg-muted/20 px-4 py-8 sm:px-6 md:py-10">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="mb-3 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
          {t("title")}
        </h2>
        <p className="text-lg leading-relaxed text-slate-600">{t("body")}</p>
      </div>
    </section>
  );
}
