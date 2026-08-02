export function getGaMeasurementId(): string | null {
  if (process.env.NODE_ENV !== "production") return null;

  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return measurementId ? measurementId : null;
}

export function isGoogleAnalyticsEnabled(): boolean {
  return getGaMeasurementId() !== null;
}
