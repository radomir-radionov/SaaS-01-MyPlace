import { getRequestRowThumbnailImageProps } from "@/domains/business/lib/request-row-thumbnail-image";

type RequestsLcpDocumentImageProps = Readonly<{
  src: string;
}>;

/** SSR-only LCP hint — discoverable in HTML without affecting workspace layout. */
export function RequestsLcpDocumentImage({ src }: RequestsLcpDocumentImageProps) {
  const { props } = getRequestRowThumbnailImageProps({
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
