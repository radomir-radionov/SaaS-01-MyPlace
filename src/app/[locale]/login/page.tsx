import {redirect} from "next/navigation";

export default async function LoginPage({
  params,
}: Readonly<{
  params: Promise<{locale: string}>;
}>) {
  const {locale} = await params;
  redirect(`/${locale}/dashboard`);
}
