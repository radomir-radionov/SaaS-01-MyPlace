import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Business, Service, Booking, InsertBooking } from "@shared/schema";

const API_BASE = "/api";

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(errorData.error || "Request failed");
  }

  return res.json();
}

export function useBusinessBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["business", slug],
    queryFn: () => fetchAPI<Business>(`/businesses/slug/${slug}`),
    enabled: !!slug,
  });
}

export function useBusinessById(id: number | undefined) {
  return useQuery({
    queryKey: ["business", id],
    queryFn: () => fetchAPI<Business>(`/businesses/${id}`),
    enabled: !!id,
  });
}

export function useServicesByBusinessId(businessId: number | undefined) {
  return useQuery({
    queryKey: ["services", businessId],
    queryFn: () => fetchAPI<Service[]>(`/services?businessId=${businessId}`),
    enabled: !!businessId,
  });
}

export function useBookingsByBusinessId(businessId: number | undefined) {
  return useQuery({
    queryKey: ["bookings", businessId],
    queryFn: () => fetchAPI<Booking[]>(`/bookings?businessId=${businessId}`),
    enabled: !!businessId,
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (booking: InsertBooking) =>
      fetchAPI<Booking>("/bookings", {
        method: "POST",
        body: JSON.stringify(booking),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });
}
