"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Input } from "@/shared/components/ui/input";
import { useSubmitBusinessReview } from "@/domains/business/mutations";
import { StarRating } from "@/domains/business/components/star-rating";
export type BusinessReviewComposeFormProps = {
  businessId: number;
  slug: string;
  compact?: boolean;
  idPrefix?: string;
};

export function BusinessReviewComposeForm({
  businessId,
  slug,
  compact = false,
  idPrefix = "review",
}: BusinessReviewComposeFormProps) {
  const t = useTranslations("business.reviews");
  const submitMutation = useSubmitBusinessReview(businessId, slug);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [authorName, setAuthorName] = useState("");

  const authorId = `${idPrefix}-author`;
  const commentId = `${idPrefix}-comment`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) {
      toast.error(t("validationComment"));
      return;
    }
    submitMutation.mutate(
      {
        rating,
        comment: trimmed,
        authorName: authorName.trim() || null,
      },
      {
        onSuccess: () => {
          setComment("");
          setAuthorName("");
          setRating(5);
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
  };

  if (compact) {
    return (
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-brand-border bg-white p-3"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <Label htmlFor={commentId} className="sr-only">
            {t("comment")}
          </Label>
          <Textarea
            id={commentId}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("commentPlaceholder")}
            maxLength={2000}
            rows={1}
            required
            className="min-h-[2.5rem] resize-none border-brand-border bg-neutral-50 text-sm"
          />
        </div>
        <div className="flex shrink-0 flex-col items-center gap-1">
          <StarRating value={rating} onChange={setRating} size="sm" />
          <button
            type="submit"
            className="text-xs font-bold uppercase tracking-wide text-brand-accent disabled:opacity-50"
            disabled={submitMutation.isPending || !comment.trim()}
          >
            {submitMutation.isPending ? t("submitting") : t("submit")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label className="text-brand-text">{t("ratingLabel")}</Label>
        <div className="mt-2">
          <StarRating value={rating} onChange={setRating} size="md" />
        </div>
      </div>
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
      <div>
        <Label htmlFor={commentId} className="text-brand-text">
          {t("comment")}
        </Label>
        <Textarea
          id={commentId}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t("commentPlaceholder")}
          maxLength={2000}
          rows={4}
          required
          className="mt-1.5 border-brand-border bg-neutral-50"
        />
      </div>
      <button
        type="submit"
        className="business-btn-primary"
        disabled={submitMutation.isPending}
      >
        {submitMutation.isPending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
