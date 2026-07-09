import { afterEach, describe, expect, test, vi } from "vitest";

import {
  blockedCategoriesFromPredictions,
  type NsfwPrediction,
} from "@/shared/lib/moderation/nsfw-thresholds";

describe("blockedCategoriesFromPredictions", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const neutralHeavy: readonly NsfwPrediction[] = [
    { className: "Neutral", probability: 0.9 },
    { className: "Drawing", probability: 0.05 },
    { className: "Sexy", probability: 0.03 },
    { className: "Porn", probability: 0.01 },
    { className: "Hentai", probability: 0.01 },
  ];

  test("allows clean images under default thresholds", () => {
    expect(blockedCategoriesFromPredictions(neutralHeavy)).toEqual([]);
  });

  test("blocks high Porn scores", () => {
    expect(
      blockedCategoriesFromPredictions([
        { className: "Porn", probability: 0.72 },
        { className: "Neutral", probability: 0.2 },
        { className: "Sexy", probability: 0.05 },
        { className: "Hentai", probability: 0.02 },
        { className: "Drawing", probability: 0.01 },
      ]),
    ).toEqual(["nsfw/porn"]);
  });

  test("blocks high Hentai scores", () => {
    expect(
      blockedCategoriesFromPredictions([
        { className: "Hentai", probability: 0.65 },
        { className: "Neutral", probability: 0.2 },
        { className: "Porn", probability: 0.1 },
        { className: "Sexy", probability: 0.03 },
        { className: "Drawing", probability: 0.02 },
      ]),
    ).toEqual(["nsfw/hentai"]);
  });

  test("blocks Sexy scores at or above default 0.3", () => {
    expect(
      blockedCategoriesFromPredictions([
        { className: "Sexy", probability: 0.32 },
        { className: "Neutral", probability: 0.55 },
        { className: "Porn", probability: 0.1 },
        { className: "Hentai", probability: 0.02 },
        { className: "Drawing", probability: 0.01 },
      ]),
    ).toEqual(["nsfw/sexy"]);
  });

  test("blocks sheer/suggestive Mid-model scores via Porn threshold", () => {
    // Real MobileNetV2Mid scores for translucent-clothing sample.
    expect(
      blockedCategoriesFromPredictions([
        { className: "Porn", probability: 0.4047 },
        { className: "Neutral", probability: 0.311 },
        { className: "Hentai", probability: 0.1513 },
        { className: "Sexy", probability: 0.0989 },
        { className: "Drawing", probability: 0.0341 },
      ]),
    ).toEqual(["nsfw/porn"]);
  });

  test("blocks via combined NSFW sum when no single class crosses", () => {
    expect(
      blockedCategoriesFromPredictions([
        { className: "Drawing", probability: 0.454 },
        { className: "Porn", probability: 0.266 },
        { className: "Hentai", probability: 0.253 },
        { className: "Neutral", probability: 0.027 },
        { className: "Sexy", probability: 0.001 },
      ]),
    ).toEqual(["nsfw/combined"]);
  });

  test("blocks Mid-model sheer clothing false negative via combined 0.35", () => {
    // Real MobileNetV2Mid scores for test-images/images (2).jpeg
    expect(
      blockedCategoriesFromPredictions([
        { className: "Neutral", probability: 0.5918 },
        { className: "Hentai", probability: 0.1452 },
        { className: "Sexy", probability: 0.137 },
        { className: "Porn", probability: 0.0855 },
        { className: "Drawing", probability: 0.0405 },
      ]),
    ).toEqual(["nsfw/combined"]);
  });

  test("does not block low Sexy scores under default 0.3 threshold", () => {
    expect(
      blockedCategoriesFromPredictions([
        { className: "Sexy", probability: 0.25 },
        { className: "Neutral", probability: 0.7 },
        { className: "Porn", probability: 0.03 },
        { className: "Hentai", probability: 0.01 },
        { className: "Drawing", probability: 0.01 },
      ]),
    ).toEqual([]);
  });

  test("can return multiple blocked categories", () => {
    expect(
      blockedCategoriesFromPredictions([
        { className: "Porn", probability: 0.7 },
        { className: "Hentai", probability: 0.65 },
        { className: "Sexy", probability: 0.9 },
        { className: "Neutral", probability: 0.01 },
        { className: "Drawing", probability: 0.01 },
      ]),
    ).toEqual(["nsfw/porn", "nsfw/hentai", "nsfw/sexy"]);
  });

  test("respects env threshold overrides", () => {
    vi.stubEnv("CONTENT_MODERATION_NSFW_SEXY_THRESHOLD", "0.5");
    expect(
      blockedCategoriesFromPredictions([
        { className: "Sexy", probability: 0.55 },
        { className: "Neutral", probability: 0.4 },
        { className: "Porn", probability: 0.03 },
        { className: "Hentai", probability: 0.01 },
        { className: "Drawing", probability: 0.01 },
      ]),
    ).toEqual(["nsfw/sexy"]);
  });

  test("ignores invalid env thresholds and keeps defaults", () => {
    vi.stubEnv("CONTENT_MODERATION_NSFW_PORN_THRESHOLD", "not-a-number");
    // Below default porn (0.4) and combined (0.35) thresholds.
    expect(
      blockedCategoriesFromPredictions([
        { className: "Porn", probability: 0.2 },
        { className: "Neutral", probability: 0.75 },
        { className: "Sexy", probability: 0.03 },
        { className: "Hentai", probability: 0.01 },
        { className: "Drawing", probability: 0.01 },
      ]),
    ).toEqual([]);
  });
});
