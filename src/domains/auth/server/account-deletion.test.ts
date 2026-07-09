import { describe, expect, test, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { deleteAccountRelatedData } from "@/domains/auth/server/account-deletion";

function createSupabaseMock() {
  const operations: string[] = [];
  const selectData: Record<string, unknown[]> = {
    businesses: [{ id: 10 }, { id: 20 }],
    business_conversations: [{ id: "conversation-1" }],
    support_messages: [{ id: 7 }],
  };

  const from = vi.fn((table: string) => ({
    select: vi.fn((columns: string) => {
      operations.push(`${table}.select:${columns}`);
      return {
        eq: vi.fn((column: string, value: string) => {
          operations.push(`${table}.select.eq:${column}:${value}`);
          return Promise.resolve({ data: selectData[table] ?? [], error: null });
        }),
        or: vi.fn((filter: string) => {
          operations.push(`${table}.select.or:${filter}`);
          return Promise.resolve({ data: selectData[table] ?? [], error: null });
        }),
      };
    }),
    delete: vi.fn(() => ({
      eq: vi.fn((column: string, value: string) => {
        operations.push(`${table}.delete.eq:${column}:${value}`);
        return Promise.resolve({ error: null });
      }),
    })),
  }));

  const storage = {
    from: vi.fn((bucket: string) => ({
      list: vi.fn((prefix: string) => {
        operations.push(`${bucket}.list:${prefix}`);
        return Promise.resolve({
          data: [{ name: "file.png" }],
          error: null,
        });
      }),
      remove: vi.fn((paths: string[]) => {
        operations.push(`${bucket}.remove:${paths.join(",")}`);
        return Promise.resolve({ error: null });
      }),
    })),
  };

  return {
    supabase: { from, storage } as unknown as SupabaseClient,
    operations,
  };
}

describe("deleteAccountRelatedData", () => {
  test("removes user-owned rows and storage objects before auth user deletion", async () => {
    const { supabase, operations } = createSupabaseMock();

    await deleteAccountRelatedData(supabase, "user-1");

    expect(operations).toEqual(
      expect.arrayContaining([
        "businesses.select.eq:owner_user_id:user-1",
        "business_conversations.select.or:client_user_id.eq.user-1,owner_user_id.eq.user-1",
        "support_messages.select.eq:user_id:user-1",
        "support_messages.delete.eq:user_id:user-1",
        "reviews.delete.eq:author_user_id:user-1",
        "businesses.delete.eq:owner_user_id:user-1",
        "avatars.remove:user-1/file.png",
        "business-portfolio-images.remove:10/file.png",
        "business-portfolio-images.remove:20/file.png",
        "review-images.remove:10/file.png",
        "review-images.remove:20/file.png",
        "conversation-images.remove:conversation-1/file.png",
        "support-contact-uploads.remove:7/file.png",
      ]),
    );
  });
});
