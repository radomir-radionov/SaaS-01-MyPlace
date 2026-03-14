import { Navbar } from "@/features/layout/ui/navbar";
import { Button } from "@/shared/ui/button";
import { Check } from "lucide-react";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

export default function Pricing() {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-background">
      <Navbar />

      <section className="py-20 px-4">
        <div className="container mx-auto text-center max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-muted-foreground mb-12">
            Start for free, upgrade when you need more. No hidden fees.
          </p>
        </div>

        <div className="container mx-auto px-4 grid md:grid-cols-2 gap-8 max-w-4xl">
          <PricingCard
            title="Free"
            price="$0"
            description="Your own seller page to list services and goods. Perfect to get started."
            features={[
              "One seller page with your main info",
              "List services and/or goods with prices",
              "Shareable link (e.g. link in bio)",
              "Seller card: name, photo, description, address",
              "Basic contact / inquiry flow",
              "Email notifications",
              "Standard support",
            ]}
            cta="Start for Free"
            ctaVariant="outline"
          />
          <PricingCard
            title="Pro"
            price="$10"
            period="/month"
            description="More power for serious sellers: bookings, payments, and trust."
            isPopular
            features={[
              "Everything in Free",
              "Bookings & custom offers from your page",
              "Secure payments (orders & deposits)",
              "Reviews and ratings on your page",
              "Custom branding (logo, colors)",
              "Messaging with buyers",
              "Priority support",
            ]}
            cta="Get Pro"
            ctaVariant="default"
          />
        </div>
      </section>

      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl font-bold mb-10 text-center">
            Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1">
              <AccordionTrigger>Can I cancel anytime?</AccordionTrigger>
              <AccordionContent>
                Yes! There are no long-term contracts. You can upgrade,
                downgrade, or cancel your plan at any time.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>Is there a transaction fee?</AccordionTrigger>
              <AccordionContent>
                MyPlace does not charge any transaction fees on your bookings or
                orders. Standard processing fees from payment providers (like
                Stripe) still apply.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>Can I use my own domain?</AccordionTrigger>
              <AccordionContent>
                Yes, on the Pro plan you can connect your own custom domain to
                your seller page.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger>
                Do you offer a free trial for Pro?
              </AccordionTrigger>
              <AccordionContent>
                Yes. You can try Pro free for 14 days—no credit card
                required—and cancel anytime.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>
    </div>
  );
}

type PricingCardProps = {
  title: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  cta: string;
  ctaVariant?: "default" | "outline" | "secondary" | "ghost" | "link";
  isPopular?: boolean;
  isContact?: boolean;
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
  isContact = false,
}: PricingCardProps) {
  return (
    <div
      className={`relative flex flex-col p-8 rounded-2xl border bg-card ${
        isPopular ? "border-primary shadow-xl scale-105 z-10" : "shadow-sm"
      }`}
    >
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg">
          Most Popular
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
              <DialogTitle>Contact Sales</DialogTitle>
              <DialogDescription>
                Fill out the form below and our team will get back to you
                shortly.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="contact-email">Email</Label>
                <Input id="contact-email" placeholder="you@company.com" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact-message">Message</Label>
                <Input
                  id="contact-message"
                  placeholder="Tell us about your needs..."
                />
              </div>
            </div>
            <Button className="w-full bg-accent hover:bg-accent/90 text-white">
              Send Message
            </Button>
          </DialogContent>
        </Dialog>
      ) : (
        <Link href="/register">
          <Button
            variant={ctaVariant}
            className={`w-full h-12 rounded-full text-lg ${
              ctaVariant === "default" ? "bg-primary hover:bg-primary/90" : ""
            }`}
          >
            {cta}
          </Button>
        </Link>
      )}
    </div>
  );
}
