export const CONTENT_BLOCKED_CODE = "CONTENT_BLOCKED";
export const CONTENT_MODERATION_UNAVAILABLE_CODE =
  "CONTENT_MODERATION_UNAVAILABLE";

export const CONTENT_BLOCKED_MESSAGE =
  "This text or image is not allowed. Please change it and try again.";
export const CONTENT_MODERATION_UNAVAILABLE_MESSAGE =
  "Content moderation is not available right now. Please try again later.";

const BLOCKED_MODERATION_CATEGORIES = [
  "sexual",
  "sexual/minors",
  "harassment",
  "harassment/threatening",
  "hate",
  "hate/threatening",
  "violence/graphic",
  "self-harm/instructions",
  "illicit/violent",
] as const;

const DEFAULT_BLOCKED_CATEGORY_SCORE_THRESHOLD = 0.5;
const BLOCKED_CATEGORY_SCORE_THRESHOLDS: Partial<
  Record<(typeof BLOCKED_MODERATION_CATEGORIES)[number], number>
> = {
  sexual: 0.35,
  "sexual/minors": 0.1,
};

const OPENAI_MODERATION_URL = "https://api.openai.com/v1/moderations";
const DEFAULT_OPENAI_MODERATION_MODEL = "omni-moderation-latest";

const PROFANITY_PATTERNS = [
  /(?:fuck|shit|bitch|cunt|asshole|dick|pussy)/i,
  /(?:сука|бляд[ьиь]|бля|хуй|хуе|хуё|пизд|еба|ёба|мудак|гандон)/i,
];

const ADULT_SOLICITATION_PATTERNS = [
  /\b(?:sex|porn|xxx|escort|onlyfans)\b/i,
  /(?:\bсекс\b|порно|эскорт|интим\s*услуг)/i,
];

const SPAM_PATTERNS = [
  /\b(?:casino|казино|betting|букмекер|ставки)\b/i,
  /\b(?:free\s+money|быстрые\s+деньги|легкий\s+заработок)\b/i,
  /\b(?:telegram|телеграм)\s*[:@]\s*[a-z0-9_]{4,}/i,
];

const ILLEGAL_SERVICE_PATTERNS = [
  /\b(?:наркотик|наркота|закладк|мефедрон|соли|спайс)\b/i,
  /\b(?:fake\s+passport|поддельн\w*\s+паспорт|купить\s+документ)\b/i,
];

const DEFAULT_BLOCKED_PATTERNS = [
  ...PROFANITY_PATTERNS,
  ...ADULT_SOLICITATION_PATTERNS,
  ...SPAM_PATTERNS,
  ...ILLEGAL_SERVICE_PATTERNS,
];

export type ContentModerationSurface =
  | "avatar"
  | "business"
  | "catalog"
  | "chat"
  | "profile"
  | "review";

type ContentModerationReason =
  | "local-policy"
  | "provider-flagged"
  | "provider-unavailable";

type LocalPolicyCategory =
  | "adult"
  | "illegal-service"
  | "obscene"
  | "operator-blocklist"
  | "spam";

export type ModerationTextField = {
  readonly name: string;
  readonly text: string | null | undefined;
};

type OpenAIModerationCheckResult = {
  readonly flagged: boolean;
  readonly categories: readonly string[];
};

type OpenAIModerationResult = {
  readonly flagged: boolean;
  readonly categories: Record<string, boolean>;
  readonly category_scores?: Record<string, number>;
};

type OpenAIModerationResponse = {
  readonly results?: readonly OpenAIModerationResult[];
};

type OpenAIErrorResponse = {
  readonly error?: {
    readonly code?: string | null;
    readonly message?: string;
    readonly type?: string;
  };
};

/** OpenAI returns 403 when the API is not offered from the server's region/account. */
export class OpenAiModerationRegionBlockedError extends Error {
  constructor() {
    super("OpenAI moderation is not available in this region");
    this.name = "OpenAiModerationRegionBlockedError";
  }
}

function isOpenAiRegionBlocked(payload: OpenAIErrorResponse | null): boolean {
  const code = payload?.error?.code?.toLowerCase();
  return (
    code === "unsupported_country_region_territory" ||
    code === "unsupported_country"
  );
}

export class ContentModerationError extends Error {
  readonly code = CONTENT_BLOCKED_CODE;
  readonly reason: ContentModerationReason;
  readonly surface: ContentModerationSurface;
  readonly categories: readonly string[];

