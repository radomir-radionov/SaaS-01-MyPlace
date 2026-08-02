import type { SocialLink } from "@/domains/business/schemas";
import { MAX_PORTFOLIO_IMAGES } from "@/domains/business/portfolio-image-constants";

export const PORTFOLIO_SOCIAL_LINK_NAME = "portfolio-image";

export function isPortfolioSocialLink(name: string): boolean {
  return (
    name === PORTFOLIO_SOCIAL_LINK_NAME ||
    name.startsWith(`${PORTFOLIO_SOCIAL_LINK_NAME}:`)
  );
}

export function portfolioImagesFromSocialLinks(
  links: SocialLink[] | null | undefined,
): string[] {
  return (links ?? [])
    .filter((link) => isPortfolioSocialLink(link.name))
    .map((link) => link.url.trim())
    .filter(Boolean)
    .slice(0, MAX_PORTFOLIO_IMAGES);
}

export function mergeSocialLinksWithPortfolio(
  links: SocialLink[] | null | undefined,
  images: string[],
): SocialLink[] {
  const rest = (links ?? []).filter((link) => !isPortfolioSocialLink(link.name));
  const portfolio = images
    .map((url) => url.trim())
    .filter(Boolean)
    .slice(0, MAX_PORTFOLIO_IMAGES)
    .map((url, index) => ({
      name: `${PORTFOLIO_SOCIAL_LINK_NAME}:${index}`,
      url,
    }));
  return [...rest, ...portfolio];
}
