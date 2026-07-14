"use client";

import {
  ArrowRight,
  Calendar,
  Check,
  MessageCircle,
  Search,
  Shield,
  User,
  Zap,
} from "lucide-react";
import {motion} from "framer-motion";
import {useTranslations} from "next-intl";

import {
  AboutCtaBandGroup,
  AboutFeatureCard,
  AboutPreviewMockup,
  MarketingHeroHighlight,
} from "@/domains/marketing/components/about-shared";
import {
  aboutCtaButtonFullClass,
  aboutCtaIconClass,
  aboutCtaRowClass,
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

const DEMO_SLUG = "demo-salon";

type AboutOwnerContentProps = Readonly<{
  isAuthenticated: boolean;
  memberPrimaryHref: "/pages" | "/overview" | "/profile";
  compact?: boolean;
}>;

export function AboutOwnerContent({
  isAuthenticated,
  memberPrimaryHref,
  compact = false,
}: AboutOwnerContentProps) {
  const t = useTranslations("about");
  const tExplore = useTranslations("about.owner.exploreMore");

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
                  <Zap className="mr-2 size-4" aria-hidden />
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
                className={aboutCtaRowClass}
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
                      <Link href={memberPrimaryHref}>
                        {t("member.goToDashboard")}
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
                ) : (
                  <>
                    <Button
                      size="lg"
                      variant="gradient"
                      className={aboutCtaButtonFullClass}
                      asChild
                    >
                      <Link href="/sign-up">
                        {t("ctaStart")}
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
                    {t("trustNoCard")}
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <Check className="size-3.5 text-price sm:size-4" aria-hidden />
                    {t("trustCancel")}
                  </div>
                </motion.div>
              ) : null}
            </div>

            <motion.div
              className={aboutHeroMockupWrapClass}
              initial={{opacity: 0, scale: 0.95}}
              animate={{opacity: 1, scale: 1}}
              transition={{duration: 0.7, delay: 0.3}}
            >
              <AboutPreviewMockup
                caption={t("previewCaption")}
                primaryLine={t("features.sellerPage.title")}
                secondaryLine={t("features.servicesProducts.title")}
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
              icon={<User className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.sellerPage.title")}
              description={t("features.sellerPage.description")}
            />
            <AboutFeatureCard
              icon={<Calendar className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.servicesProducts.title")}
              description={t("features.servicesProducts.description")}
            />
            <AboutFeatureCard
              icon={<Search className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.seo.title")}
              description={t("features.seo.description")}
            />
            <AboutFeatureCard
              icon={
                <MessageCircle className={aboutFeatureIconClass} aria-hidden />
              }
              title={t("features.messaging.title")}
              description={t("features.messaging.description")}
            />
            <AboutFeatureCard
              icon={<Shield className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.share.title")}
              description={t("features.share.description")}
            />
          </div>
        </div>
      </section>

      <AboutCtaBandGroup
        compact={compact}
        items={[
          {
            title: isAuthenticated ? t("member.ctaBandTitle") : t("ctaBandTitle"),
            subtitle: isAuthenticated
              ? t("member.ctaBandSubtitle")
              : t("ctaBandSubtitle"),
            buttonLabel: isAuthenticated
              ? t("member.ctaBandButton")
              : t("ctaBandButton"),
            buttonHref: isAuthenticated ? memberPrimaryHref : "/sign-up",
            variant: "primary",
          },
          {
            title: tExplore("title"),
            subtitle: tExplore("subtitle"),
            buttonLabel: tExplore("button"),
            buttonHref: "/pages",
            variant: "outline",
          },
        ]}
      />
    </>
  );
}
