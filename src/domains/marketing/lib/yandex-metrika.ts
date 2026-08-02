"use client";

import {hasAnalyticsConsent} from "@/domains/marketing/lib/cookie-consent";

type YandexMetrikaFn = (
  counterId: number,
  method: string,
  ...args: unknown[]
) => void;

declare global {
  interface Window {
    ym?: YandexMetrikaFn;
  }
}

export function getYandexMetrikaCounterId(): number | null {
  if (process.env.NODE_ENV !== "production") return null;

  const raw = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID?.trim();
  if (!raw) return null;

  const counterId = Number(raw);
  return Number.isFinite(counterId) && counterId > 0 ? counterId : null;
}

export function isYandexMetrikaEnabled(): boolean {
  return getYandexMetrikaCounterId() !== null;
}

function callYandexMetrika(
  counterId: number,
  method: string,
  ...args: unknown[]
): void {
  if (typeof window === "undefined" || typeof window.ym !== "function") return;
  window.ym(counterId, method, ...args);
}

export function trackYandexMetrikaHit(url: string, title?: string): void {
  const counterId = getYandexMetrikaCounterId();
  if (!counterId || !hasAnalyticsConsent()) return;

  if (title) {
    callYandexMetrika(counterId, "hit", url, {title});
    return;
  }

  callYandexMetrika(counterId, "hit", url);
}

type YandexMetrikaGoalParams = Record<string, string | number | boolean>;

export function trackYandexMetrikaGoal(
  target: string,
  params?: YandexMetrikaGoalParams,
): void {
  const counterId = getYandexMetrikaCounterId();
  if (!counterId || !hasAnalyticsConsent()) return;

  if (params) {
    callYandexMetrika(counterId, "reachGoal", target, params);
    return;
  }

  callYandexMetrika(counterId, "reachGoal", target);
}
