import type { Metadata } from "next";
import { ForgotPasswordFormClient } from "@/domains/auth/components/forgot-password-form-client";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordFormClient />;
}
