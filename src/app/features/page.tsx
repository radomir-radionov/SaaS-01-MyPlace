import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
            Powerful Features
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight text-foreground">
            Everything you need to <span className="text-primary">grow your business</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            BookEasy gives you the tools to manage appointments, clients, and payments without the
            tech headaches.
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
            title="Your Own Website"
            description="Get a professional booking page that works on mobile and desktop. Customize it with your logo and colors."
          />
          <FeatureDetail
            icon={<Calendar className="size-6 text-primary" />}
            title="Smart Scheduling"
            description="Set your working hours and let clients book online 24/7. No more back-and-forth texts."
          />
          <FeatureDetail
            icon={<Smartphone className="size-6 text-primary" />}
            title="Mobile Friendly"
            description="Manage your business from your phone. Your clients can book easily from theirs too."
          />
          <FeatureDetail
            icon={<Zap className="size-6 text-primary" />}
            title="Instant Notifications"
            description="Get email and SMS alerts for new bookings, cancellations, and reminders."
          />
          <FeatureDetail
            icon={<BarChart3 className="size-6 text-primary" />}
            title="Business Insights"
            description="Track your revenue, popular services, and busiest times with simple dashboards."
          />
          <FeatureDetail
            icon={<Shield className="size-6 text-primary" />}
            title="Secure Data"
            description="Your client data is encrypted and safe. We take security seriously so you don't have to."
          />
        </div>
      </section>

      <section className="py-24 bg-primary text-primary-foreground overflow-hidden relative">
        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1 space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold">Works where you work</h2>
              <p className="text-primary-foreground/80 text-lg leading-relaxed max-w-xl">
                Embed your booking page directly into your existing website, or link to it from
                Instagram, Facebook, and TikTok.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  Instagram Bio Link Ready
                </li>
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  Embed on WordPress, Squarespace, Wix
                </li>
                <li className="flex items-center gap-3">
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center">
                    <Check className="size-4" />
                  </div>
                  Custom Domain Support
                </li>
              </ul>
            </div>
            <div className="flex-1">
              <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/20 shadow-2xl">
                <div className="font-mono text-sm text-white/90 space-y-2">
                  <p className="opacity-50">// Embed simply with one line of code</p>
                  <p>
                    <span className="text-blue-300">&lt;script</span> src=
                    <span className="text-green-300">&quot;https://bookeasy.com/widget.js&quot;</span>
                    <span className="text-blue-300">&gt;&lt;/script&gt;</span>
                  </p>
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
            Join thousands of service professionals who trust BookEasy.
          </p>
          <Link href="/register">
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
