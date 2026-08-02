"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type { BusinessPublic } from "@/domains/business/schemas";
import { formatBelarusPhoneInput } from "@/domains/business/lib/belarus-phone-format";
import { resolveDefaultBusinessContactEmail } from "@/domains/business/lib/business-contact-email";
import { useUpdateBusiness } from "@/domains/business/mutations";

export type BusinessBasicsDraft = {
  name: string;
  category: string;
  description: string;
  phone: string;
  email: string;
  instagram: string;
  telegram: string;
};

export type BusinessBrandDraft = {
  logo: string;
  banner: string;
};

export type BusinessContactDraft = {
  address: string;
  businessHours: string;
  mapLatitude: number | null;
  mapLongitude: number | null;
};

function basicsFromBusiness(
  business: BusinessPublic,
  ownerEmail?: string | null,
): BusinessBasicsDraft {
  return {
    name: business.name,
    category: business.category,
    description: business.description,
    phone: formatBelarusPhoneInput(business.phone),
    email: resolveDefaultBusinessContactEmail(business.email, ownerEmail),
    instagram: business.instagram ?? "",
    telegram: business.telegram ?? "",
  };
}

function brandFromBusiness(business: BusinessPublic): BusinessBrandDraft {
  return {
    logo: business.logo ?? "",
    banner: business.banner ?? "",
  };
}

function contactFromBusiness(business: BusinessPublic): BusinessContactDraft {
  return {
    address: business.address ?? "",
    businessHours: business.businessHours ?? "",
    mapLatitude: business.mapLatitude ?? null,
    mapLongitude: business.mapLongitude ?? null,
  };
}

export function useDashboardPageBusinessDraft(
  business: BusinessPublic,
  slug: string,
  previewOnly = false,
  ownerEmail?: string | null,
) {
  const t = useTranslations("dashboard.pages.workspace");
  const updateBusiness = useUpdateBusiness(business.id, slug);

  const [basics, setBasics] = useState(() => basicsFromBusiness(business, ownerEmail));
  const [brand, setBrand] = useState(() => brandFromBusiness(business));
  const [contact, setContact] = useState(() => contactFromBusiness(business));
  const [syncedBusiness, setSyncedBusiness] = useState(business);

  if (business !== syncedBusiness) {
    setSyncedBusiness(business);
    setBasics(basicsFromBusiness(business, ownerEmail));
    setBrand(brandFromBusiness(business));
    setContact(contactFromBusiness(business));
  }

  const saveBasics = useCallback(
    async (draft: BusinessBasicsDraft) => {
      await updateBusiness.mutateAsync({
        name: draft.name.trim(),
        category: draft.category.trim(),
        description: draft.description.trim(),
        phone: formatBelarusPhoneInput(draft.phone.trim()),
        email: draft.email.trim(),
        instagram: draft.instagram.trim() || null,
        telegram: draft.telegram.trim() || null,
      });
    },
    [updateBusiness],
  );

  const saveBrand = useCallback(
    async (draft: BusinessBrandDraft) => {
      await updateBusiness.mutateAsync({
        logo: draft.logo.trim() || null,
        banner: draft.banner.trim() || null,
      });
    },
    [updateBusiness],
  );

  const saveContact = useCallback(
    async (draft: BusinessContactDraft) => {
      await updateBusiness.mutateAsync({
        address: draft.address.trim(),
        businessHours: draft.businessHours.trim() || null,
        mapLatitude: draft.mapLatitude,
        mapLongitude: draft.mapLongitude,
      });
    },
    [updateBusiness],
  );

  const persistWithToast = useCallback(
    async (save: () => Promise<void>) => {
      if (previewOnly) {
        toast.info(t("previewSaveNotice"));
        return;
      }
      try {
        await save();
      } catch {
        toast.error(t("saveError"));
      }
    },
    [previewOnly, t],
  );

  const updateBasicsField = useCallback(
    <K extends keyof BusinessBasicsDraft>(key: K, value: BusinessBasicsDraft[K]) => {
      setBasics((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  async function submitBasics(next?: BusinessBasicsDraft) {
    const draft = next ?? basics;
    if (next) setBasics(next);
    await persistWithToast(() => saveBasics(draft));
  }

  async function submitBasicsAndLogo(
    basicsDraft: BusinessBasicsDraft,
    logo: string,
  ) {
    setBasics(basicsDraft);
    setBrand((prev) => ({ ...prev, logo }));
    await persistWithToast(async () => {
      await updateBusiness.mutateAsync({
        name: basicsDraft.name.trim(),
        category: basicsDraft.category.trim(),
        description: basicsDraft.description.trim(),
        phone: formatBelarusPhoneInput(basicsDraft.phone.trim()),
        email: basicsDraft.email.trim(),
        instagram: basicsDraft.instagram.trim() || null,
        telegram: basicsDraft.telegram.trim() || null,
        logo: logo.trim() || null,
      });
    });
  }

  async function submitBrand(next?: BusinessBrandDraft) {
    const draft = next ?? brand;
    if (next) setBrand(next);
    await persistWithToast(() => saveBrand(draft));
  }

  async function submitContact(next?: BusinessContactDraft) {
    const draft = next ?? contact;
    if (next) setContact(next);
    await persistWithToast(() => saveContact(draft));
  }

  return {
    basics,
    brand,
    contact,
    setBrand,
    setContact,
    updateBasicsField,
    setBasics,
    submitBasics,
    submitBasicsAndLogo,
    submitBrand,
    submitContact,
    isSaving: updateBusiness.isPending,
    displayBanner: (brand.banner.trim() || business.banner) ?? null,
    displayLogo: (brand.logo.trim() || business.logo) ?? null,
  };
}
