"use client";

import {ArrowRight, Check, Heart, Search, Store} from "lucide-react";
import {motion} from "framer-motion";
import {useTranslations} from "next-intl";

import {
  AboutCtaBand,
  AboutFeatureCard,
  AboutFooter,
  MarketingHeroHighlight,
} from "@/domains/marketing/components/about-shared";
import { AboutClientCatalogPreview } from "@/domains/marketing/components/about-client-catalog-preview";
import {
  aboutCtaButtonFullClass,
  aboutCtaIconClass,
  aboutCtaRowClass,
  aboutCtaRowMultiClass,
  aboutFeatureIconClass,
  aboutFeaturesGridClass,
  aboutHeroContentClass,
  aboutHeroMockupWrapClass,
  aboutHeroPillClass,
  aboutHeroSectionClass,
  aboutHeroShellClass,
  aboutHeroStackClass,
  aboutHeroSubtitleClass,
  aboutHeroTitleClass,
  aboutSectionHeaderClass,
  aboutSectionShellClass,
  aboutSectionSubtitleClass,
  aboutSectionTitleClass,
  aboutTrustRowClass,
} from "@/domains/marketing/components/about-layout";
import {Button} from "@/shared/components/ui/button";
import {Link} from "@/shared/i18n/navigation";
import {cn} from "@/shared/lib/utils";

const DEMO_SLUG = "demo-cafe";

type AboutClientContentProps = Readonly<{
  isAuthenticated: boolean;
  compact?: boolean;
}>;

export function AboutClientContent({
  isAuthenticated,
  compact = false,
}: AboutClientContentProps) {
  const t = useTranslations("about.client");

  return (
    <>
      <section className={aboutHeroSectionClass}>
        <div className={aboutHeroShellClass}>
          <div className={aboutHeroStackClass}>
            <div className={aboutHeroContentClass}>
              <motion.div
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5}}
              >
                <div className={aboutHeroPillClass}>
                  <Search className="mr-2 size-4" aria-hidden />
                  {isAuthenticated ? t("member.pill") : t("pill")}
                </div>
                <h1 className={aboutHeroTitleClass}>
                  {isAuthenticated ? (
                    <>
                      {t("member.heroTitleBefore")}{" "}
                      <MarketingHeroHighlight>
                        {t("member.heroTitleHighlight")}
                      </MarketingHeroHighlight>
                      {t("member.heroTitleAfter")
                        ? ` ${t("member.heroTitleAfter")}`
                        : null}
                    </>
                  ) : (
                    <>
                      {t("heroTitleBefore")}{" "}
                      <MarketingHeroHighlight>
                        {t("heroTitleHighlight")}
                      </MarketingHeroHighlight>{" "}
                      {t("heroTitleAfter")}
                    </>
                  )}
                </h1>
                <p className={aboutHeroSubtitleClass}>
                  {isAuthenticated ? t("member.heroSubtitle") : t("heroSubtitle")}
                </p>
              </motion.div>

              <motion.div
                className={
                  isAuthenticated ? aboutCtaRowMultiClass : aboutCtaRowClass
                }
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5, delay: 0.2}}
              >
                {isAuthenticated ? (
                  <>
                    <Button
                      size="lg"
                      variant="gradient"
                      className={aboutCtaButtonFullClass}
                      asChild
                    >
                      <Link href="/">
                        {t("member.goToSearch")}
                        <ArrowRight className={aboutCtaIconClass} aria-hidden />
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className={aboutCtaButtonFullClass}
                      asChild
                    >
                      <Link href="/following">
                        <Heart className="mr-1.5 size-4 sm:mr-2 sm:size-[1.125rem]" aria-hidden />
                        {t("member.goToFollowing")}
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className={aboutCtaButtonFullClass}
                      asChild
                    >
                      <Link href="/favorites">
                        <Heart className="mr-1.5 size-4 sm:mr-2 sm:size-[1.125rem]" aria-hidden />
                        {t("member.goToFavorites")}
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="lg"
                      variant="gradient"
                      className={aboutCtaButtonFullClass}
                      asChild
                    >
                      <Link href="/">
                        {t("ctaBrowse")}
                        <ArrowRight className={aboutCtaIconClass} aria-hidden />
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className={aboutCtaButtonFullClass}
                      asChild
                    >
                      <Link href={`/business/${DEMO_SLUG}`}>{t("ctaDemo")}</Link>
                    </Button>
                  </>
                )}
              </motion.div>

              {!isAuthenticated ? (
                <motion.div
                  className={aboutTrustRowClass}
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  transition={{duration: 0.5, delay: 0.3}}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <Check className="size-3.5 text-price sm:size-4" aria-hidden />
                    {t("trustFree")}
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <Check className="size-3.5 text-price sm:size-4" aria-hidden />
                    {t("trustNoAccount")}
                  </div>
                </motion.div>
              ) : null}
            </div>

            <motion.div
              className={aboutHeroMockupWrapClass}
              initial={{opacity: 0, y: 16}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.6, delay: 0.25}}
            >
              <AboutClientCatalogPreview
                caption={t("previewCaption")}
                searchPlaceholder={t("previewSearchPlaceholder")}
                tabPages={t("previewTabPages")}
                tabServices={t("previewTabServices")}
                tabProducts={t("previewTabProducts")}
                listings={[
                  {
                    name: t("previewListings.cafe.name"),
                    category: t("previewListings.cafe.category"),
                    rating: t("previewListings.cafe.rating"),
                    accentClass: "from-amber-100 via-orange-50 to-rose-100",
                    favorited: true,
                  },
                  {
                    name: t("previewListings.yoga.name"),
                    category: t("previewListings.yoga.category"),
                    rating: t("previewListings.yoga.rating"),
                    accentClass: "from-violet-100 via-fuchsia-50 to-pink-100",
                  },
                  {
                    name: t("previewListings.studio.name"),
                    category: t("previewListings.studio.category"),
                    rating: t("previewListings.studio.rating"),
                    accentClass: "from-sky-100 via-indigo-50 to-violet-100",
                  },
                ]}
              />
            </motion.div>
          </div>
        </div>
      </section>

      <section className={cn(aboutSectionShellClass, compact && "py-8")}>
        <div className={aboutHeroShellClass}>
          <div className={aboutSectionHeaderClass}>
            <h2 className={aboutSectionTitleClass}>{t("section2Title")}</h2>
            <p className={aboutSectionSubtitleClass}>{t("section2Subtitle")}</p>
          </div>
          <div className={aboutFeaturesGridClass}>
            <AboutFeatureCard
              icon={<Search className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.search.title")}
              description={t("features.search.description")}
            />
            <AboutFeatureCard
              icon={<Store className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.pages.title")}
              description={t("features.pages.description")}
            />
            <AboutFeatureCard
              icon={<Heart className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.save.title")}
              description={t("features.save.description")}
            />
          </div>
        </div>
      </section>

      <AboutCtaBand
        compact={compact}
        title={isAuthenticated ? t("member.ctaBandTitle") : t("ctaBandTitle")}
        subtitle={
          isAuthenticated ? t("member.ctaBandSubtitle") : t("ctaBandSubtitle")
        }
        buttonLabel={
          isAuthenticated ? t("member.ctaBandButton") : t("ctaBandButton")
        }
        buttonHref="/"
      />

      <AboutFooter />
    </>
  );
}
