"use client";

import {useTranslations} from "next-intl";

import type {AboutAudience} from "@/domains/marketing/components/about-audience";
import {
  aboutMissionBodyClass,
  aboutMissionSectionClass,
  aboutMissionTitleClass,
} from "@/domains/marketing/components/about-layout";
import {MarketingHeroHighlight} from "@/domains/marketing/components/about-shared";

type AboutMissionStripProps = Readonly<{
  audience: AboutAudience;
}>;

export function AboutMissionStrip({audience}: AboutMissionStripProps) {
  const t = useTranslations(`about.mission.${audience}`);

  return (
    <section className={aboutMissionSectionClass}>
      <div className="mx-auto max-w-3xl text-center">
        <h2 className={aboutMissionTitleClass}>
          {t.rich("title", {
            brand: (chunks) => (
              <MarketingHeroHighlight>{chunks}</MarketingHeroHighlight>
            ),
          })}
        </h2>
        <p className={aboutMissionBodyClass}>{t("body")}</p>
      </div>
    </section>
  );
}
