"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useUpdateBusinessReview, useDeleteBusinessReview } from "@/domains/business/mutations";
import { useUploadReviewImage } from "@/domains/business/mutations/use-upload-review-image";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { StarRating } from "@/domains/business/components/star-rating";
import { reviewImageFileError } from "@/domains/business/review-image-constants";
import {
  REVIEW_COMMENT_MAX_LENGTH,
  REVIEW_COMMENT_MIN_LENGTH,
  REVIEW_IMAGE_MAX_COUNT,
  type ReviewPublic,
} from "@/domains/business/schemas";
import { cn } from "@/shared/lib/utils";

export type BusinessReviewEditDialogProps = Readonly<{
  businessId: number;
  slug: string;
  review: ReviewPublic | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>;

export function BusinessReviewEditDialog({
  businessId,
  slug,
  review,
  open,
  onOpenChange,
}: BusinessReviewEditDialogProps) {
  const t = useTranslations("business.reviews");
  const updateMutation = useUpdateBusinessReview(businessId, slug);
  const deleteMutation = useDeleteBusinessReview(businessId, slug);
  const uploadReviewImage = useUploadReviewImage(businessId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Parent remounts this dialog with `key={review.id}` when opening an edit,
  // so initial state is seeded from the review without a syncing effect.
  const [rating, setRating] = useState(() => review?.rating ?? 5);
  const [comment, setComment] = useState(() => review?.comment ?? "");
  const [imageUrls, setImageUrls] = useState<string[]>(
    () => review?.imageUrls ?? [],
  );
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showCommentError, setShowCommentError] = useState(false);

  const normalizedImageUrls = useMemo(
    () =>
      imageUrls
        .map((value) => value.trim())
        .filter(Boolean)
        .filter((value, index, list) => list.indexOf(value) === index)
        .slice(0, REVIEW_IMAGE_MAX_COUNT),
    [imageUrls],
  );
  const canAttachMoreImages = normalizedImageUrls.length < REVIEW_IMAGE_MAX_COUNT;

  function getCommentValidationMessage(trimmed: string): string | null {
    if (!trimmed) return t("validationComment");
    if (trimmed.length < REVIEW_COMMENT_MIN_LENGTH) {
      return t("validationCommentMin", { min: REVIEW_COMMENT_MIN_LENGTH });
    }
    if (trimmed.length > REVIEW_COMMENT_MAX_LENGTH) {
      return t("validationCommentMax", { max: REVIEW_COMMENT_MAX_LENGTH });
    }
    return null;
  }

  const commentValidationMessage = getCommentValidationMessage(comment.trim());

  function removeAttachedImage(index: number) {
    setImageUrls((prev) => prev.filter((_, current) => current !== index));
  }

  function openImagePicker() {
    if (!canAttachMoreImages) {
      toast.error(t("validationImageCount", { max: REVIEW_IMAGE_MAX_COUNT }));
      return;
    }
    fileInputRef.current?.click();
  }

  async function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0) return;

    const slotsRemaining = Math.max(
      0,
      REVIEW_IMAGE_MAX_COUNT - normalizedImageUrls.length,
    );
    if (slotsRemaining <= 0) {
      toast.error(t("validationImageCount", { max: REVIEW_IMAGE_MAX_COUNT }));
      return;
    }

    const filesToUpload = files.slice(0, slotsRemaining);
    setIsUploadingImage(true);
    try {
      for (const file of filesToUpload) {
        const fileError = reviewImageFileError(file);
        if (fileError === "invalidType") {
          toast.error(t("validationImageType"));
          continue;
        }
        if (fileError === "tooLarge") {
          toast.error(t("validationImageSize"));
          continue;
        }
        const uploadedUrl = await uploadReviewImage.mutateAsync(file);
        setImageUrls((prev) =>
          [...prev, uploadedUrl]
            .map((value) => value.trim())
            .filter(Boolean)
            .filter((value, index, list) => list.indexOf(value) === index)
            .slice(0, REVIEW_IMAGE_MAX_COUNT),
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("toastImageUploadError"));
    } finally {
      setIsUploadingImage(false);
    }
  }

  function handleSave() {
    if (!review) return;
    const trimmed = comment.trim();
    const validationMessage = getCommentValidationMessage(trimmed);
    if (validationMessage) {
      setShowCommentError(true);
      return;
    }

    updateMutation.mutate(
      {
        reviewId: review.id,
        body: {
          rating,
          comment: trimmed,
          imageUrls: normalizedImageUrls,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          toast.success(t("toastUpdated"));
        },
        onError: (err: unknown) => {
          const msg =
            err instanceof Error ? err.message.toLowerCase() : String(err);
          if (msg.includes("edit window") || msg.includes("expired")) {
            toast.error(t("toastEditExpired"));
            onOpenChange(false);
            return;
          }
          toast.error(t("toastUpdateError"));
        },
      },
    );
  }

  function handleDelete() {
    if (!review) return;
    deleteMutation.mutate(review.id, {
      onSuccess: () => {
        onOpenChange(false);
        toast.success(t("toastDeleted"));
      },
      onError: () => {
        toast.error(t("toastDeleteError"));
      },
    });
  }

  const isBusy =
    updateMutation.isPending ||
    deleteMutation.isPending ||
    isUploadingImage;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-0 rounded-2xl p-4 sm:p-5">
        <DialogHeader className="space-y-0 text-left">
          <DialogTitle className="text-base font-semibold text-brand-text">
            {t("editTitle")}
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div>
            <Label className="text-brand-text">{t("ratingLabel")}</Label>
            <div className="mt-2">
              <StarRating value={rating} onChange={setRating} size="md" />
            </div>
          </div>

          <div>
            <Label htmlFor="edit-review-comment" className="text-brand-text">
              {t("comment")}
            </Label>
            <Textarea
              id="edit-review-comment"
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                setShowCommentError(false);
              }}
              placeholder={t("commentPlaceholder")}
              maxLength={REVIEW_COMMENT_MAX_LENGTH}
              rows={4}
              className="mt-1.5 border-brand-border bg-neutral-50"
              aria-invalid={showCommentError && commentValidationMessage != null}
              aria-describedby={
                showCommentError && commentValidationMessage
                  ? "edit-review-comment-error"
                  : undefined
              }
            />
            {showCommentError && commentValidationMessage ? (
              <p
                id="edit-review-comment-error"
                className="mt-1 text-sm text-destructive"
                role="alert"
              >
                {commentValidationMessage}
              </p>
            ) : (
              <p className="mt-1 text-xs text-brand-muted">
                {t("commentLength", {
                  current: comment.length,
                  max: REVIEW_COMMENT_MAX_LENGTH,
                })}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-brand-text">{t("imagesLabel")}</Label>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent disabled:opacity-60"
                onClick={openImagePicker}
                disabled={
                  !canAttachMoreImages ||
                  isBusy
                }
              >
                {isUploadingImage ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ImagePlus className="size-4" />
                )}
                <span>{t("attachImage")}</span>
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              disabled={isBusy}
              onChange={(e) => void handleImageFileChange(e)}
            />
            <p className="text-xs text-brand-muted">
              {t("imagesHint", {
                count: normalizedImageUrls.length,
                max: REVIEW_IMAGE_MAX_COUNT,
              })}
            </p>
            {normalizedImageUrls.length > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {normalizedImageUrls.map((url, index) => (
                  <div
                    key={`${url}-${index}`}
                    className="relative aspect-square overflow-hidden rounded-md border border-brand-border bg-muted"
                  >
                    <CatalogImage
                      src={url}
                      alt={t("attachedImageAlt", { index: index + 1 })}
                      fill
                      fallback={
                        <CatalogMediaPlaceholder
                          variant="gallery"
                          iconClassName="size-6 opacity-50"
                        />
                      }
                    />
                    <button
                      type="button"
                      className={cn(
                        "absolute right-1 top-1 rounded-full border border-white/80 bg-white/95 p-1 text-neutral-700 shadow-sm transition-colors hover:bg-white",
                        isBusy
                          ? "pointer-events-none opacity-50"
                          : "",
                      )}
                      onClick={() => removeAttachedImage(index)}
                      aria-label={t("removeImage")}
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <DialogFooter className="mt-4 flex-row justify-between gap-2 border-t border-brand-border/70 pt-3 sm:space-x-0">
          <button
            type="button"
            className="rounded-full border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
            onClick={handleDelete}
            disabled={isBusy}
          >
            {t("deleteReview")}
          </button>
          <div className="flex flex-row gap-2">
            <button
              type="button"
              className="rounded-full border border-brand-border px-4 py-2 text-sm font-medium text-brand-muted transition-colors hover:bg-muted/60"
              onClick={() => onOpenChange(false)}
              disabled={isBusy}
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              className="rounded-full bg-brand-accent px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
              onClick={handleSave}
              disabled={isBusy}
            >
              {updateMutation.isPending ? t("submitting") : t("saveChanges")}
            </button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
