export const CONTENT_BLOCKED_CODE = "CONTENT_BLOCKED";
export const CONTENT_MODERATION_UNAVAILABLE_CODE =
  "CONTENT_MODERATION_UNAVAILABLE";

export const CONTENT_BLOCKED_MESSAGE =
  "This text or image is not allowed. Please change it and try again.";
export const CONTENT_MODERATION_UNAVAILABLE_MESSAGE =
  "Content moderation is not available right now. Please try again later.";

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

export async function assertTextAllowed(input: {
  readonly fields: readonly ModerationTextField[];
  readonly surface: ContentModerationSurface;
}): Promise<void> {
  if (!isModerationEnabled()) return;

  const fields = compactTextFields(input.fields);
  if (fields.length === 0) return;

  const localViolation = checkLocalTextPolicy({ fields });
  if (localViolation) {
    throw new ContentModerationError({
      reason: "local-policy",
      surface: input.surface,
      categories: [localViolation.category],
    });
  }
}
