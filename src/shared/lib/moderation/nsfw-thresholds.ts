export type NsfwClassName = "Drawing" | "Hentai" | "Neutral" | "Porn" | "Sexy";

export type NsfwPrediction = {
  readonly className: NsfwClassName;
  readonly probability: number;
};

/**
 * Defaults tuned for MobileNetV2Mid + combined NSFW sum.
 * Catches sheer/suggestive clothing that MobileNetV2 often labels Neutral.
 */
const DEFAULT_PORN_THRESHOLD = 0.4;
const DEFAULT_HENTAI_THRESHOLD = 0.4;
const DEFAULT_SEXY_THRESHOLD = 0.3;
/**
 * Block when Porn + Sexy + Hentai together exceed this (borderline suggestive).
 * 0.35 catches Mid-model false negatives like sheer clothing (~0.37 sum).
 */
const DEFAULT_COMBINED_THRESHOLD = 0.35;

const NSFW_CATEGORY_BY_CLASS: Partial<Record<NsfwClassName, string>> = {
  Porn: "nsfw/porn",
  Hentai: "nsfw/hentai",
  Sexy: "nsfw/sexy",
};

function parseThreshold(envName: string, fallback: number): number {
  const raw = process.env[envName]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 1) return fallback;
  return value;
}

export function nsfwThresholds(): {
  readonly porn: number;
  readonly hentai: number;
  readonly sexy: number;
  readonly combined: number;
} {
  return {
    porn: parseThreshold(
      "CONTENT_MODERATION_NSFW_PORN_THRESHOLD",
      DEFAULT_PORN_THRESHOLD,
    ),
    hentai: parseThreshold(
      "CONTENT_MODERATION_NSFW_HENTAI_THRESHOLD",
      DEFAULT_HENTAI_THRESHOLD,
    ),
    sexy: parseThreshold(
      "CONTENT_MODERATION_NSFW_SEXY_THRESHOLD",
      DEFAULT_SEXY_THRESHOLD,
    ),
    combined: parseThreshold(
      "CONTENT_MODERATION_NSFW_COMBINED_THRESHOLD",
      DEFAULT_COMBINED_THRESHOLD,
    ),
  };
}

/**
 * Pure threshold mapping — safe to unit-test without loading TensorFlow.
 */
export function blockedCategoriesFromPredictions(
  predictions: readonly NsfwPrediction[],
  thresholds = nsfwThresholds(),
): readonly string[] {
  const byClass = new Map<NsfwClassName, number>();
  for (const prediction of predictions) {
    byClass.set(prediction.className, prediction.probability);
  }

  const blocked: string[] = [];
  const porn = byClass.get("Porn") ?? 0;
  const hentai = byClass.get("Hentai") ?? 0;
  const sexy = byClass.get("Sexy") ?? 0;
  const combined = porn + hentai + sexy;

  if (porn >= thresholds.porn) blocked.push(NSFW_CATEGORY_BY_CLASS.Porn!);
  if (hentai >= thresholds.hentai) blocked.push(NSFW_CATEGORY_BY_CLASS.Hentai!);
  if (sexy >= thresholds.sexy) blocked.push(NSFW_CATEGORY_BY_CLASS.Sexy!);

  if (
    blocked.length === 0 &&
    combined >= thresholds.combined
  ) {
    blocked.push("nsfw/combined");
  }

  return blocked;
}
