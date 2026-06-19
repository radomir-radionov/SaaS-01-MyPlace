"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authKeys } from "@/domains/auth/queries/keys";

export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/auth/account", {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not delete account");
      }
    },
    onSettled: () => {
      queryClient.setQueryData(authKeys.currentUser(), null);
      void queryClient.cancelQueries({ queryKey: authKeys.currentUser() });
      queryClient.removeQueries({ queryKey: authKeys.currentUser() });
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}
