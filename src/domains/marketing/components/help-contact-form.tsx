"use client";

import { useRef, useState } from "react";
import { PaperclipIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { ConsumerSavedEmptyState } from "@/domains/business/components/consumer-saved-empty-state";
import { SUPPORT_CONTACT_MAX_FILES } from "@/domains/marketing/constants/support-contact-attachments";
import {
  useSubmitSupportContact,
  validateSupportContactFiles,
} from "@/domains/marketing/mutations/use-submit-support-contact";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/shared/components/turnstile-widget";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Textarea } from "@/shared/components/ui/textarea";
import { isTurnstileClientEnabled } from "@/shared/lib/abuse/turnstile-client";
import { cn } from "@/shared/lib/utils";

function formatFileBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function HelpContactForm() {
  const t = useTranslations("help");
  const locale = useLocale();
  const { data: user, isSessionLoading } = useCurrentUser();
  const submitMutation = useSubmitSupportContact();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const turnstileRequired = isTurnstileClientEnabled();

  const [message, setMessage] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const accountEmail = user?.email?.trim() ?? "";

  function toastAttachmentIssue(
    code: NonNullable<ReturnType<typeof validateSupportContactFiles>>,
  ) {
    switch (code) {
      case "tooManyFiles":
        toast.error(
          t("attachmentsTooMany", { max: SUPPORT_CONTACT_MAX_FILES }),
        );
        return;
      case "emptyFile":
        toast.error(t("attachmentsEmpty"));
        return;
      case "fileTooLarge":
        toast.error(t("attachmentsTooLarge"));
        return;
      case "typeNotAllowed":
      default:
        toast.error(t("attachmentsDisallowedType"));
    }
  }

  function addAttachmentFiles(files: File[]) {
    if (files.length === 0) return;

    let next = [...attachedFiles, ...files];
    if (next.length > SUPPORT_CONTACT_MAX_FILES) {
      toast.error(
        t("attachmentsTooMany", { max: SUPPORT_CONTACT_MAX_FILES }),
      );
      next = next.slice(0, SUPPORT_CONTACT_MAX_FILES);
    }

    const code = validateSupportContactFiles(next);
    if (code) {
      toastAttachmentIssue(code);
      return;
    }

    setAttachedFiles(next);
  }

  function removeAttachment(index: number) {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedMessage = message.trim();

    if (!accountEmail) {
      toast.error(t("contactNoEmail"));
      return;
    }
    if (trimmedMessage.length < 10) {
      toast.error(t("validationMessage"));
      return;
    }

    const fileCheck = validateSupportContactFiles(attachedFiles);
    if (fileCheck) {
      toastAttachmentIssue(fileCheck);
      return;
    }

    if (turnstileRequired && !turnstileToken) {
      toast.error(t("turnstileRequired"));
      return;
    }

    submitMutation.mutate(
      {
        message: trimmedMessage,
        locale,
        files: attachedFiles.length > 0 ? attachedFiles : undefined,
        ...(turnstileToken ? { turnstileToken } : {}),
      },
      {
        onSuccess: () => {
          setMessage("");
          setAttachedFiles([]);
          turnstileRef.current?.reset();
          if (fileInputRef.current) fileInputRef.current.value = "";
          toast.success(t("submitSuccess"));
        },
        onError: (err) => {
          turnstileRef.current?.reset();
          toast.error(
            err instanceof Error ? err.message : t("submitError"),
          );
        },
      },
    );
  }

  if (isSessionLoading) {
    return (
      <div aria-busy="true" className="mx-auto max-w-lg space-y-4 py-2">
        <Skeleton className="h-4 w-64 max-w-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-36 w-full rounded-md" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <ConsumerSavedEmptyState
        title={t("contactSignInRequiredTitle")}
        description={t("contactSignInRequiredDescription")}
        signInLabel={t("contactSignInCta")}
        signInHref="/sign-in?next=/help/contact"
      />
    );
  }

  if (!accountEmail) {
    return (
      <ConsumerSavedEmptyState
        title={t("contactNoEmailTitle")}
        description={t("contactNoEmail")}
      />
    );
  }

  const messageId = "help-contact-message";
  const attachmentsInputId = "help-contact-attachments-input";
  const hasMessage = message.trim().length > 0;
  const turnstileBlocked = turnstileRequired && !turnstileToken;

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-lg space-y-4">
      <p className="text-sm text-muted-foreground">
        {t("contactReplyHint", { email: accountEmail })}
      </p>

      <div className="space-y-2">
        <Label htmlFor={messageId}>{t("contactMessage")}</Label>
        <Textarea
          id={messageId}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("contactMessagePlaceholder")}
          required
          minLength={10}
          maxLength={5000}
          rows={5}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={attachmentsInputId}>{t("attachmentsLabel")}</Label>
        <p className="text-xs text-muted-foreground">
          {t("attachmentsHint", { max: SUPPORT_CONTACT_MAX_FILES })}
        </p>
        <input
          ref={fileInputRef}
          id={attachmentsInputId}
          type="file"
          className="sr-only"
          multiple
          accept="image/jpeg,image/png,image/gif,image/webp,application/pdf,text/plain,.doc,.docx"
          onChange={(event) => {
            const picked = Array.from(event.target.files ?? []);
            event.target.value = "";
            addAttachmentFiles(picked);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={
              attachedFiles.length >= SUPPORT_CONTACT_MAX_FILES ||
              submitMutation.isPending
            }
            onClick={() => fileInputRef.current?.click()}
          >
            <PaperclipIcon aria-hidden className="size-4" />
            {t("attachmentsAdd")}
          </Button>
        </div>
        {attachedFiles.length > 0 ? (
          <ul className="space-y-2 rounded-md border border-border p-3 text-sm">
            {attachedFiles.map((file, index) => (
              <li
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center gap-2"
              >
                <span className="min-w-0 flex-1 truncate" title={file.name}>
                  {file.name}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {formatFileBytes(file.size)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0"
                  aria-label={t("attachmentRemoveAria", { name: file.name })}
                  onClick={() => removeAttachment(index)}
                  disabled={submitMutation.isPending}
                >
                  <XIcon aria-hidden className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <TurnstileWidget
        ref={turnstileRef}
        action="contact"
        onTokenChange={setTurnstileToken}
      />

      <Button
        type="submit"
        variant={hasMessage ? "gradient" : "outline"}
        disabled={!hasMessage || submitMutation.isPending || turnstileBlocked}
        className={cn(
          "relative overflow-hidden font-semibold",
          !hasMessage && "contact-submit-btn-idle",
        )}
      >
        {!hasMessage ? (
          <span className="contact-submit-btn-fog" aria-hidden />
        ) : null}
        <span className="contact-submit-btn-label relative z-[1]">
          {submitMutation.isPending ? t("sending") : t("sendMessage")}
        </span>
      </Button>
    </form>
  );
}
