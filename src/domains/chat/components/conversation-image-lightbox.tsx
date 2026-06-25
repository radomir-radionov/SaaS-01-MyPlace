"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { DialogImageCloseFrame } from "@/shared/components/ui/dialog-image-close-frame";
import {
  popupDialogCloseButtonProminentClass,
  popupDialogContentClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

export type ConversationImageLightboxProps = Readonly<{
  imageUrl: string | null;
  onClose: () => void;
}>;

type ImageDimensions = Readonly<{
  width: number;
  height: number;
}>;

const MIN_IMAGE_PX = 300;
const MAX_IMAGE_PX = 640;

function computeDesktopLightboxDimensions(
  naturalWidth: number,
  naturalHeight: number,
): ImageDimensions {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return { width: MIN_IMAGE_PX, height: MIN_IMAGE_PX };
  }

  const maxWidth = Math.min(window.innerWidth - 128, MAX_IMAGE_PX);
  const maxHeight = Math.min(window.innerHeight * 0.65, MAX_IMAGE_PX);

  let width = naturalWidth;
  let height = naturalHeight;

  const scaleUp = Math.max(MIN_IMAGE_PX / width, MIN_IMAGE_PX / height, 1);
  width *= scaleUp;
  height *= scaleUp;

  const scaleDown = Math.min(maxWidth / width, maxHeight / height, 1);
  width *= scaleDown;
  height *= scaleDown;

  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

type LightboxImageProps = Readonly<{
  imageUrl: string;
  closeLabel: string;
}>;

function LightboxImage({ imageUrl, closeLabel }: LightboxImageProps) {
  const [displaySize, setDisplaySize] = useState<ImageDimensions | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const handleImageLoad = useCallback(
    (event: React.SyntheticEvent<HTMLImageElement>) => {
      const img = event.currentTarget;
      setIsLoaded(true);
      if (window.matchMedia("(max-width: 639px)").matches) return;
      setDisplaySize(
        computeDesktopLightboxDimensions(img.naturalWidth, img.naturalHeight),
      );
    },
    [],
  );

  return (
    <DialogImageCloseFrame
      closeLabel={closeLabel}
      className="relative mx-auto w-full max-w-[17rem] overflow-hidden rounded-lg sm:w-fit sm:max-w-full"
      insetClassName="pointer-events-auto absolute right-2 top-1.5 z-30 sm:right-3 sm:top-2"
      closeButtonClassName={popupDialogCloseButtonProminentClass}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt=""
        onLoad={handleImageLoad}
        width={displaySize?.width}
        height={displaySize?.height}
        className={cn(
          "mx-auto block h-auto max-h-[65dvh] w-full max-w-[17rem] min-h-[240px] min-w-[240px] object-contain",
          "sm:min-h-0 sm:min-w-0 sm:max-h-none sm:max-w-none sm:w-auto",
          !isLoaded && "invisible",
        )}
        style={
          displaySize
            ? {
                width: displaySize.width,
                height: displaySize.height,
              }
            : undefined
        }
      />
    </DialogImageCloseFrame>
  );
}

export function ConversationImageLightbox({
  imageUrl,
  onClose,
}: ConversationImageLightboxProps) {
  const t = useTranslations("dashboard.consumer.messages");
  const tBusiness = useTranslations("business");

  return (
    <Dialog
      open={imageUrl != null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className={cn(
          popupDialogContentClass,
          "max-h-[88dvh] overflow-y-auto rounded-lg border bg-background p-3 shadow-lg",
          "max-sm:!w-fit max-sm:!max-w-[17rem]",
          "sm:!w-fit sm:!max-w-[min(calc(100vw-2rem),36rem)] sm:p-3",
        )}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogTitle className="sr-only">{t("imageOnlyPreview")}</DialogTitle>
        {imageUrl ? (
          <LightboxImage
            key={imageUrl}
            imageUrl={imageUrl}
            closeLabel={tBusiness("catalogue.detail.close")}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
