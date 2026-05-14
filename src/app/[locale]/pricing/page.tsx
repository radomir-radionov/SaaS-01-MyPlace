import type {Metadata} from "next";
import {Navbar} from "@/domains/marketing/components/navbar";
import {Button} from "@/shared/components/ui/button";
import {getPathname, Link} from "@/shared/i18n/navigation";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {routing} from "@/shared/i18n/routing";
import {Check} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import {Input} from "@/shared/components/ui/input";
import {Label} from "@/shared/components/ui/label";

export const dynamic = "force-static";

type PageProps = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({
    locale,
    namespace: "pricing",
  });
  const path = await getPathname({locale, href: "/pricing"});

  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/pricing"}),
        ru: await getPathname({locale: "ru", href: "/pricing"}),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/pricing",
        }),
      },
    },
  };
}

export default async function Pricing({params}: PageProps) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations({locale, namespace: "pricing"});

  const freeFeatures = [
    t("cards.free.features.f1"),
    t("cards.free.features.f2"),
    t("cards.free.features.f3"),
    t("cards.free.features.f4"),
    t("cards.free.features.f5"),
    t("cards.free.features.f6"),
    t("cards.free.features.f7"),
  ];

  const proFeatures = [
    t("cards.pro.features.f1"),
    t("cards.pro.features.f2"),
    t("cards.pro.features.f3"),
    t("cards.pro.features.f4"),
    t("cards.pro.features.f5"),
    t("cards.pro.features.f6"),
    t("cards.pro.features.f7"),
  ];

  return (
    <div className="min-h-screen flex flex-col font-sans bg-background">
      <Navbar />

      <section className="py-20 px-4">
        <div className="container mx-auto text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">
            {t("title")}
          </h1>
          <p className="text-xl text-muted-foreground mb-12">
            {t("subtitle")}
          </p>
        </div>

        <div className="container mx-auto px-4 grid md:grid-cols-2 gap-8 max-w-4xl">
          <PricingCard
            title={t("cards.free.title")}
            price={t("cards.free.price")}
            description={t("cards.free.description")}
            features={freeFeatures}
            cta={t("cards.free.cta")}
            ctaVariant="outline"
          />
          <PricingCard
            title={t("cards.pro.title")}
            price={t("cards.pro.price")}
            period={t("cards.pro.period")}
            description={t("cards.pro.description")}
            isPopular
            mostPopularLabel={t("cards.pro.mostPopular")}
            features={proFeatures}
            cta={t("cards.pro.cta")}
            ctaVariant="default"
          />
        </div>
      </section>

      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl font-bold mb-10 text-center">
            {t("faqTitle")}
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="cancelAnytime">
              <AccordionTrigger>{t("faq.cancelAnytime.question")}</AccordionTrigger>
              <AccordionContent>
                {t("faq.cancelAnytime.answer")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="transactionFee">
              <AccordionTrigger>{t("faq.transactionFee.question")}</AccordionTrigger>
              <AccordionContent>
                {t("faq.transactionFee.answer")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="customDomain">
              <AccordionTrigger>{t("faq.customDomain.question")}</AccordionTrigger>
              <AccordionContent>
                {t("faq.customDomain.answer")}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="freeTrial">
              <AccordionTrigger>
                {t("faq.freeTrial.question")}
              </AccordionTrigger>
              <AccordionContent>
                {t("faq.freeTrial.answer")}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>
    </div>
  );
}

type ContactCopy = {
  title: string;
  description: string;
  email: string;
  emailPlaceholder: string;
  message: string;
  messagePlaceholder: string;
  send: string;
};

type PricingCardProps = {
  title: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  cta: string;
  ctaVariant?: "default" | "outline" | "secondary" | "ghost" | "link";
  isPopular?: boolean;
  mostPopularLabel?: string;
  isContact?: boolean;
  contactCopy?: ContactCopy;
};

function PricingCard({
  title,
  price,
  period = "",
  description,
  features,
  cta,
  ctaVariant = "default",
  isPopular = false,
  mostPopularLabel,
  isContact = false,
  contactCopy,
}: PricingCardProps) {
  return (
    <div
      className={`relative flex flex-col p-8 rounded-2xl border bg-card ${
        isPopular ? "border-primary shadow-xl scale-105 z-10" : "shadow-sm"
      }`}
    >
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg">
          {mostPopularLabel ?? ""}
        </div>
      )}
      <div className="mb-8">
        <h3 className="text-2xl font-bold mb-2">{title}</h3>
        <div className="flex items-baseline gap-1 mb-4">
          <span className="text-4xl font-bold">{price}</span>
          <span className="text-muted-foreground">{period}</span>
        </div>
        <p className="text-muted-foreground">{description}</p>
      </div>

      <ul className="space-y-4 mb-8 flex-1">
        {features.map((feature, i) => (
          <li key={i} className="flex items-center gap-3 text-sm">
            <div className="size-5 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Check className="size-3 text-primary" />
            </div>
            {feature}
          </li>
        ))}
      </ul>

      {isContact ? (
        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant={ctaVariant}
              className="w-full h-12 rounded-full text-lg"
            >
              {cta}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{contactCopy?.title}</DialogTitle>
              <DialogDescription>{contactCopy?.description}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="contact-email">{contactCopy?.email}</Label>
                <Input
                  id="contact-email"
                  placeholder={contactCopy?.emailPlaceholder ?? ""}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact-message">{contactCopy?.message}</Label>
                <Input
                  id="contact-message"
                  placeholder={contactCopy?.messagePlaceholder ?? ""}
                />
              </div>
            </div>
            <Button className="w-full bg-accent hover:bg-accent/90 text-white">
              {contactCopy?.send}
            </Button>
          </DialogContent>
        </Dialog>
      ) : (
        <Link href="/sign-up">
          <Button
            variant={ctaVariant}
            className={`w-full h-12 rounded-full text-lg ${
              ctaVariant === "default"
                ? "bg-primary hover:bg-primary/90"
                : ""
            }`}
          >
            {cta}
          </Button>
        </Link>
      )}
    </div>
  );
}

