import { PrivacyConsentGuard } from "@/domains/auth/components/privacy-consent-guard";

export default function SessionShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <PrivacyConsentGuard>{children}</PrivacyConsentGuard>;
}
