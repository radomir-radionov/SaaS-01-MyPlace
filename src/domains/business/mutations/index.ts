import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  BusinessPublic,
  CatalogReorderBody,
  CreateReviewBody,
  Product,
  InsertBusiness,
  InsertProduct,
  InsertService,
  ReviewPublic,
  Service,
  ReviewItemKind,
  UpdateReviewBody,
} from "@/domains/business/schemas";
import { applyOptimisticCatalogReorder } from "@/domains/business/components/business-catalogue-utils";
import { fetchAPI } from "../queries/api-client";

type CatalogReorderContext = {
  previousServices: Service[] | undefined;
  previousProducts: Product[] | undefined;
};

export function useSyncBusinessFollow(businessId: number | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ follow }: { follow: boolean }) =>
      fetchAPI<{ count: number }>(`/businesses/${businessId}/followers`, {
        method: follow ? "POST" : "DELETE",
      }),
    onSuccess: (payload) => {
      if (businessId == null) return;
      queryClient.setQueryData(
        ["business-followers", businessId],
        payload,
      );
    },
  });
}

export function useSubmitBusinessReview(
  businessId: number | undefined,
  slug: string,
  itemScope?: { itemKind: ReviewItemKind; itemId: number },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateReviewBody) =>
      fetchAPI<ReviewPublic>(`/businesses/${businessId}/reviews`, {
        method: "POST",
        body: JSON.stringify(
          itemScope
            ? {
                ...body,
                itemKind: itemScope.itemKind,
                itemId: itemScope.itemId,
              }
            : body,
        ),
      }),
    onSuccess: () => {
      if (businessId == null) return;
      void queryClient.invalidateQueries({ queryKey: ["reviews", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["services", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["products", businessId] });
      void queryClient.invalidateQueries({
        queryKey: ["resolved-catalog-items", businessId],
      });
      void queryClient.invalidateQueries({ queryKey: ["business", slug] });
      void queryClient.invalidateQueries({ queryKey: ["business", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["catalog-search"] });
      void queryClient.invalidateQueries({ queryKey: ["catalog-pages"] });
    },
  });
}

export function useUpdateBusinessReview(
  businessId: number | undefined,
  slug: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reviewId,
      body,
    }: {
      reviewId: number;
      body: UpdateReviewBody;
    }) =>
      fetchAPI<ReviewPublic>(`/businesses/${businessId}/reviews/${reviewId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      if (businessId == null) return;
      void queryClient.invalidateQueries({ queryKey: ["reviews", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["services", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["products", businessId] });
      void queryClient.invalidateQueries({
        queryKey: ["resolved-catalog-items", businessId],
      });
      void queryClient.invalidateQueries({ queryKey: ["business", slug] });
      void queryClient.invalidateQueries({ queryKey: ["business", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["catalog-search"] });
      void queryClient.invalidateQueries({ queryKey: ["catalog-pages"] });
    },
  });
}

function invalidateReviewQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  businessId: number,
  slug: string,
) {
  void queryClient.invalidateQueries({ queryKey: ["reviews", businessId] });
  void queryClient.invalidateQueries({ queryKey: ["services", businessId] });
  void queryClient.invalidateQueries({ queryKey: ["products", businessId] });
  void queryClient.invalidateQueries({
    queryKey: ["resolved-catalog-items", businessId],
  });
  void queryClient.invalidateQueries({ queryKey: ["business", slug] });
  void queryClient.invalidateQueries({ queryKey: ["business", businessId] });
  void queryClient.invalidateQueries({ queryKey: ["catalog-search"] });
  void queryClient.invalidateQueries({ queryKey: ["catalog-pages"] });
}

export function useDeleteBusinessReview(
  businessId: number | undefined,
  slug: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: number) =>
      fetchAPI<{ success: true }>(
        `/businesses/${businessId}/reviews/${reviewId}`,
        { method: "DELETE" },
      ),
    onSuccess: () => {
      if (businessId == null) return;
      invalidateReviewQueries(queryClient, businessId, slug);
    },
  });
}

export function useReplyToBusinessReview(
  businessId: number | undefined,
  slug: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reviewId,
      reply,
    }: {
      reviewId: number;
      reply: string;
    }) =>
      fetchAPI<ReviewPublic>(
        `/businesses/${businessId}/reviews/${reviewId}/reply`,
        {
          method: "POST",
          body: JSON.stringify({ reply }),
        },
      ),
    onSuccess: () => {
      if (businessId == null) return;
      invalidateReviewQueries(queryClient, businessId, slug);
    },
  });
}

export function useCreateBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: InsertBusiness) =>
      fetchAPI<BusinessPublic>("/businesses", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: (business) => {
      queryClient.setQueryData(["business", business.slug], business);
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
      void queryClient.invalidateQueries({
        queryKey: ["business", business.slug],
      });
    },
  });
}

export function useActivateBusinessPage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (businessId: number) =>
      fetchAPI<{ success: true }>(`/businesses/${businessId}/page-active`, {
        method: "POST",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}

export function useDeleteBusiness() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (businessId: number) =>
      fetchAPI<{ success: true }>(`/businesses/${businessId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}

export function useUpdateBusiness(businessId: number, slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<InsertBusiness>) =>
      fetchAPI<BusinessPublic>(`/businesses/${businessId}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: (business) => {
      void queryClient.invalidateQueries({ queryKey: ["business", slug] });
      void queryClient.invalidateQueries({ queryKey: ["business", businessId] });
      if (business.slug !== slug) {
        void queryClient.invalidateQueries({
          queryKey: ["business", business.slug],
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}

export function useCreateService(businessId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: InsertService) =>
      fetchAPI<Service>("/services", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["services", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}

export function useUpdateService(businessId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: Partial<InsertService> & { id: number }) =>
      fetchAPI<Service>(`/services/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["services", businessId] });
    },
  });
}

