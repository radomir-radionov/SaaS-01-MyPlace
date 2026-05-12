"use client";

import { useMutation } from "@tanstack/react-query";

export function useUpdatePassword() {
  return useMutation({
    mutationFn: async (input: { password: string }) => {
      const res = await fetch("/api/auth/update-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not update password");
      }
    },
  });
}
