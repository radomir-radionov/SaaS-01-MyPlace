"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { MapPin, Clock, Share2, ArrowLeft } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { BookingModal } from "@/features/booking/ui/booking-modal";
import { useBusinessBySlug, useServicesByBusinessId } from "@/lib/api";
import type { Service } from "@shared/schema";

export default function BusinessPublicPage() {
  const params = useParams();
  const slug = typeof params.slug === "string" ? params.slug : "";
  const { data: business, isLoading, error } = useBusinessBySlug(slug);
  const { data: services = [] } = useServicesByBusinessId(business?.id);
  const [selectedService, setSelectedService] = useState<Service | null>(null);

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
                Powered by BookEasy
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
                  >
                    <Share2 className="size-4" />
                    Share Profile
                  </Button>
                </div>
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-start gap-3 text-sm">
                    <MapPin className="size-4 text-slate-400 mt-0.5 shrink-0" />
                    <span className="text-slate-600">{business.address}</span>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <Clock className="size-4 text-slate-400 mt-0.5 shrink-0" />
                    <span className="text-slate-600">
                      Mon-Fri: 9am - 7pm
                      <br />
                      Sat: 10am - 4pm
                      <br />
                      Sun: Closed
                    </span>
                  </div>
                </div>
              </Card>

              <div className="flex-1 space-y-6 w-full">
                <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
                  <h2 className="text-xl font-bold mb-4 text-slate-900">
                    About Us
                  </h2>
                  <p className="text-slate-600 leading-relaxed">
                    {business.description}
                  </p>
                </div>

                <div className="space-y-4">
                  <h2 className="text-xl font-bold px-1 text-slate-900">
                    Select a Service
                  </h2>
                  {services.length === 0 ? (
                    <p className="text-muted-foreground py-4">
                      No services listed yet.
                    </p>
                  ) : (
                    services.map((service) => (
                      <div
                        key={service.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedService(service)}
                        onKeyDown={(e) =>
                          (e.key === "Enter" || e.key === " ") &&
                          setSelectedService(service)
                        }
                        className="group bg-white hover:bg-slate-50/50 border border-slate-200 rounded-xl p-5 transition-all cursor-pointer hover:shadow-md hover:border-primary/30 flex justify-between items-center gap-4"
                      >
                        <div>
                          <h3 className="font-bold text-lg text-slate-900 group-hover:text-primary transition-colors">
                            {service.name}
                          </h3>
                          <p className="text-sm text-slate-500 mb-2">
                            {service.description}
                          </p>
                          <div className="text-xs font-medium text-slate-400 flex items-center gap-1">
                            <Clock className="size-3" /> {service.duration} mins
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-lg font-bold mb-2 text-slate-900">
                            ${service.price}
                          </div>
                          <Button
                            size="sm"
                            className="rounded-full bg-primary hover:bg-primary/90"
                          >
                            Book
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {selectedService && (
            <BookingModal
              isOpen={!!selectedService}
              onClose={() => setSelectedService(null)}
              service={selectedService}
              business={business}
            />
          )}
        </>
      )}
    </div>
  );
}
