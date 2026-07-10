import { describe, expect, test } from "vitest";
import { z } from "zod";

import {
  zodErrorResponse,
  zodFirstIssueResponse,
} from "./zod-error-response";

describe("zodErrorResponse", () => {
  test("returns 400 with first issue message and details", async () => {
    const parsed = z.object({ name: z.string().min(1) }).safeParse({ name: "" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const response = zodErrorResponse(parsed.error);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toEqual(parsed.error.issues[0]?.message);
    expect(body.details).toEqual(parsed.error.issues);
  });

  test("uses fallback when issues are empty", async () => {
    const emptyError = new z.ZodError([]);
    const response = zodErrorResponse(emptyError, "Bad payload");
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Bad payload",
      details: [],
    });
  });
});

describe("zodFirstIssueResponse", () => {
  test("returns 400 with first issue only", async () => {
    const parsed = z
      .object({ email: z.string().email() })
      .safeParse({ email: "not-an-email" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const response = zodFirstIssueResponse(parsed.error);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body).toEqual({ error: parsed.error.issues[0]?.message });
    expect(body).not.toHaveProperty("details");
  });

  test("uses fallback when issues are empty", async () => {
    const emptyError = new z.ZodError([]);
    const response = zodFirstIssueResponse(emptyError, "Invalid form");
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Invalid form" });
  });
});
