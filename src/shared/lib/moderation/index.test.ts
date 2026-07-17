import { afterEach, describe, expect, test, vi } from "vitest";

const nsfwMocks = vi.hoisted(() => ({
  classifyImageBuffer: vi.fn(),
}));

vi.mock("@/shared/lib/moderation/nsfw-image", () => ({
  classifyImageBuffer: nsfwMocks.classifyImageBuffer,
}));

import { assertImageAllowed } from "@/shared/lib/moderation/assert-image";
import {
  CONTENT_BLOCKED_CODE,
  CONTENT_MODERATION_UNAVAILABLE_CODE,
  ContentModerationError,
  ContentModerationUnavailableError,
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";

describe("content moderation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    nsfwMocks.classifyImageBuffer.mockReset();
  });

  test("blocks local obscene text without calling provider", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      assertTextAllowed({
        surface: "business",
        fields: [{ name: "title", text: "bad сука title" }],
      }),
    ).rejects.toBeInstanceOf(ContentModerationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("blocks adult solicitation and RU profanity in catalog titles", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      assertTextAllowed({
        surface: "catalog",
        fields: [{ name: "product name", text: "Секс Бля" }],
      }),
    ).rejects.toBeInstanceOf(ContentModerationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("blocks obfuscated RU profanity (digit/lookalike evasion)", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      assertTextAllowed({
        surface: "catalog",
        fields: [{ name: "product name", text: "П1изда" }],
      }),
    ).rejects.toMatchObject({
      name: "ContentModerationError",
      categories: ["obscene"],
    });
    await expect(
      assertTextAllowed({
        surface: "catalog",
        fields: [{ name: "product name", text: "п*и*з*д*а" }],
      }),
    ).rejects.toBeInstanceOf(ContentModerationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("uses OpenAI moderation when an OpenAI key is configured", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        results: [{ flagged: false, categories: { sexual: false } }],
      }),
    );

    await expect(
      assertTextAllowed({
        surface: "review",
        fields: [{ name: "comment", text: "Helpful and polite review." }],
      }),
    ).resolves.toBeUndefined();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://api.openai.com/v1/moderations",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer sk-test",
        }),
        body: expect.stringContaining("omni-moderation-latest"),
      }),
    );
  });

  test("allows text when OpenAI is region-blocked after local policy passes", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        {
          error: {
            code: "unsupported_country_region_territory",
            message: "Country, region, or territory not supported",
            type: "request_forbidden",
          },
        },
        { status: 403 },
      ),
    );

    await expect(
      assertTextAllowed({
        surface: "business",
        fields: [{ name: "business name", text: "Моё Дело" }],
      }),
    ).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalledWith(
      "[moderation] OpenAI text moderation unavailable in this region; local policy checks passed",
    );
  });

  test("fails closed on other OpenAI provider errors in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json(
        {
          error: {
            code: "invalid_api_key",
            message: "Incorrect API key provided",
            type: "invalid_request_error",
          },
        },
        { status: 401 },
      ),
    );

    await expect(
      assertTextAllowed({
        surface: "business",
        fields: [{ name: "business name", text: "Моё Дело" }],
      }),
    ).rejects.toBeInstanceOf(ContentModerationUnavailableError);
  });

  test("blocks NSFWJS-flagged image categories", async () => {
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: true,
      categories: ["nsfw/porn"],
    });

    await expect(
      assertImageAllowed({
        surface: "avatar",
        image: { buffer: Buffer.from([1, 2, 3]), mime: "image/png" },
      }),
    ).rejects.toMatchObject({
      name: "ContentModerationError",
      categories: ["nsfw/porn"],
    });
    expect(nsfwMocks.classifyImageBuffer).toHaveBeenCalledWith(
      Buffer.from([1, 2, 3]),
    );
  });

  test("allows images when NSFWJS does not flag", async () => {
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: false,
      categories: [],
    });

    await expect(
      assertImageAllowed({
        surface: "business",
        image: { buffer: Buffer.from([1, 2, 3]), mime: "image/png" },
      }),
    ).resolves.toBeUndefined();
  });

  test("fails closed when NSFWJS classify errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    nsfwMocks.classifyImageBuffer.mockRejectedValue(
      new Error("model load failed"),
    );

    await expect(
      assertImageAllowed({
        surface: "business",
        image: { buffer: Buffer.from([1, 2, 3]), mime: "image/png" },
      }),
    ).rejects.toBeInstanceOf(ContentModerationUnavailableError);
    expect(console.error).toHaveBeenCalledWith(
      "[moderation] Image moderation provider failed:",
      "model load failed",
    );
  });

  test("skips all checks when moderation is disabled", async () => {
    vi.stubEnv("CONTENT_MODERATION_ENABLED", "false");
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await expect(
      assertTextAllowed({
        surface: "business",
        fields: [{ name: "title", text: "сука" }],
      }),
    ).resolves.toBeUndefined();
    await expect(
      assertImageAllowed({
        surface: "business",
        image: { buffer: Buffer.from([1]), mime: "image/png" },
      }),
    ).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(nsfwMocks.classifyImageBuffer).not.toHaveBeenCalled();
  });

  test("returns safe public responses for moderation errors", async () => {
    const blocked = contentModerationErrorResponse(
      new ContentModerationError({
        reason: "local-policy",
        surface: "chat",
        categories: ["obscene"],
      }),
    );
    const unavailable = contentModerationErrorResponse(
      new ContentModerationUnavailableError("chat"),
    );

    await expect(blocked?.json()).resolves.toMatchObject({
      code: CONTENT_BLOCKED_CODE,
    });
    expect(blocked?.status).toBe(400);

    await expect(unavailable?.json()).resolves.toMatchObject({
      code: CONTENT_MODERATION_UNAVAILABLE_CODE,
    });
    expect(unavailable?.status).toBe(503);
  });
});