export function useDeleteService(businessId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      fetchAPI<{ success: boolean }>(`/services/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["services", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}

export function useCreateProduct(businessId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: InsertProduct) =>
      fetchAPI<Product>("/products", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["products", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}

export function useUpdateProduct(businessId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<InsertProduct> & { id: number }) =>
      fetchAPI<Product>(`/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["products", businessId] });
    },
  });
}

export function useDeleteProduct(businessId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      fetchAPI<{ success: boolean }>(`/products/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["products", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}

export function useReorderCatalog(businessId: number) {
  const queryClient = useQueryClient();
  const servicesKey = ["services", businessId] as const;
  const productsKey = ["products", businessId] as const;

  return useMutation({
    mutationFn: (body: CatalogReorderBody) =>
      fetchAPI<{ success: boolean }>(
        `/businesses/${businessId}/catalog-reorder`,
        {
          method: "PUT",
          body: JSON.stringify(body),
        },
      ),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: servicesKey });
      await queryClient.cancelQueries({ queryKey: productsKey });

      const previousServices = queryClient.getQueryData<Service[]>(servicesKey);
      const previousProducts = queryClient.getQueryData<Product[]>(productsKey);

      if (body.kind === "service" && previousServices) {
        queryClient.setQueryData(
          servicesKey,
          applyOptimisticCatalogReorder(
            previousServices,
            body.orderedIds,
            body.category,
          ),
        );
      }

      if (body.kind === "product" && previousProducts) {
        queryClient.setQueryData(
          productsKey,
          applyOptimisticCatalogReorder(
            previousProducts,
            body.orderedIds,
            body.category,
          ),
        );
      }

      return {
        previousServices,
        previousProducts,
      } satisfies CatalogReorderContext;
    },
    onError: (_error, _body, context) => {
      if (context?.previousServices) {
        queryClient.setQueryData(servicesKey, context.previousServices);
      }
      if (context?.previousProducts) {
        queryClient.setQueryData(productsKey, context.previousProducts);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: servicesKey });
      void queryClient.invalidateQueries({ queryKey: productsKey });
    },
  });
}

export function useClaimDemoBusiness(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchAPI<{ businessId: number; alreadyOwned: boolean }>(
        `/businesses/slug/${slug}/claim`,
        { method: "POST" },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
      void queryClient.invalidateQueries({ queryKey: ["business", slug] });
    },
  });
}
