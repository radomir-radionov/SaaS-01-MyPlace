import { getBusinessBannerImageProps } from "@/domains/business/lib/business-banner-image";

type PageWorkspaceLcpDocumentImageProps = Readonly<{
  src: string;
}>;

/** SSR-only LCP hint — discoverable in HTML without affecting workspace layout. */
export function PageWorkspaceLcpDocumentImage({
  src,
}: PageWorkspaceLcpDocumentImageProps) {
  const { props } = getBusinessBannerImageProps({
    src,
    priority: true,
  });
  const imgProps = { ...props };
  delete imgProps.loading;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...imgProps}
      alt=""
      fetchPriority="high"
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      className="sr-only"
      aria-hidden
    />
  );
}
