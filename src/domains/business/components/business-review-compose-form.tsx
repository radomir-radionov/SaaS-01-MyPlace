"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, SendHorizonal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Input } from "@/shared/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useSubmitBusinessReview } from "@/domains/business/mutations";
import { useUploadReviewImage } from "@/domains/business/mutations/use-upload-review-image";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { StarRating } from "@/domains/business/components/star-rating";
import { reviewImageFileError } from "@/domains/business/review-image-constants";
import {
  REVIEW_COMMENT_MIN_LENGTH,
  REVIEW_COMMENT_MAX_LENGTH,
  REVIEW_IMAGE_MAX_COUNT,
  type ReviewItemKind,
} from "@/domains/business/schemas";
import { cn } from "@/shared/lib/utils";
export type BusinessReviewComposeFormProps = {
  businessId: number;
  slug: string;
  itemKind?: ReviewItemKind;
  itemId?: number;
  compact?: boolean;
  idPrefix?: string;
  /** Signed-in display name — hides the optional anonymous name field. */
  authorDisplayName?: string;
  showHeading?: boolean;
};

export function BusinessReviewComposeForm({
  businessId,
  slug,
  itemKind,
  itemId,
  compact = false,
  idPrefix = "review",
  authorDisplayName,
  showHeading = false,
}: BusinessReviewComposeFormProps) {
  const t = useTranslations("business.reviews");
  const submitMutation = useSubmitBusinessReview(
    businessId,
    slug,
    itemKind && itemId ? { itemKind, itemId } : undefined,
  );
  const uploadReviewImage = useUploadReviewImage(businessId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isCompactRatingPopupOpen, setIsCompactRatingPopupOpen] = useState(false);
  const [showCompactCommentError, setShowCompactCommentError] = useState(false);

  const authorId = `${idPrefix}-author`;
  const commentId = `${idPrefix}-comment`;
  const imageInputId = `${idPrefix}-images`;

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
    if (!trimmed) {
      return t("validationComment");
    }
    if (trimmed.length < REVIEW_COMMENT_MIN_LENGTH) {
      return t("validationCommentMin", { min: REVIEW_COMMENT_MIN_LENGTH });
    }
    if (trimmed.length > REVIEW_COMMENT_MAX_LENGTH) {
      return t("validationCommentMax", { max: REVIEW_COMMENT_MAX_LENGTH });
    }
    return null;
  }

  const compactCommentValidationMessage = getCommentValidationMessage(comment.trim());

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

    if (!canAttachMoreImages) {
      toast.error(t("validationImageCount", { max: REVIEW_IMAGE_MAX_COUNT }));
      return;
    }

    const slotsRemaining = Math.max(
      0,
      REVIEW_IMAGE_MAX_COUNT - normalizedImageUrls.length,
    );
    if (slotsRemaining <= 0) {
      toast.error(t("validationImageCount", { max: REVIEW_IMAGE_MAX_COUNT }));
      return;
    }

    if (files.length > slotsRemaining) {
      toast.error(t("validationImageCount", { max: REVIEW_IMAGE_MAX_COUNT }));
    }

    const filesToUpload = files.slice(0, slotsRemaining);
    const uploadedUrls: string[] = [];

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
        uploadedUrls.push(uploadedUrl);
      }

      if (uploadedUrls.length > 0) {
        setImageUrls((prev) =>
          [...prev, ...uploadedUrls]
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

  function submitReview(options?: { suppressCommentToasts?: boolean }) {
    const trimmed = comment.trim();
    const validationMessage = getCommentValidationMessage(trimmed);
    if (validationMessage) {
      if (!options?.suppressCommentToasts) {
        toast.error(validationMessage);
      }
      return false;
    }
    submitMutation.mutate(
      {
        rating,
        comment: trimmed,
        imageUrls: normalizedImageUrls,
        authorName: authorDisplayName?.trim() || authorName.trim() || null,
      },
      {
        onSuccess: () => {
          setComment("");
          setAuthorName("");
          setImageUrls([]);
          setRating(5);
          setIsCompactRatingPopupOpen(false);
          setShowCompactCommentError(false);
          toast.success(t("toastSubmitted"));
        },
        onError: (err: unknown) => {
          const msg =
            err instanceof Error ? err.message.toLowerCase() : String(err);
          if (msg.includes("already submitted") || msg.includes("recently")) {
            toast.error(t("toastDuplicate"));
          } else {
            toast.error(t("toastError"));
          }
        },
      },
    );
    return true;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitReview();
  };

  if (compact) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const validationMessage = getCommentValidationMessage(comment.trim());
          if (validationMessage) {
            setShowCompactCommentError(true);
            return;
          }
          setShowCompactCommentError(false);
          setIsCompactRatingPopupOpen(true);
        }}
        className="space-y-2"
      >
        {showHeading ? (
          <p className="text-xs font-semibold text-brand-text min-[375px]:text-sm">
            {t("writeTitle")}
          </p>
        ) : null}
        <input
          id={imageInputId}
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          disabled={isUploadingImage || submitMutation.isPending}
          onChange={(e) => void handleImageFileChange(e)}
        />
        {(normalizedImageUrls.length > 0 || canAttachMoreImages) && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {normalizedImageUrls.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="relative size-11 shrink-0 overflow-hidden rounded-md border border-brand-border"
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
                  className="absolute right-0.5 top-0.5 rounded-full border border-white/80 bg-white/95 p-0.5 text-neutral-700 shadow-sm transition-colors hover:bg-white"
                  onClick={() => removeAttachedImage(index)}
                  aria-label={t("removeImage")}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <Dialog
          open={isCompactRatingPopupOpen}
          onOpenChange={setIsCompactRatingPopupOpen}
        >
          <DialogContent className="max-w-sm gap-0 rounded-2xl p-4 sm:p-5">
            <DialogHeader className="space-y-0 text-center sm:text-left">
              <DialogTitle className="text-base font-semibold text-brand-text">
                {t("ratingPopupTitle")}
              </DialogTitle>
            </DialogHeader>
            <div className="flex justify-center py-4">
              <StarRating value={rating} onChange={setRating} size="md" />
            </div>
            <DialogFooter className="flex-row justify-end gap-2 border-t border-brand-border/70 pt-3 sm:space-x-0">
              <button
                type="button"
                className="rounded-full border border-brand-border px-4 py-2 text-sm font-medium text-brand-muted transition-colors hover:bg-muted/60"
                onClick={() => setIsCompactRatingPopupOpen(false)}
                disabled={submitMutation.isPending || isUploadingImage}
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                className="rounded-full bg-brand-accent px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
                onClick={() => submitReview({ suppressCommentToasts: true })}
                disabled={submitMutation.isPending || isUploadingImage}
              >
                {submitMutation.isPending ? t("submitting") : t("save")}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <div>
          <div
            className={cn(
              "flex min-w-0 items-center gap-1 rounded-full border bg-neutral-50 p-1 min-[375px]:gap-1.5 min-[375px]:p-1.5",
              showCompactCommentError && compactCommentValidationMessage
                ? "border-destructive/60"
                : "border-brand-border",
            )}
          >
            <button
              type="button"
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-brand-muted transition-colors hover:bg-muted hover:text-brand-text disabled:opacity-50 min-[375px]:size-8"
              onClick={openImagePicker}
              disabled={
                !canAttachMoreImages || isUploadingImage || submitMutation.isPending
              }
              aria-label={t("attachImage")}
            >
              {isUploadingImage ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              <Label htmlFor={commentId} className="sr-only">
                {t("comment")}
              </Label>
              <Textarea
                id={commentId}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  setShowCompactCommentError(false);
                }}
                placeholder={t("commentPlaceholder")}
                maxLength={REVIEW_COMMENT_MAX_LENGTH}
                rows={1}
                required
                aria-invalid={
                  showCompactCommentError && compactCommentValidationMessage != null
                }
                aria-describedby={
                  showCompactCommentError && compactCommentValidationMessage
                    ? `${commentId}-error`
                    : undefined
                }
                className="min-h-[1.75rem] border-0 bg-transparent px-0.5 py-1 text-xs shadow-none focus-visible:ring-0 min-[375px]:min-h-[2rem] min-[375px]:px-1 min-[375px]:text-sm"
              />
            </div>
            <button
              type="submit"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-fuchsia-500 text-white transition-colors hover:bg-fuchsia-600 disabled:opacity-50 min-[375px]:size-9"
              disabled={submitMutation.isPending || isUploadingImage}
              aria-label={t("submit")}
            >
              <SendHorizonal className="size-4" />
            </button>
          </div>
          {showCompactCommentError && compactCommentValidationMessage ? (
            <p
              id={`${commentId}-error`}
              className="mt-1 px-1 text-xs text-destructive min-[375px]:text-sm"
              role="alert"
            >
              {compactCommentValidationMessage}
            </p>
          ) : null}
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        id={imageInputId}
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        disabled={isUploadingImage || submitMutation.isPending}
        onChange={(e) => void handleImageFileChange(e)}
      />
      <div>
        <Label className="text-brand-text">{t("ratingLabel")}</Label>
        <div className="mt-2">
          <StarRating value={rating} onChange={setRating} size="md" />
        </div>
      </div>
      {authorDisplayName === undefined ? (
        <div>
          <Label htmlFor={authorId} className="text-brand-text">
            {t("yourName")}
          </Label>
          <Input
            id={authorId}
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            maxLength={120}
            placeholder={t("anonymousHint")}
            className="mt-1.5 border-brand-border bg-neutral-50"
          />
        </div>
      ) : null}
      <div>
        <Label htmlFor={commentId} className="text-brand-text">
          {t("comment")}
        </Label>
        <Textarea
          id={commentId}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t("commentPlaceholder")}
          maxLength={REVIEW_COMMENT_MAX_LENGTH}
          rows={4}
          required
          className="mt-1.5 border-brand-border bg-neutral-50"
        />
        <p className="mt-1 text-xs text-brand-muted">
          {t("commentLength", {
            current: comment.length,
            max: REVIEW_COMMENT_MAX_LENGTH,
          })}
        </p>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-brand-text">{t("imagesLabel")}</Label>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent disabled:opacity-60"
            onClick={openImagePicker}
            disabled={
              !canAttachMoreImages || isUploadingImage || submitMutation.isPending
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
                    submitMutation.isPending || isUploadingImage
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
      <button
        type="submit"
        className="business-btn-primary"
        disabled={submitMutation.isPending || isUploadingImage}
      >
        {submitMutation.isPending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
