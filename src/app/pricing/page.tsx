import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
            Start for free, upgrade as you grow. No hidden fees, ever.
          </p>
        </div>

        <div className="container mx-auto px-4 grid md:grid-cols-3 gap-8 max-w-6xl">
          <PricingCard
            title="Starter"
            price="$0"
            description="Perfect for individuals just getting started."
            features={[
              "1 User",
              "Up to 50 Bookings/mo",
              "Basic Booking Page",
              "Email Notifications",
              "Standard Support",
            ]}
            cta="Start for Free"
            ctaVariant="outline"
          />
          <PricingCard
            title="Professional"
            price="$29"
            period="/month"
            description="For growing businesses that need more power."
            isPopular
            features={[
              "Unlimited Bookings",
              "Custom Branding",
              "SMS Reminders",
              "Client Management",
              "Payment Integration",
              "Priority Support",
            ]}
            cta="Get Started"
            ctaVariant="default"
          />
          <PricingCard
            title="Business"
            price="$79"
            period="/month"
            description="For teams and multi-location businesses."
            features={[
              "Everything in Pro",
              "Up to 10 Staff Members",
              "Multiple Locations",
              "Advanced Analytics",
              "API Access",
              "Dedicated Account Manager",
            ]}
            cta="Contact Sales"
            ctaVariant="outline"
            isContact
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
                Yes! There are no long-term contracts. You can upgrade, downgrade, or cancel your
                plan at any time.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>Is there a transaction fee?</AccordionTrigger>
              <AccordionContent>
                BookEasy does not charge any transaction fees on your bookings. Standard processing
                fees from payment providers (like Stripe) still apply.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>Can I use my own domain?</AccordionTrigger>
              <AccordionContent>
                Yes, on the Professional and Business plans, you can connect your own custom domain
                name to your booking page.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger>Do you offer a free trial?</AccordionTrigger>
              <AccordionContent>
                We offer a 14-day free trial for our Professional and Business plans so you can test
                out all the features risk-free.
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
            <Button variant={ctaVariant} className="w-full h-12 rounded-full text-lg">
              {cta}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Contact Sales</DialogTitle>
              <DialogDescription>
                Fill out the form below and our team will get back to you shortly.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="contact-email">Email</Label>
                <Input id="contact-email" placeholder="you@company.com" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="contact-message">Message</Label>
                <Input id="contact-message" placeholder="Tell us about your needs..." />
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
