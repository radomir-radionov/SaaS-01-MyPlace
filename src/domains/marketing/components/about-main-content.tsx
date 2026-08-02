"use client";

import {
  ArrowRight,
  LayoutDashboard,
  Link2,
  Phone,
  Search,
  Share2,
  User,
} from "lucide-react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";

import {
  AboutCtaBand,
  AboutCustomPromo,
  AboutFeatureCard,
  AboutPreviewMockup,
  MarketingHeroHighlight,
} from "@/domains/marketing/components/about-shared";
import {
  aboutCtaButtonClass,
  aboutCtaButtonFullClass,
  aboutCtaIconClass,
  aboutCtaRowClass,
  aboutFeatureIconClass,
  aboutFeaturesGridClass,
  aboutHeroContentClass,
  aboutHeroMockupWrapClass,
  aboutHeroSectionClass,
  aboutHeroShellClass,
  aboutHeroStackClass,
  aboutHeroSubtitleClass,
  aboutHeroTitleClass,
  aboutSectionHeaderClass,
  aboutSectionShellClass,
  aboutSectionSubtitleClass,
  aboutSectionTitleClass,
} from "@/domains/marketing/components/about-layout";
import { Button } from "@/shared/components/ui/button";
import { Link } from "@/shared/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const DEMO_SLUG = "demo-salon";

type AboutMainContentProps = Readonly<{
  isAuthenticated: boolean;
  memberPrimaryHref: "/pages" | "/profile";
  compact?: boolean;
}>;

export function AboutMainContent({
  isAuthenticated,
  memberPrimaryHref,
  compact = false,
}: AboutMainContentProps) {
  const t = useTranslations("about");

  return (
    <>
      <section className={aboutHeroSectionClass}>
        <div className={aboutHeroShellClass}>
          <div className={aboutHeroStackClass}>
            <div className={aboutHeroContentClass}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <h1 className={aboutHeroTitleClass}>
                  <MarketingHeroHighlight>
                    {t("heroTitleHighlight")}
                  </MarketingHeroHighlight>{" "}
                  {t("heroTitleRest")}
                </h1>
                <p className={aboutHeroSubtitleClass}>{t("heroSubtitle")}</p>
              </motion.div>

              <motion.div
                className={aboutCtaRowClass}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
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
            </div>

            <motion.div
              className={aboutHeroMockupWrapClass}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.3 }}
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
              icon={<Link2 className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.servicesProducts.title")}
              description={t("features.servicesProducts.description")}
            />
            <AboutFeatureCard
              icon={<Search className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.seo.title")}
              description={t("features.seo.description")}
            />
            <AboutFeatureCard
              icon={<Phone className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.contacts.title")}
              description={t("features.contacts.description")}
            />
            <AboutFeatureCard
              icon={<Share2 className={aboutFeatureIconClass} aria-hidden />}
              title={t("features.share.title")}
              description={t("features.share.description")}
            />
            <AboutFeatureCard
              icon={
                <LayoutDashboard className={aboutFeatureIconClass} aria-hidden />
              }
              title={t("features.dashboard.title")}
              description={t("features.dashboard.description")}
            />
          </div>

          <AboutCustomPromo
            title={t("customTitle")}
            subtitle={t("customSubtitle")}
            ctaLabel={t("customCta")}
            ctaHref="/custom"
          />
        </div>
      </section>

      <AboutCtaBand
        compact={compact}
        title={t("ctaBandTitle")}
        subtitle={t("ctaBandSubtitle")}
        buttonLabel={
          isAuthenticated ? t("member.ctaBandButton") : t("ctaBandButton")
        }
        buttonHref={isAuthenticated ? memberPrimaryHref : "/sign-up"}
      />
    </>
  );
}
