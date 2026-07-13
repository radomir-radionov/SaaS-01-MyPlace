"use client";

import Script from "next/script";
import {useEffect} from "react";

import {useCookieConsent} from "@/domains/marketing/lib/cookie-consent";
import {
  getYandexMetrikaCounterId,
  trackYandexMetrikaHit,
} from "@/domains/marketing/lib/yandex-metrika";
import {usePathname} from "@/shared/i18n/navigation";

export function ConsentGatedYandexMetrika() {
  const {consent} = useCookieConsent();
  const pathname = usePathname();
  const counterId = getYandexMetrikaCounterId();
  const hasConsent = consent?.categories.analytics === true;

  useEffect(() => {
    if (!counterId || !hasConsent) return;

    const url = `${window.location.origin}${pathname}${window.location.search}`;
    trackYandexMetrikaHit(url, document.title);
  }, [counterId, hasConsent, pathname]);

  if (!counterId || !hasConsent) {
    return null;
  }

  return (
    <>
      <Script id="yandex-metrika" strategy="afterInteractive">
        {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
m[i].l=1*new Date();
for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

ym(${counterId}, "init", {
  defer: true,
  clickmap: true,
  trackLinks: true,
  accurateTrackBounce: true,
  webvisor: true
});`}
      </Script>
      <noscript>
        <div>
          {/* Yandex Metrica noscript fallback requires a plain img pixel. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://mc.yandex.ru/watch/${counterId}`}
            style={{position: "absolute", left: "-9999px"}}
            alt=""
          />
        </div>
      </noscript>
    </>
  );
}
