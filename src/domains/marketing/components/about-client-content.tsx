"use client";

import {ArrowRight, Check, Heart, Search, ShoppingCart, Store} from "lucide-react";
import {motion} from "framer-motion";
import {useTranslations} from "next-intl";

import {
  AboutCtaBand,
  AboutFeatureCard,
  AboutFooter,
  AboutPreviewMockup,
  MarketingHeroHighlight,
} from "@/domains/marketing/components/about-shared";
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
      <section className="overflow-hidden bg-gradient-to-b from-slate-50 to-white pb-12 pt-2 md:pt-4 lg:pb-16">
        <div className="px-0 sm:px-2">
          <div className="flex flex-col items-center gap-10 min-[1600px]:flex-row min-[1600px]:items-start min-[1600px]:gap-12 min-[1800px]:gap-16">
            <div className="flex w-full flex-1 flex-col space-y-6 text-center min-[1600px]:max-w-xl min-[1600px]:text-left">
              <motion.div
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5}}
              >
                <div className="mb-6 inline-flex items-center rounded-full border border-accent/20 bg-accent/5 px-4 py-1.5 text-sm font-semibold text-accent">
                  <Search className="mr-2 size-4" aria-hidden />
                  {isAuthenticated ? t("member.pill") : t("pill")}
                </div>
                <h1 className="mb-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl min-[1600px]:text-7xl">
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
                <p className="mx-auto max-w-2xl text-xl leading-relaxed text-slate-500 min-[1600px]:mx-0">
                  {isAuthenticated ? t("member.heroSubtitle") : t("heroSubtitle")}
                </p>
              </motion.div>

              <motion.div
                className="flex flex-col justify-center gap-4 sm:flex-row sm:flex-wrap min-[1600px]:justify-start"
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5, delay: 0.2}}
              >
                {isAuthenticated ? (
                  <>
                    <Button
                      size="lg"
                      className="h-12 w-full rounded-full bg-primary px-8 text-lg text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90 sm:w-auto"
                      asChild
                    >
                      <Link href="/">
                        {t("member.goToSearch")}
                        <ArrowRight className="ml-2 size-5" aria-hidden />
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-12 w-full rounded-full border-2 border-border px-8 text-lg hover:border-accent/40 hover:bg-accent/5 hover:text-accent sm:w-auto"
                      asChild
                    >
                      <Link href="/following">
                        <Heart className="mr-2 size-5" aria-hidden />
                        {t("member.goToFollowing")}
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-12 w-full rounded-full border-2 border-border px-8 text-lg hover:border-accent/40 hover:bg-accent/5 hover:text-accent sm:w-auto"
                      asChild
                    >
                      <Link href="/cart">
                        <ShoppingCart className="mr-2 size-5" aria-hidden />
                        {t("member.goToCart")}
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="lg"
                      className="h-12 rounded-full bg-primary px-8 text-lg text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90"
                      asChild
                    >
                      <Link href="/">
                        {t("ctaBrowse")}
                        <ArrowRight className="ml-2 size-5" aria-hidden />
                      </Link>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-12 rounded-full border-2 border-border px-8 text-lg hover:border-accent/40 hover:bg-accent/5 hover:text-accent"
                      asChild
                    >
                      <Link href={`/business/${DEMO_SLUG}`}>{t("ctaDemo")}</Link>
                    </Button>
                  </>
                )}
              </motion.div>

              {!isAuthenticated ? (
                <motion.div
                  className="flex flex-col items-center justify-center gap-3 pt-4 text-slate-400 sm:flex-row sm:gap-8 min-[1600px]:justify-start"
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  transition={{duration: 0.5, delay: 0.3}}
                >
                  <div className="flex items-center gap-2">
                    <Check className="size-4 text-accent" aria-hidden />
                    {t("trustFree")}
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="size-4 text-accent" aria-hidden />
                    {t("trustNoAccount")}
                  </div>
                </motion.div>
              ) : null}
            </div>

            <motion.div
              className="relative flex w-full flex-1 min-[1600px]:min-w-0 min-[1600px]:flex-[1.25]"
              initial={{opacity: 0, scale: 0.95}}
              animate={{opacity: 1, scale: 1 }}
              transition={{duration: 0.7, delay: 0.3}}
            >
              <AboutPreviewMockup
                caption={t("previewCaption")}
                primaryLine={t("features.search.title")}
                secondaryLine={t("features.save.title")}
              />
              <div className="absolute -right-10 -top-10 -z-10 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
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
              icon={<Search className="size-8 text-accent" aria-hidden />}
              title={t("features.search.title")}
              description={t("features.search.description")}
            />
            <AboutFeatureCard
              icon={<Store className="size-8 text-accent" aria-hidden />}
              title={t("features.pages.title")}
              description={t("features.pages.description")}
            />
            <AboutFeatureCard
              icon={<Heart className="size-8 text-accent" aria-hidden />}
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

      <AboutFooter showPricingLink={false} />
    </>
  );
}
