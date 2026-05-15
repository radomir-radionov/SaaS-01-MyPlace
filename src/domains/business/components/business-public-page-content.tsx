"use client";

import {Link} from "@/shared/i18n/navigation";
import {useState, useCallback, useMemo} from "react";
import {useTranslations} from "next-intl";
import {
  MapPin,
  Share2,
  Phone,
  Mail,
  Clock,
  Camera,
  Send,
  Link2,
  Plus,
  Minus,
} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/shared/components/ui/button";
import {Card} from "@/shared/components/ui/card";
import {Badge} from "@/shared/components/ui/badge";
import {
  useBusinessBySlug,
  useServicesByBusinessId,
  useGoodsByBusinessId,
} from "@/domains/business/queries";
import { BusinessBannerHeader } from "@/domains/business/components/business-banner-header";
import { BusinessRatingSummary } from "@/domains/business/components/business-reviews-section";
import type { Service, Good } from "@/domains/business/schemas";

/** Internal bucket for items without a category (display via `otherCategory` message). */
const UNCATEGORIZED = "__uncategorized__";

function groupByCategory<T extends {category?: string | null}>(
  items: T[],
): {category: string; items: T[]}[] {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const cat = item.category?.trim() || UNCATEGORIZED;
    if (!map.has(cat)) map.set(cat, []);
    map.get(cat)!.push(item);
  }
  const entries = [...map.entries()].sort(([a], [b]) =>
    a === UNCATEGORIZED ? 1 : b === UNCATEGORIZED ? -1 : a.localeCompare(b),
  );
  return entries.map(([category, grouped]) => ({category, items: grouped}));
}

export type BusinessPublicPageContentProps = Readonly<{
  slug: string;
  /** When true, renders inside the dashboard shell (no full-page chrome). */
  embedded?: boolean;
}>;

