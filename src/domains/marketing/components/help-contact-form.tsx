"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import { useSubmitSupportContact } from "@/domains/marketing/mutations/use-submit-support-contact";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";

export function HelpContactForm() {
  const t = useTranslations("help");
  const locale = useLocale();
  const { data: user } = useCurrentUser();
  const submitMutation = useSubmitSupportContact();

  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const accountEmail = user?.email?.trim();
    if (accountEmail) {
      setEmail(accountEmail);
    }
  }, [user?.email]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error(t("validationEmail"));
      return;
    }
    if (trimmedMessage.length < 10) {
      toast.error(t("validationMessage"));
      return;
    }

    submitMutation.mutate(
      { email: trimmedEmail, message: trimmedMessage, locale },
      {
        onSuccess: () => {
          setMessage("");
          if (!user?.email) setEmail("");
          toast.success(t("submitSuccess"));
        },
        onError: (err) => {
          toast.error(
            err instanceof Error ? err.message : t("submitError"),
          );
        },
      },
    );
  }

  const emailId = "help-contact-email";
  const messageId = "help-contact-message";

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-lg space-y-4">
      <div className="space-y-2">
        <Label htmlFor={emailId}>{t("contactEmail")}</Label>
        <Input
          id={emailId}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("contactEmailPlaceholder")}
          required
          maxLength={320}
        />
      </div>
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
      <Button type="submit" disabled={submitMutation.isPending}>
        {submitMutation.isPending ? t("sending") : t("sendMessage")}
      </Button>
    </form>
  );
}
