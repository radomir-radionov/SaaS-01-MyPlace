"use client";

import {Navbar} from "@/domains/marketing/components/navbar";
import {Button} from "@/shared/components/ui/button";
import {Link} from "@/shared/i18n/navigation";
import {ArrowRight, Check, Zap, Calendar, User, Shield} from "lucide-react";
import {motion} from "framer-motion";
import {useTranslations} from "next-intl";
import {useCurrentUser} from "@/domains/auth/queries/use-current-user";

export default function HomePageClient() {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const {data, isPending, isError} = useCurrentUser();
  const isAuthenticated = !isPending && !isError && data != null;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <Navbar />

      <section className="py-20 lg:py-32 px-4 overflow-hidden bg-gradient-to-b from-slate-50 to-white">
        <div className="container mx-auto">
          <div className="flex flex-col items-center gap-12 min-[1600px]:flex-row min-[1600px]:items-center min-[1600px]:gap-16 min-[1800px]:gap-20">
            <div className="flex w-full flex-1 flex-col space-y-8 text-center min-[1600px]:max-w-xl min-[1600px]:text-left">
              <motion.div
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5}}
              >
                <div className="inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-semibold text-primary bg-primary/5 mb-6">
                  <Zap className="mr-2 size-4" />
                  {isAuthenticated ? t("member.pill") : t("pill")}
                </div>
                <h1 className="text-4xl sm:text-5xl min-[1600px]:text-7xl font-bold tracking-tight text-slate-900 mb-6">
                  {isAuthenticated ? (
                    <>
                      {t("member.heroTitleBefore")}{" "}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                        {t("member.heroTitleHighlight")}
                      </span>
                      {t("member.heroTitleAfter")
                        ? ` ${t("member.heroTitleAfter")}`
                        : null}
                    </>
                  ) : (
                    <>
                      {t("heroTitleBefore")}{" "}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                        {t("heroTitleHighlight")}
                      </span>{" "}
                      {t("heroTitleAfter")}
                    </>
                  )}
                </h1>
                <p className="text-xl text-slate-500 max-w-2xl mx-auto min-[1600px]:mx-0 leading-relaxed">
                  {isAuthenticated ? t("member.heroSubtitle") : t("heroSubtitle")}
                </p>
              </motion.div>

              <motion.div
                className="flex flex-col sm:flex-row gap-4 justify-center min-[1600px]:justify-start"
                initial={{opacity: 0, y: 20}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.5, delay: 0.2}}
              >
                {isAuthenticated ? (
                  <>
                    <Link href="/dashboard">
                      <Button
                        size="lg"
                        className="h-12 px-8 text-lg rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all bg-primary hover:bg-primary/90 w-full sm:w-auto"
                      >
                        {t("member.goToDashboard")}
                        <ArrowRight className="ml-2 size-5" />
                      </Button>
                    </Link>
                    <Link href="/business/demo-cafe">
                      <Button
                        size="lg"
                        variant="outline"
                        className="h-12 px-8 text-lg rounded-full border-2 border-border hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors w-full sm:w-auto"
                      >
                        {t("ctaDemo")}
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/sign-up">
                      <Button
                        size="lg"
                        className="h-12 px-8 text-lg rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all bg-primary hover:bg-primary/90"
                      >
                        {t("ctaStart")}
                        <ArrowRight className="ml-2 size-5" />
                      </Button>
                    </Link>
                    <Link href="/business/demo-cafe">
                      <Button
                        size="lg"
                        variant="outline"
                        className="h-12 px-8 text-lg rounded-full border-2 border-border hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
                      >
                        {t("ctaDemo")}
                      </Button>
                    </Link>
                  </>
                )}
              </motion.div>

              {!isAuthenticated ? (
                <div className="pt-8 flex items-center justify-center min-[1600px]:justify-start gap-8 text-slate-400">
                  <div className="flex items-center gap-2">
                    <Check className="size-4 text-primary" /> {t("trustNoCard")}
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="size-4 text-primary" /> {t("trustCancel")}
                  </div>
                </div>
              ) : null}
            </div>

            <motion.div
              className="relative flex w-full flex-1 min-[1600px]:min-w-0 min-[1600px]:flex-[1.25]"
              initial={{opacity: 0, scale: 0.95}}
              animate={{opacity: 1, scale: 1}}
              transition={{duration: 0.7, delay: 0.3}}
            >
              <div className="relative z-10 w-full rounded-[28px] border border-slate-200/80 bg-white/70 p-3 shadow-2xl shadow-primary/15 backdrop-blur-md sm:p-4">
                <div className="relative flex min-h-[min(52vh,520px)] w-full flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-br from-slate-50 via-white to-primary/[0.08] ring-1 ring-inset ring-slate-900/[0.06] sm:min-h-[min(48vh,560px)] min-[1600px]:min-h-[min(58vh,620px)]">
                  <div className="flex items-center gap-2 border-b border-slate-200/80 bg-white/60 px-4 py-3 sm:px-5">
                    <span className="size-2.5 rounded-full bg-red-400/90" aria-hidden />
                    <span className="size-2.5 rounded-full bg-amber-400/90" aria-hidden />
                    <span className="size-2.5 rounded-full bg-emerald-400/90" aria-hidden />
                    <span className="ml-2 truncate text-xs font-medium text-slate-400">
                      {t("previewCaption")}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center sm:gap-5 sm:px-10 sm:py-14 min-[1600px]:flex-row min-[1600px]:items-center min-[1600px]:gap-3">
                    <p className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl xl:text-[3.25rem] xl:leading-[1.1]">
                      {t("features.sellerPage.title")}
                    </p>
                    <span
                      className="hidden min-[1600px]:inline text-2xl font-semibold text-slate-300 xl:text-3xl"
                      aria-hidden
                    >
                      ·
                    </span>
                    <p className="text-balance text-xl font-semibold text-primary sm:text-2xl lg:text-3xl min-[1600px]:shrink-0">
                      {t("features.servicesGoods.title")}
                    </p>
                  </div>
                </div>
              </div>
              <div className="absolute -top-10 -right-10 -z-10 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
              <div className="absolute -bottom-10 -left-10 -z-10 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4 text-slate-900">
              {t("section2Title")}
            </h2>
            <p className="text-lg text-slate-500">{t("section2Subtitle")}</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<User className="size-8 text-primary" />}
              title={t("features.sellerPage.title")}
              description={t("features.sellerPage.description")}
            />
            <FeatureCard
              icon={<Calendar className="size-8 text-primary" />}
              title={t("features.servicesGoods.title")}
              description={t("features.servicesGoods.description")}
            />
            <FeatureCard
              icon={<Shield className="size-8 text-primary" />}
              title={t("features.share.title")}
              description={t("features.share.description")}
            />
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-3xl md:text-5xl font-bold mb-8 tracking-tight">
            {isAuthenticated ? t("member.ctaBandTitle") : t("ctaBandTitle")}
          </h2>
          <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
            {isAuthenticated ? t("member.ctaBandSubtitle") : t("ctaBandSubtitle")}
          </p>
          {isAuthenticated ? (
            <Link href="/dashboard">
              <Button
                size="lg"
                className="h-14 px-10 text-lg rounded-full bg-white text-slate-900 hover:bg-slate-100"
              >
                {t("member.ctaBandButton")}
              </Button>
            </Link>
          ) : (
            <Link href="/sign-up">
              <Button
                size="lg"
                className="h-14 px-10 text-lg rounded-full bg-white text-slate-900 hover:bg-slate-100"
              >
                {t("ctaBandButton")}
              </Button>
            </Link>
          )}
        </div>
        <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none">
          <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-primary rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-accent rounded-full blur-[100px]" />
        </div>
      </section>

      <footer className="py-12 bg-slate-50 border-t border-slate-100">
        <div className="mx-auto flex w-full max-w-full flex-col gap-6 px-4 text-sm text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <p className="text-left">{tc("footer.copyright")}</p>
          <div className="flex flex-wrap justify-end gap-6">
            <a href="#" className="hover:text-slate-900">
              {tc("footer.privacy")}
            </a>
            <a href="#" className="hover:text-slate-900">
              {tc("footer.terms")}
            </a>
            <a href="#" className="hover:text-slate-900">
              {tc("footer.support")}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-8 rounded-2xl border border-slate-100 bg-white hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 hover:-translate-y-1 group">
      <div className="mb-6 w-14 h-14 rounded-xl bg-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3 text-slate-900 group-hover:text-primary transition-colors">
        {title}
      </h3>
      <p className="text-slate-500 leading-relaxed">{description}</p>
    </div>
  );
}