export function BusinessPublicPageContent({
  slug,
  embedded = false,
}: BusinessPublicPageContentProps) {
  const t = useTranslations("business");
  const formatCategory = useCallback(
    (c: string) => (c === UNCATEGORIZED ? t("otherCategory") : c),
    [t],
  );
  const {data: business, isLoading, error} = useBusinessBySlug(slug);
  const {data: services = []} = useServicesByBusinessId(business?.id);
  const {data: goodsList = []} = useGoodsByBusinessId(business?.id);

  const [searchTerm, setSearchTerm] = useState("");
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const [expandedServiceDescriptions, setExpandedServiceDescriptions] =
    useState<Record<number, boolean>>({});
  const [expandedGoodDescriptions, setExpandedGoodDescriptions] = useState<
    Record<number, boolean>
  >({});

  const filteredServices = useMemo(() => {
    if (!searchTerm.trim()) return services;
    const q = searchTerm.toLowerCase();
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.category ?? "").toLowerCase().includes(q),
    );
  }, [services, searchTerm]);

  const filteredGoods = useMemo(() => {
    if (!searchTerm.trim()) return goodsList;
    const q = searchTerm.toLowerCase();
    return goodsList.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        (g.category ?? "").toLowerCase().includes(q),
    );
  }, [goodsList, searchTerm]);

  const servicesByCategory = groupByCategory<Service>(filteredServices);
  const goodsByCategory = groupByCategory<Good>(filteredGoods);

  const [openServiceCategories, setOpenServiceCategories] = useState<
    Record<string, boolean>
  >({});
  const [openGoodCategories, setOpenGoodCategories] = useState<
    Record<string, boolean>
  >({});

  const isServiceCategoryOpen = useCallback(
    (category: string) => openServiceCategories[category] !== false,
    [openServiceCategories],
  );
  const isGoodCategoryOpen = useCallback(
    (category: string) => openGoodCategories[category] !== false,
    [openGoodCategories],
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
    if (typeof window === "undefined") return;
    const publicPath = `/business/${slug}`;
    const url = embedded
      ? `${window.location.origin}${publicPath}`
      : window.location.href;
    void navigator.clipboard.writeText(url).then(
      () => toast.success(t("toast.linkCopied")),
      () => toast.error(t("toast.copyFailed")),
    );
  }

  return (
    <div
      className={
        embedded
          ? "flex flex-col font-sans -mx-2 sm:mx-0"
          : "min-h-screen bg-slate-50 pb-20 flex flex-col font-sans"
      }
    >
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">{t("loading")}</p>
        </div>
      ) : error || !business ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">{t("notFound")}</p>
            <Link href="/">
              <Button>{t("backHome")}</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <BusinessBannerHeader
            businessName={business.name}
            bannerUrl={business.banner}
            backHref={embedded ? "/" : "/"}
            backLabel={t("poweredBy")}
            showBack={!embedded}
          />

          <div className="container mx-auto px-4 max-w-4xl -mt-16 relative z-10">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <Card className="p-6 md:w-80 w-full shrink-0 space-y-6 shadow-xl border-t-4 border-t-primary bg-white">
                <div className="flex flex-col items-center text-center">
                  <div className="size-24 rounded-full border-4 border-white shadow-md overflow-hidden mb-4 bg-slate-100">
                    {business.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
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
                  <BusinessRatingSummary
                    businessId={business.id}
                    slug={slug}
                  />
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
                    {t("shareProfile")}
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

                {(business.instagram ||
                  business.telegram ||
                  (business.socialLinks &&
                    business.socialLinks.length > 0)) && (
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {t("social")}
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
                          {t("instagram")}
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
                          {t("telegram")}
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
                    {t("about")}
                  </h2>
                  <div className="relative">
                    <p
                      className={`text-slate-600 leading-relaxed ${
                        isAboutExpanded
                          ? "max-h-none"
                          : "max-h-32 overflow-hidden"
                      }`}
                    >
                      {business.description}
                    </p>
                    {!isAboutExpanded && business.description.length > 140 && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-white via-white/80 to-transparent" />
                    )}
                  </div>
                  {business.description.length > 140 && (
                    <button
                      type="button"
                      onClick={() => setIsAboutExpanded((prev) => !prev)}
                      className="mt-2 text-xs font-medium text-primary hover:text-primary/80"
                    >
                      {isAboutExpanded ? t("showLess") : t("showMore")}
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    {t("search.label")}
                  </label>
                  <input
                    id="business-catalog-search"
                    name="q"
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("search.placeholder")}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40"
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold px-1 text-slate-900">
                      {t("services.title")}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1 px-1">
                      {t("services.subtitle")}
                    </p>
                  </div>
                  {filteredServices.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-muted-foreground">
                        {searchTerm.trim()
                          ? t("services.emptySearch")
                          : t("services.emptyDefault")}
                      </p>
                    </div>
                  ) : (
                    servicesByCategory.map(({category, items}) => {
                      const singleItemWithSameName =
                        items.length === 1 && items[0]?.name === category;
                      const isOpen = singleItemWithSameName
                        ? true
                        : isServiceCategoryOpen(category);
                      return (
                        <div key={category} className="space-y-3">
                          {!singleItemWithSameName && (
                            <button
                              type="button"
                              onClick={() => toggleServiceCategory(category)}
                              className="flex w-full items-center gap-2 px-1 py-1.5 text-left rounded-lg hover:bg-slate-100/80 transition-colors"
                              aria-expanded={isOpen}
                            >
                              {isOpen ? (
                                <Minus className="size-4 text-slate-500 shrink-0" />
                              ) : (
                                <Plus className="size-4 text-slate-500 shrink-0" />
                              )}
                              <span className="text-sm font-semibold uppercase tracking-wider text-slate-600">
                                {formatCategory(category)}
                              </span>
                              <span className="text-slate-400 font-normal normal-case text-xs">
                                ({items.length})
                              </span>
                            </button>
                          )}
                          <div
                            className={`space-y-3 overflow-hidden transition-all duration-200 ease-out ${
                              singleItemWithSameName
                                ? "max-h-none opacity-100 translate-y-0"
                                : ""
                            }`}
                            style={
                              singleItemWithSameName
                                ? undefined
                                : isOpen
                                  ? {
                                      maxHeight: 9999,
                                      opacity: 1,
                                      transform: "translateY(0)",
                                    }
                                  : {
                                      maxHeight: 0,
                                      opacity: 0,
                                      transform: "translateY(-4px)",
                                    }
                            }
                            aria-hidden={!isOpen && !singleItemWithSameName}
                          >
                            {items.map((service) => (
                              <div
                                key={service.id}
                                className="group bg-white hover:bg-slate-50/50 border border-slate-200 rounded-xl p-5 transition-all duration-200 ease-out flex gap-4"
                              >
                                <div className="size-24 shrink-0 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center text-[10px] font-medium text-slate-400">
                                  {service.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={service.image}
                                      alt={service.name}
                                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                                    />
                                  ) : (
                                    <span className="px-2 text-center">
                                      {t("noPhotoYet")}
                                    </span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 flex justify-between items-start gap-4">
                                  <div>
                                    <h4 className="font-bold text-lg text-slate-900 group-hover:text-primary transition-colors">
                                      {service.name}
                                    </h4>
                                    {(() => {
                                      const isExpanded =
                                        expandedServiceDescriptions[
                                          service.id
                                        ] === true;
                                      const shouldClamp =
                                        service.description.length > 180;
                                      return (
                                        <>
                                          <div className="relative">
                                            <p
                                              className={`text-sm text-slate-500 mb-2 ${
                                                !isExpanded && shouldClamp
                                                  ? "max-h-24 overflow-hidden"
                                                  : "max-h-none"
                                              }`}
                                            >
                                              {service.description}
                                            </p>
                                            {!isExpanded && shouldClamp && (
                                              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-white via-white/80 to-transparent" />
                                            )}
                                          </div>
                                          {shouldClamp && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setExpandedServiceDescriptions(
                                                  (prev) => ({
                                                    ...prev,
                                                    [service.id]: !isExpanded,
                                                  }),
                                                )
                                              }
                                              className="text-xs font-medium text-primary hover:text-primary/80"
                                            >
                                              {isExpanded
                                                ? t("showLess")
                                                : t("showMore")}
                                            </button>
                                          )}
                                        </>
                                      );
                                    })()}
                                    <div className="text-xs font-medium text-slate-400">
                                      {t("durationMins", {
                                        count: service.duration,
                                      })}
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
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold px-1 text-slate-900">
                      {t("goods.title")}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1 px-1">
                      {t("goods.subtitle")}
                    </p>
                  </div>
                  {filteredGoods.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-muted-foreground">
                        {searchTerm.trim()
                          ? t("goods.emptySearch")
                          : t("goods.emptyDefault")}
                      </p>
                    </div>
                  ) : (
                    goodsByCategory.map(({category, items}) => {
                      const singleItemWithSameName =
                        items.length === 1 && items[0]?.name === category;
                      const isOpen = singleItemWithSameName
                        ? true
                        : isGoodCategoryOpen(category);
                      return (
                        <div key={category} className="space-y-3">
                          {!singleItemWithSameName && (
                            <button
                              type="button"
                              onClick={() => toggleGoodCategory(category)}
                              className="flex w-full items-center gap-2 px-1 py-1.5 text-left rounded-lg hover:bg-slate-100/80 transition-colors"
                              aria-expanded={isOpen}
                            >
                              {isOpen ? (
                                <Minus className="size-4 text-slate-500 shrink-0" />
                              ) : (
                                <Plus className="size-4 text-slate-500 shrink-0" />
                              )}
                              <span className="text-sm font-semibold uppercase tracking-wider text-slate-600">
                                {formatCategory(category)}
                              </span>
                              <span className="text-slate-400 font-normal normal-case text-xs">
                                ({items.length})
                              </span>
                            </button>
                          )}
                          <div
                            className={`space-y-3 overflow-hidden transition-all duration-200 ease-out ${
                              singleItemWithSameName
                                ? "max-h-none opacity-100 translate-y-0"
                                : ""
                            }`}
                            style={
                              singleItemWithSameName
                                ? undefined
                                : isOpen
                                  ? {
                                      maxHeight: 9999,
                                      opacity: 1,
                                      transform: "translateY(0)",
                                    }
                                  : {
                                      maxHeight: 0,
                                      opacity: 0,
                                      transform: "translateY(-4px)",
                                    }
                            }
                            aria-hidden={!isOpen && !singleItemWithSameName}
                          >
                            {items.map((good) => (
                              <div
                                key={good.id}
                                className="group bg-white hover:bg-slate-50/50 border border-slate-200 rounded-xl p-5 transition-all duration-200 ease-out flex gap-4"
                              >
                                <div className="size-24 shrink-0 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center text-[10px] font-medium text-slate-400">
                                  {good.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={good.image}
                                      alt={good.name}
                                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                                    />
                                  ) : (
                                    <span className="px-2 text-center">
                                      {t("noPhotoYet")}
                                    </span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 flex justify-between items-start gap-4">
                                  <div>
                                    <h4 className="font-bold text-lg text-slate-900 group-hover:text-primary transition-colors">
                                      {good.name}
                                    </h4>
                                    {(() => {
                                      const isExpanded =
                                        expandedGoodDescriptions[good.id] ===
                                        true;
                                      const shouldClamp =
                                        good.description.length > 180;
                                      return (
                                        <>
                                          <div className="relative">
                                            <p
                                              className={`text-sm text-slate-500 mt-1 ${
                                                !isExpanded && shouldClamp
                                                  ? "max-h-24 overflow-hidden"
                                                  : "max-h-none"
                                              }`}
                                            >
                                              {good.description}
                                            </p>
                                            {!isExpanded && shouldClamp && (
                                              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-white via-white/80 to-transparent" />
                                            )}
                                          </div>
                                          {shouldClamp && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setExpandedGoodDescriptions(
                                                  (prev) => ({
                                                    ...prev,
                                                    [good.id]: !isExpanded,
                                                  }),
                                                )
                                              }
                                              className="text-xs font-medium text-primary hover:text-primary/80 mt-1"
                                            >
                                              {isExpanded
                                                ? t("showLess")
                                                : t("showMore")}
                                            </button>
                                          )}
                                        </>
                                      );
                                    })()}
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
