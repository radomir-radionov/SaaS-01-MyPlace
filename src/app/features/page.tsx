import { Navbar } from "@/features/layout/ui/navbar";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import Link from "next/link";
import {
  Check,
  Zap,
  Calendar,
  Shield,
  Smartphone,
  Globe,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { motion } from "framer-motion";

export default function Features() {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-background">
      <Navbar />

      <section className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto text-center max-w-4xl">
          <Badge className="mb-6 bg-accent/10 text-accent hover:bg-accent/20 border-accent/20 px-4 py-1.5 rounded-full text-sm font-semibold">
            Social Commerce, Without the Hustle
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight text-foreground">
            Give each seller their own <span className="text-primary">page</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            MyPlace lets you create a social‑style shop page for your services and products in
            minutes—no website, no coding, just a link you can share anywhere.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/register">
              <Button
                size="lg"
                className="h-12 px-8 rounded-full bg-accent hover:bg-accent/90 text-white shadow-lg shadow-accent/20"
              >
                Start for Free
              </Button>
            </Link>
            <Link href="/pricing">
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-8 rounded-full border-primary/20 hover:bg-primary/5 hover:text-primary"
              >
                View Pricing
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-24 container mx-auto px-4">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <FeatureDetail
            icon={<Globe className="size-6 text-primary" />}
            title="Your Social Shop Page"
            description="Give every creator and seller a beautiful profile page that showcases services, products, or both in one place."
          />
          <FeatureDetail
            icon={<Calendar className="size-6 text-primary" />}
            title="Services, Bookings & Offers"
            description="Let buyers book services, request custom offers, or schedule sessions directly from your page."
          />
          <FeatureDetail
            icon={<Smartphone className="size-6 text-primary" />}
            title="Made for Social Media"
            description="Designed for Instagram, TikTok, and more—share a single link in bio and send followers straight to what you sell."
          />
          <FeatureDetail
            icon={<Zap className="size-6 text-primary" />}
            title="DM‑Friendly Flow"
            description="Buyers can reach out, ask questions, and confirm details through a messaging‑first experience that feels like social."
          />
          <FeatureDetail
            icon={<BarChart3 className="size-6 text-primary" />}
            title="Built‑in Trust & Reviews"
            description="Showcase ratings, reviews, and social proof on every page so new buyers feel confident to purchase."
          />
          <FeatureDetail
            icon={<Shield className="size-6 text-primary" />}
            title="Secure Payments & Orders"
            description="Handle orders and payments safely while keeping a clear history of who bought what and when."
          />
        </div>
      </section>

      <section className="py-24 bg-primary text-primary-foreground overflow-hidden relative">
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold">One page for everything you offer</h2>
              <p className="text-primary-foreground/80 text-lg leading-relaxed max-w-xl">
                Give every seller a clean, simple page where buyers can see their services, products,
                and reviews in one place—without needing a full website.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  Create your page in minutes, no tech skills
                </li>
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  Works for services, products, or both
                </li>
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  Helps buyers trust you and take action
                </li>
              </ul>
            </div>
            <div className="flex-1">
              <div className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4">
                <p className="text-base font-semibold text-white/90">Seller cards with main info</p>
                <p className="text-white/80 text-sm">
                  Each seller gets a compact card with their main details – name, what they do,
                  where they are, and how other buyers rate them – so visitors can understand them
                  in a second.
                </p>
                <ul className="text-white/75 text-xs space-y-1 list-disc list-inside">
                  <li>Short profile with name and photo</li>
                  <li>Category or short description of services and goods</li>
                  <li>Address or city for local buyers</li>
                  <li>Rating, reviews, and a link to see all offers</li>
                </ul>
                <div className="rounded-2xl bg-white text-slate-900 px-4 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-full bg-slate-200" />
                    <div>
                      <p className="text-sm font-semibold leading-tight">Alex Studio</p>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        Design • Prints • Custom work
                      </p>
                      <p className="text-[11px] text-slate-500 leading-tight">
                        Berlin, Germany · Online & local
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[11px] text-emerald-600 font-semibold">TOP RATED</span>
                    <span className="text-[11px] text-slate-500">⭐ 4.9 · 120 reviews</span>
                    <Link
                      href="/business/luxe-salon"
                      className="text-[11px] text-blue-600 font-semibold hover:text-blue-700"
                    >
                      Open demo page
                    </Link>
                  </div>
                </div>
               
              </div>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-1/2 h-full bg-white/5 skew-x-12 transform origin-top-right" />
      </section>

      <section className="py-24 text-center">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl font-bold mb-6">Ready to get started?</h2>
          <p className="text-muted-foreground mb-8 text-lg">
            Make it easy for buyers to find your services and goods in one clean page.
          </p>
          <Link href="/sign-up">
            <Button
              size="lg"
              className="h-14 px-10 rounded-full text-lg bg-accent hover:bg-accent/90 text-white shadow-xl shadow-accent/20"
            >
              Create Your Free Account <ArrowRight className="ml-2 size-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

function FeatureDetail({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="p-8 rounded-2xl border bg-card hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group">
      <div className="mb-6 w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
