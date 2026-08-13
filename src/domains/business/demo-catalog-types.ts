export type DemoServiceSeed = {
  name: string;
  description: string;
  price: string;
  compareAtPrice?: string;
  category: string;
  image: string;
  images?: string[];
};

export type DemoProductSeed = {
  name: string;
  description: string;
  price: string;
  compareAtPrice?: string;
  category: string;
  image: string;
  images?: string[];
};

export type DemoCatalogItem = {
  name: string;
  image: string | null;
  images?: string[];
  category?: string | null;
};

export type DemoMediaConfig = {
  logo: string;
  banner: string;
  mapCenter: { lat: number; lon: number };
  areaLabel: string;
  openingHours: ReadonlyArray<{
    label: string;
    hours: string;
    highlight?: boolean;
  }>;
  galleryImages: readonly string[];
  instagram: string;
  telegram: string;
  socialLinks: ReadonlyArray<{ name: string; url: string }>;
  serviceCategoryImages: Record<string, string>;
  productCategoryImages: Record<string, string>;
};
