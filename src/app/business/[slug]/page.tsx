"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useCallback } from "react";
import { MapPin, Share2, ArrowLeft, Phone, Mail, Clock, Camera, Send, Link2, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { useBusinessBySlug, useServicesByBusinessId, useGoodsByBusinessId } from "@/lib/api";
import type { Service, Good } from "@shared/schema";

const OTHER_CATEGORY = "Other";

function groupByCategory<T extends { category?: string | null }>(
  items: T[]
): { category: string; items: T[] }[] {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const cat = item.category?.trim() || OTHER_CATEGORY;
    if (!map.has(cat)) map.set(cat, []);
    map.get(cat)!.push(item);
  }
  const entries = [...map.entries()].sort(([a], [b]) =>
    a === OTHER_CATEGORY ? 1 : b === OTHER_CATEGORY ? -1 : a.localeCompare(b)
  );
  return entries.map(([category, items]) => ({ category, items }));
}

export default function BusinessPublicPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const { data: business, isLoading, error } = useBusinessBySlug(slug);
  const { data: services = [] } = useServicesByBusinessId(business?.id);
  const { data: goodsList = [] } = useGoodsByBusinessId(business?.id);

  const servicesByCategory = groupByCategory<Service>(services);
  const goodsByCategory = groupByCategory<Good>(goodsList);

  const [openServiceCategories, setOpenServiceCategories] = useState<Record<string, boolean>>({});
  const [openGoodCategories, setOpenGoodCategories] = useState<Record<string, boolean>>({});

  const isServiceCategoryOpen = useCallback(
    (category: string) => openServiceCategories[category] !== false,
    [openServiceCategories]
  );
  const isGoodCategoryOpen = useCallback(
    (category: string) => openGoodCategories[category] !== false,
    [openGoodCategories]
  );

  const toggleServiceCategory = useCallback((category: string) => {
    setOpenServiceCategories((prev) => ({
      ...prev,
      [category]: !(prev[category] !== false),
    }));
  }, []);
  const toggleGoodCategory = useCallback((category: string) => {
    setOpenGoodCategories((prev) => ({
      ...prev,
      [category]: !(prev[category] !== false),
    }));
  }, []);

  function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    void navigator.clipboard.writeText(url).then(
      () => toast.success("Link copied to clipboard"),
      () => toast.error("Could not copy link")
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 flex flex-col">
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      ) : error || !business ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">Business not found</p>
            <Link href="/">
              <Button>Back to Home</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="h-48 md:h-64 w-full bg-slate-900 relative overflow-hidden">
            {business.banner ? (
              <img
                src={business.banner}
                alt="Cover"
                className="w-full h-full object-cover opacity-80"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary/30 to-accent/30" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent" />
            <Link href="/">
              <Button
                variant="secondary"
                size="sm"
                className="absolute top-4 left-4 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm"
              >
                <ArrowLeft className="mr-2 size-4" />
                Powered by MyPlace
              </Button>
            </Link>
          </div>

          <div className="container mx-auto px-4 max-w-4xl -mt-16 relative z-10">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <Card className="p-6 md:w-80 w-full shrink-0 space-y-6 shadow-xl border-t-4 border-t-primary bg-white">
                <div className="flex flex-col items-center text-center">
                  <div className="size-24 rounded-full border-4 border-white shadow-md overflow-hidden mb-4 bg-slate-100">
                    {business.logo ? (
                      <img
                        src={business.logo}
                        alt={business.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-muted-foreground">
                        {business.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight mb-1 text-slate-900">
                    {business.name}
                  </h1>
                  <Badge
                    variant="secondary"
                    className="mb-4 bg-slate-100 text-slate-700"
                  >
                    {business.category}
                  </Badge>
                  <Button
                    variant="outline"
                    className="w-full rounded-full gap-2 border-slate-200 hover:bg-slate-50"
                    onClick={handleShare}
                  >
                    <Share2 className="size-4" />
                    Share profile
                  </Button>
                </div>
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-start gap-3 text-sm">
                    <MapPin className="size-4 text-slate-400 mt-0.5 shrink-0" />
                    <span className="text-slate-600">{business.address}</span>
                  </div>
                  {business.phone && (
                    <div className="flex items-start gap-3 text-sm">
                      <Phone className="size-4 text-slate-400 mt-0.5 shrink-0" />
                      <a
                        href={`tel:${business.phone}`}
                        className="text-slate-600 hover:text-primary transition-colors"
                      >
                        {business.phone}
                      </a>
                    </div>
                  )}
                  {business.email && (
                    <div className="flex items-start gap-3 text-sm">
                      <Mail className="size-4 text-slate-400 mt-0.5 shrink-0" />
                      <a
                        href={`mailto:${business.email}`}
                        className="text-slate-600 hover:text-primary transition-colors break-all"
                      >
                        {business.email}
                      </a>
                    </div>
                  )}
                  {business.businessHours && (
                    <div className="flex items-start gap-3 text-sm">
                      <Clock className="size-4 text-slate-400 mt-0.5 shrink-0" />
                      <span className="text-slate-600 whitespace-pre-line">
                        {business.businessHours}
                      </span>
                    </div>
                  )}
                </div>

                {(business.instagram || business.telegram || (business.socialLinks && business.socialLinks.length > 0)) && (
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Social
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {business.instagram && (
                        <a
                          href={
                            business.instagram.startsWith("http")
                              ? business.instagram
                              : `https://instagram.com/${business.instagram.replace(/^@/, "")}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        >
                          <Camera className="size-4 text-slate-500" />
                          Instagram
                        </a>
                      )}
                      {business.telegram && (
                        <a
                          href={
                            business.telegram.startsWith("http")
                              ? business.telegram
                              : `https://t.me/${business.telegram.replace(/^@/, "")}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        >
                          <Send className="size-4 text-slate-500" />
                          Telegram
                        </a>
                      )}
                      {business.socialLinks?.map((link, i) => (
                        <a
                          key={i}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        >
                          <Link2 className="size-4 text-slate-500" />
                          {link.name}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              <div className="flex-1 space-y-6 w-full">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h2 className="text-xl font-bold mb-4 text-slate-900">
                    About
                  </h2>
                  <p className="text-slate-600 leading-relaxed">
                    {business.description}
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold px-1 text-slate-900">
                      Services
                    </h2>
                    <p className="text-sm text-slate-500 mt-1 px-1">
                      Services you offer with duration and price.
                    </p>
                  </div>
                  {services.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-muted-foreground">
                        No services yet. Add services from your dashboard to show them here.
                      </p>
                    </div>
                  ) : (
                    servicesByCategory.map(({ category, items }) => {
                      const isOpen = isServiceCategoryOpen(category);
                      return (
                        <div key={category} className="space-y-3">
                          <button
                            type="button"
                            onClick={() => toggleServiceCategory(category)}
                            className="flex w-full items-center gap-2 px-1 py-1.5 text-left rounded-lg hover:bg-slate-100/80 transition-colors"
                            aria-expanded={isOpen}
                          >
                            {isOpen ? (
                              <ChevronDown className="size-4 text-slate-500 shrink-0" />
                            ) : (
                              <ChevronRight className="size-4 text-slate-500 shrink-0" />
                            )}
                            <span className="text-sm font-semibold uppercase tracking-wider text-slate-600">
                              {category}
                            </span>
                            <span className="text-slate-400 font-normal normal-case text-xs">
                              ({items.length})
                            </span>
                          </button>
                          {isOpen && (
                            <div className="space-y-3">
                              {items.map((service) => (
                                <div
                                  key={service.id}
                                  className="group bg-white hover:bg-slate-50/50 border border-slate-200 rounded-xl p-5 transition-all flex gap-4"
                                >
                                  {service.image ? (
                                    <div className="size-24 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                                      <img
                                        src={service.image}
                                        alt={service.name}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  ) : null}
                                  <div className="flex-1 min-w-0 flex justify-between items-center gap-4">
                                    <div>
                                      <h4 className="font-bold text-lg text-slate-900 group-hover:text-primary transition-colors">
                                        {service.name}
                                      </h4>
                                      <p className="text-sm text-slate-500 mb-2">
                                        {service.description}
                                      </p>
                                      <div className="text-xs font-medium text-slate-400">
                                        {service.duration} mins
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <div className="text-lg font-bold text-slate-900">
                                        ${service.price}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold px-1 text-slate-900">
                      Goods
                    </h2>
                    <p className="text-sm text-slate-500 mt-1 px-1">
                      Products or items you sell.
                    </p>
                  </div>
                  {goodsList.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-muted-foreground">
                        No goods yet. Add goods from your dashboard to show them here.
                      </p>
                    </div>
                  ) : (
                    goodsByCategory.map(({ category, items }) => {
                      const isOpen = isGoodCategoryOpen(category);
                      return (
                        <div key={category} className="space-y-3">
                          <button
                            type="button"
                            onClick={() => toggleGoodCategory(category)}
                            className="flex w-full items-center gap-2 px-1 py-1.5 text-left rounded-lg hover:bg-slate-100/80 transition-colors"
                            aria-expanded={isOpen}
                          >
                            {isOpen ? (
                              <ChevronDown className="size-4 text-slate-500 shrink-0" />
                            ) : (
                              <ChevronRight className="size-4 text-slate-500 shrink-0" />
                            )}
                            <span className="text-sm font-semibold uppercase tracking-wider text-slate-600">
                              {category}
                            </span>
                            <span className="text-slate-400 font-normal normal-case text-xs">
                              ({items.length})
                            </span>
                          </button>
                          {isOpen && (
                            <div className="space-y-3">
                              {items.map((good) => (
                                <div
                                  key={good.id}
                                  className="group bg-white hover:bg-slate-50/50 border border-slate-200 rounded-xl p-5 transition-all flex gap-4"
                                >
                                  {good.image ? (
                                    <div className="size-24 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                                      <img
                                        src={good.image}
                                        alt={good.name}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  ) : null}
                                  <div className="flex-1 min-w-0 flex justify-between items-center gap-4">
                                    <div>
                                      <h4 className="font-bold text-lg text-slate-900 group-hover:text-primary transition-colors">
                                        {good.name}
                                      </h4>
                                      <p className="text-sm text-slate-500 mt-1">
                                        {good.description}
                                      </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <div className="text-lg font-bold text-slate-900">
                                        ${good.price}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