  constructor(input: {
    reason: Exclude<ContentModerationReason, "provider-unavailable">;
    surface: ContentModerationSurface;
    categories?: readonly string[];
  }) {
    super(CONTENT_BLOCKED_MESSAGE);
    this.name = "ContentModerationError";
    this.reason = input.reason;
    this.surface = input.surface;
    this.categories = input.categories ?? [];
  }
}

export class ContentModerationUnavailableError extends Error {
  readonly code = CONTENT_MODERATION_UNAVAILABLE_CODE;
  readonly reason = "provider-unavailable";
  readonly surface: ContentModerationSurface;

  constructor(surface: ContentModerationSurface) {
    super(CONTENT_MODERATION_UNAVAILABLE_MESSAGE);
    this.name = "ContentModerationUnavailableError";
    this.surface = surface;
  }
}

export function isContentModerationError(
  error: unknown,
): error is ContentModerationError | ContentModerationUnavailableError {
  return (
    error instanceof ContentModerationError ||
    error instanceof ContentModerationUnavailableError
  );
}

export function contentModerationErrorResponse(error: unknown): Response | null {
  if (!isContentModerationError(error)) return null;

  if (error instanceof ContentModerationUnavailableError) {
    return Response.json(
      {
        error: CONTENT_MODERATION_UNAVAILABLE_MESSAGE,
        code: CONTENT_MODERATION_UNAVAILABLE_CODE,
      },
      { status: 503 },
    );
  }

  return Response.json(
    { error: CONTENT_BLOCKED_MESSAGE, code: CONTENT_BLOCKED_CODE },
    { status: 400 },
  );
}

function isModerationEnabled(): boolean {
  return process.env.CONTENT_MODERATION_ENABLED !== "false";
}

function shouldFailClosed(): boolean {
  if (process.env.CONTENT_MODERATION_FAIL_CLOSED === "true") return true;
  if (process.env.CONTENT_MODERATION_FAIL_CLOSED === "false") return false;
  return process.env.NODE_ENV === "production";
}

function providerUnavailable(surface: ContentModerationSurface): void {
  if (shouldFailClosed()) {
    throw new ContentModerationUnavailableError(surface);
  }
}

function openAiApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key ? key : null;
}

function openAiModerationModel(): string {
  return (
    process.env.OPENAI_MODERATION_MODEL?.trim() || DEFAULT_OPENAI_MODERATION_MODEL
  );
}

function hasModerationProviderConfig(): boolean {
  return openAiApiKey() != null;
}

function compactTextFields(
  fields: readonly ModerationTextField[],
): readonly ModerationTextField[] {
  return fields
    .map((field) => ({
      name: field.name,
      text: field.text?.trim() ?? "",
    }))
    .filter((field) => field.text.length > 0);
}

function textForProvider(fields: readonly ModerationTextField[]): string {
  return fields.map((field) => `${field.name}: ${field.text}`).join("\n");
}

/** Map common leetspeak / lookalike glyphs used to evade RU/EN filters. */
const LOOKALIKE_TO_CYRILLIC: Readonly<Record<string, string>> = {
  "0": "о",
  "1": "и",
  "3": "з",
  "4": "ч",
  "6": "б",
  "@": "а",
  a: "а",
  b: "б",
  c: "с",
  d: "д",
  e: "е",
  h: "н",
  i: "и",
  k: "к",
  m: "м",
  o: "о",
  p: "п",
  s: "с",
  t: "т",
  u: "у",
  x: "х",
  y: "у",
  z: "з",
};

/**
 * Fold text for local policy matching: NFKC, lower-case, lookalike → Cyrillic,
 * drop separators so "п*и*з*д*а" still matches. Digits map to letters when known.
 */
function foldForMatch(value: string): string {
  const nfkc = value.normalize("NFKC").toLowerCase().trim();
  let folded = "";
  for (const char of nfkc) {
    if (/\p{L}/u.test(char)) {
      folded += LOOKALIKE_TO_CYRILLIC[char] ?? char;
      continue;
    }
    if (/\p{N}/u.test(char)) {
      const mapped = LOOKALIKE_TO_CYRILLIC[char];
      if (mapped) folded += mapped;
    }
  }
  return folded;
}

