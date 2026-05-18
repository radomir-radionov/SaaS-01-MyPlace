"use client";

import {ArrowRight, Calendar, Check, Shield, User, Zap} from "lucide-react";
import {motion} from "framer-motion";
import {useTranslations} from "next-intl";

import { AboutOwnerFeaturesSection } from "@/domains/marketing/components/about-owner-features-section";
import {
  AboutFeatureCard,
  AboutFooter,
  AboutPreviewMockup,
} from "@/domains/marketing/components/about-shared";
import {Button} from "@/shared/components/ui/button";
import {Link} from "@/shared/i18n/navigation";
import {cn} from "@/shared/lib/utils";

const DEMO_SLUG = "demo-cafe";

type AboutOwnerContentProps = Readonly<{
  isAuthenticated: boolean;
  compact?: boolean;
}>;

export function AboutOwnerContent({
  isAuthenticated,
  compact = false,
}: AboutOwnerContentProps) {
  const t = useTranslations("about");

  return (
    <>
      <section className="overflow-hidden bg-gradient-to-b from-slate-50 to-white pb-12 pt-2 md:pt-4 lg:pb-16">
        <div className="px-0 sm:px-2">
          <div className="flex flex-col items-center gap-10 min-[1600px]:flex-row min-[1600px]:items-start min-[1600px]:gap-12 min-[1800px]:gap-16">
            <div className="flex w-full flex-1 flex-col space-y-6 text-center min-[1600px]:max-w-xl min-[1600px]:text-left">
              <motion.div
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5}}
              >
                <div className="mb-6 inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-semibold text-primary">
                  <Zap className="mr-2 size-4" aria-hidden />
                  {isAuthenticated ? t("member.pill") : t("pill")}
                </div>
                <h1 className="mb-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl min-[1600px]:text-7xl">
                  {isAuthenticated ? (
                    <>
                      {t("member.heroTitleBefore")}{" "}
                      <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                        {t("member.heroTitleHighlight")}
                      </span>
                      {t("member.heroTitleAfter")
                        ? ` ${t("member.heroTitleAfter")}`
                        : null}
                    </>
                  ) : (
                    <>
                      {t("heroTitleBefore")}{" "}
                      <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                        {t("heroTitleHighlight")}
                      </span>{" "}
                      {t("heroTitleAfter")}
                    </>
                  )}
                </h1>
                <p className="mx-auto max-w-2xl text-xl leading-relaxed text-slate-500 min-[1600px]:mx-0">
                  {isAuthenticated ? t("member.heroSubtitle") : t("heroSubtitle")}
                </p>
              </motion.div>

              <motion.div
                className="flex flex-col justify-center gap-4 sm:flex-row min-[1600px]:justify-start"
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5, delay: 0.2}}
              >
                {isAuthenticated ? (
                  <>
                    <Button
                      size="lg"
                      className="h-12 w-full rounded-full bg-primary px-8 text-lg shadow-lg shadow-primary/20 hover:bg-primary/90 sm:w-auto"
                      asChild
                    >
                      <Link href="/">
                        {t("member.goToDashboard")}
                        <ArrowRight className="ml-2 size-5" aria-hidden />
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-12 w-full rounded-full border-2 border-border px-8 text-lg hover:border-primary/40 hover:bg-primary/5 hover:text-primary sm:w-auto"
                      asChild
                    >
                      <Link href={`/business/${DEMO_SLUG}`}>{t("ctaDemo")}</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="lg"
                      className="h-12 rounded-full bg-primary px-8 text-lg shadow-lg shadow-primary/20 hover:bg-primary/90"
                      asChild
                    >
                      <Link href="/sign-up">
                        {t("ctaStart")}
                        <ArrowRight className="ml-2 size-5" aria-hidden />
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-12 rounded-full border-2 border-border px-8 text-lg hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                      asChild
                    >
                      <Link href={`/business/${DEMO_SLUG}`}>{t("ctaDemo")}</Link>
                    </Button>
                  </>
                )}
              </motion.div>

              {!isAuthenticated ? (
                <motion.div
                  className="flex items-center justify-center gap-8 pt-4 text-slate-400 min-[1600px]:justify-start"
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  transition={{duration: 0.5, delay: 0.3}}
                >
                  <div className="flex items-center gap-2">
                    <Check className="size-4 text-primary" aria-hidden />
                    {t("trustNoCard")}
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="size-4 text-primary" aria-hidden />
                    {t("trustCancel")}
                  </div>
                </motion.div>
              ) : null}
            </div>

            <motion.div
              className="relative flex w-full flex-1 min-[1600px]:min-w-0 min-[1600px]:flex-[1.25]"
              initial={{opacity: 0, scale: 0.95}}
              animate={{opacity: 1, scale: 1}}
              transition={{duration: 0.7, delay: 0.3}}
            >
              <AboutPreviewMockup
                caption={t("previewCaption")}
                primaryLine={t("features.sellerPage.title")}
                secondaryLine={t("features.servicesProducts.title")}
              />
              <div className="absolute -right-10 -top-10 -z-10 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
              <div className="absolute -bottom-10 -left-10 -z-10 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
            </motion.div>
          </div>
        </div>
      </section>

      <section className={cn("bg-white", compact ? "py-10" : "py-16")}>
        <div className="px-0 sm:px-2">
          <div className="mx-auto mb-16 max-w-3xl text-center">
            <h2 className="mb-4 text-3xl font-bold text-slate-900">{t("section2Title")}</h2>
            <p className="text-lg text-slate-500">{t("section2Subtitle")}</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            <AboutFeatureCard
              icon={<User className="size-8 text-primary" aria-hidden />}
              title={t("features.sellerPage.title")}
              description={t("features.sellerPage.description")}
            />
            <AboutFeatureCard
              icon={<Calendar className="size-8 text-primary" aria-hidden />}
              title={t("features.servicesProducts.title")}
              description={t("features.servicesProducts.description")}
            />
            <AboutFeatureCard
              icon={<Shield className="size-8 text-primary" aria-hidden />}
              title={t("features.share.title")}
              description={t("features.share.description")}
            />
          </div>
        </div>
      </section>

      <section
        className={cn(
          "relative overflow-hidden bg-slate-900 text-white",
          compact ? "py-10" : "py-16",
        )}
      >
        <div
          className={cn(
            "relative z-10 mx-auto text-center",
            compact ? "px-0" : "container px-4",
          )}
        >
          <h2 className="mb-8 text-3xl font-bold tracking-tight md:text-5xl">
            {isAuthenticated ? t("member.ctaBandTitle") : t("ctaBandTitle")}
          </h2>
          <p className="mx-auto mb-10 max-w-2xl text-xl text-slate-300">
            {isAuthenticated ? t("member.ctaBandSubtitle") : t("ctaBandSubtitle")}
          </p>
          {isAuthenticated ? (
            <Button
              size="lg"
              className="h-14 rounded-full bg-white px-10 text-lg text-slate-900 hover:bg-slate-100"
              asChild
            >
              <Link href="/">{t("member.ctaBandButton")}</Link>
            </Button>
          ) : (
            <Button
              size="lg"
              className="h-14 rounded-full bg-white px-10 text-lg text-slate-900 hover:bg-slate-100"
              asChild
            >
              <Link href="/sign-up">{t("ctaBandButton")}</Link>
            </Button>
          )}
        </div>
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <div className="absolute left-1/4 top-1/2 h-96 w-96 rounded-full bg-primary blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-accent blur-[100px]" />
        </div>
      </section>

      <AboutOwnerFeaturesSection compact={compact} />

      <AboutFooter />
    </>
  );
}
