"use client";

import { Navbar } from "@/features/layout/ui/navbar";
import { Button } from "@/shared/ui/button";
import Link from "next/link";
import { ArrowRight, Check, Zap, Calendar, User, Shield } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col font-sans">
      <Navbar />

      <section className="py-20 lg:py-32 px-4 overflow-hidden bg-gradient-to-b from-slate-50 to-white">
        <div className="container mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            <div className="flex-1 space-y-8 text-center lg:text-left">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-semibold text-primary bg-primary/5 mb-6">
                  <Zap className="mr-2 size-4" />
                  One simple place for every seller
                </div>
                <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight text-slate-900 mb-6">
                  Your own{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                    page
                  </span>{" "}
                  for services and goods.
                </h1>
                <p className="text-xl text-slate-500 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                  Creators, freelancers, local businesses—show who you are and what you offer
                  in one clean page. Share a link anywhere. No website or coding needed.
                </p>
              </motion.div>

              <motion.div
                className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <Link href="/sign-up">
                  <Button
                    size="lg"
                    className="h-12 px-8 text-lg rounded-full shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all bg-primary hover:bg-primary/90"
                  >
                    Start for Free
                    <ArrowRight className="ml-2 size-5" />
                  </Button>
                </Link>
                <Link href="/business/luxe-salon">
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-12 px-8 text-lg rounded-full border-2 border-border hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors"
                  >
                    See demo page
                  </Button>
                </Link>
              </motion.div>

              <div className="pt-8 flex items-center justify-center lg:justify-start gap-8 text-slate-400">
                <div className="flex items-center gap-2">
                  <Check className="size-4 text-primary" /> No credit card
                  required
                </div>
                <div className="flex items-center gap-2">
                  <Check className="size-4 text-primary" /> Cancel anytime
                </div>
              </div>
            </div>

            <motion.div
              className="flex-1 relative"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              <div className="relative z-10 rounded-2xl overflow-hidden shadow-2xl shadow-indigo-500/20 border bg-white/50 backdrop-blur-sm p-4">
                <div className="w-full aspect-video rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-muted-foreground text-sm">
                  Your seller page · services & goods
                </div>
              </div>
              <div className="absolute -top-10 -right-10 w-64 h-64 bg-primary/10 rounded-full blur-3xl -z-10" />
              <div className="absolute -bottom-10 -left-10 w-72 h-72 bg-accent/20 rounded-full blur-3xl -z-10" />
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4 text-slate-900">
              One page with everything buyers need
            </h2>
            <p className="text-lg text-slate-500">
              Create your seller page in minutes. List services and goods, add your info and address, share one link.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<User className="size-8 text-primary" />}
              title="Your seller page"
              description="A clean page with your name, photo, short description, and address. Buyers see who you are at a glance."
            />
            <FeatureCard
              icon={<Calendar className="size-8 text-primary" />}
              title="Services & goods"
              description="List what you offer with prices. Buyers can book services or order goods—all from one place."
            />
            <FeatureCard
              icon={<Shield className="size-8 text-primary" />}
              title="Share & manage"
              description="One link to share in bio, DMs, or anywhere. Manage your page and orders from a simple dashboard."
            />
          </div>
        </div>
      </section>

      <section className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-3xl md:text-5xl font-bold mb-8 tracking-tight">
            Ready for your own page?
          </h2>
          <p className="text-xl text-slate-300 mb-10 max-w-2xl mx-auto">
            Make it easy for buyers to find your services and goods in one clean page.
          </p>
          <Link href="/sign-up">
            <Button
              size="lg"
              className="h-14 px-10 text-lg rounded-full bg-white text-slate-900 hover:bg-slate-100"
            >
              Create your page free
            </Button>
          </Link>
        </div>
        <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none">
          <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-primary rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-accent rounded-full blur-[100px]" />
        </div>
      </section>

      <footer className="py-12 bg-slate-50 border-t border-slate-100">
        <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6 text-slate-500 text-sm">
          <p>© 2025 MyPlace Inc. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-slate-900">
              Privacy
            </a>
            <a href="#" className="hover:text-slate-900">
              Terms
            </a>
            <a href="#" className="hover:text-slate-900">
              Support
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