/** Soft normalize for spaced phrases / English word-boundary patterns. */
function normalizePhrase(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

/** Variants used against local regex / blocklist (covers digit inserts like "П1изда"). */
function localMatchVariants(value: string): readonly string[] {
  const soft = normalizePhrase(value);
  const folded = foldForMatch(value);
  const digitsStripped = foldForMatch(value.replace(/\p{N}/gu, ""));
  return [...new Set([soft, folded, digitsStripped].filter(Boolean))];
}

function blockedPhrases(): readonly string[] {
  return (process.env.CONTENT_MODERATION_BLOCKED_PHRASES ?? "")
    .split(",")
    .map((phrase) => foldForMatch(phrase))
    .filter(Boolean);
}

function categoryForPattern(pattern: RegExp): LocalPolicyCategory {
  if (PROFANITY_PATTERNS.includes(pattern)) return "obscene";
  if (ADULT_SOLICITATION_PATTERNS.includes(pattern)) return "adult";
  if (SPAM_PATTERNS.includes(pattern)) return "spam";
  return "illegal-service";
}

function checkLocalTextPolicy(input: {
  readonly fields: readonly ModerationTextField[];
  readonly surface: ContentModerationSurface;
}): { readonly category: LocalPolicyCategory } | null {
  const phrases = blockedPhrases();

  for (const field of input.fields) {
    const variants = localMatchVariants(field.text ?? "");
    if (variants.length === 0) continue;

    for (const phrase of phrases) {
      if (variants.some((text) => text.includes(phrase))) {
        return { category: "operator-blocklist" };
      }
    }

    for (const pattern of DEFAULT_BLOCKED_PATTERNS) {
      if (variants.some((text) => pattern.test(text))) {
        return { category: categoryForPattern(pattern) };
      }
    }
  }

  return null;
}

function openAiBlockedCategories(
  result: OpenAIModerationResult | undefined,
): readonly string[] {
  if (!result) return [];

  return BLOCKED_MODERATION_CATEGORIES.filter(
    (category) =>
      result.categories[category] === true ||
      (result.category_scores?.[category] ?? 0) >=
        (BLOCKED_CATEGORY_SCORE_THRESHOLDS[category] ??
          DEFAULT_BLOCKED_CATEGORY_SCORE_THRESHOLD),
  );
}

async function moderateTextWithOpenAI(
  text: string,
): Promise<OpenAIModerationCheckResult> {
  const key = openAiApiKey();
  if (!key) throw new Error("OPENAI_API_KEY is not configured");

  const response = await fetch(OPENAI_MODERATION_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: openAiModerationModel(),
      input: text,
    }),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | OpenAIErrorResponse
      | null;
    if (isOpenAiRegionBlocked(payload)) {
      throw new OpenAiModerationRegionBlockedError();
    }
    const providerError = payload?.error;
    const detail = [
      providerError?.type,
      providerError?.code,
      providerError?.message,
    ]
      .filter(Boolean)
      .join(" / ");
    throw new Error(
      `OpenAI moderation failed with status ${response.status}${
        detail ? `: ${detail}` : ""
      }`,
    );
  }

  const payload = (await response.json()) as OpenAIModerationResponse;
  const categories = openAiBlockedCategories(payload.results?.[0]);

  return {
    flagged: categories.length > 0,
    categories,
  };
}

export async function assertTextAllowed(input: {
  readonly fields: readonly ModerationTextField[];
  readonly surface: ContentModerationSurface;
}): Promise<void> {
  if (!isModerationEnabled()) return;

  const fields = compactTextFields(input.fields);
  if (fields.length === 0) return;

  const localViolation = checkLocalTextPolicy({
    fields,
    surface: input.surface,
  });
  if (localViolation) {
    throw new ContentModerationError({
      reason: "local-policy",
      surface: input.surface,
      categories: [localViolation.category],
    });
  }

  if (!hasModerationProviderConfig()) {
    console.error(
      "[moderation] Text moderation provider failed: OPENAI_API_KEY is not configured",
    );
    providerUnavailable(input.surface);
    return;
  }

  try {
    const result = await moderateTextWithOpenAI(textForProvider(fields));
    if (result.flagged) {
      throw new ContentModerationError({
        reason: "provider-flagged",
        surface: input.surface,
        categories: result.categories,
      });
    }
  } catch (error) {
    if (error instanceof ContentModerationError) throw error;
    if (error instanceof OpenAiModerationRegionBlockedError) {
      console.warn(
        "[moderation] OpenAI text moderation unavailable in this region; local policy checks passed",
      );
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error("[moderation] Text moderation provider failed:", message);
    providerUnavailable(input.surface);
  }
}


