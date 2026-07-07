import {PricingPageBody} from "@/domains/marketing/components/pricing-page-body";

type PricingPageContentProps = Readonly<{
  locale: string;
  variant?: "shell" | "marketing";
}>;

export async function PricingPageContent({
  variant = "shell",
}: PricingPageContentProps) {
  return <PricingPageBody variant={variant} />;
}
