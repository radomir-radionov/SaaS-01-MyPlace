import { setRequestLocale } from "next-intl/server";

import { redirectIfAuthed } from "@/domains/auth/server/redirect-if-authed";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export default async function ForgotPasswordLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  await redirectIfAuthed(locale);
  return children;
}
