import * as tf from "@tensorflow/tfjs-node";
import * as nsfwjs from "nsfwjs";
import type { PredictionType } from "nsfwjs";

import {
  blockedCategoriesFromPredictions,
  type NsfwClassName,
  type NsfwPrediction,
} from "@/shared/lib/moderation/nsfw-thresholds";

export type { NsfwClassName, NsfwPrediction } from "@/shared/lib/moderation/nsfw-thresholds";
export {
  blockedCategoriesFromPredictions,
  nsfwThresholds,
} from "@/shared/lib/moderation/nsfw-thresholds";

export type NsfwImageCheckResult = {
  readonly flagged: boolean;
  readonly categories: readonly string[];
};

let modelPromise: Promise<nsfwjs.NSFWJS> | null = null;
let prodModeEnabled = false;

async function getModel(): Promise<nsfwjs.NSFWJS> {
  if (!modelPromise) {
    modelPromise = (async () => {
      if (!prodModeEnabled) {
        tf.enableProdMode();
        prodModeEnabled = true;
      }
      // Mid graph model catches sheer/suggestive clothing that MobileNetV2
      // often scores as Neutral. Requires `{ type: "graph" }`.
      return nsfwjs.load("MobileNetV2Mid", { type: "graph" });
    })().catch((error) => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}

function toNsfwPredictions(
  predictions: readonly PredictionType[],
): readonly NsfwPrediction[] {
  return predictions.map((prediction) => ({
    className: prediction.className as NsfwClassName,
    probability: prediction.probability,
  }));
}

/**
 * Classify an image buffer with a process-cached NSFWJS MobileNetV2 model.
 * Throws on decode/load/classify failure (caller maps to unavailable).
 */
export async function classifyImageBuffer(
  buffer: Buffer,
): Promise<NsfwImageCheckResult> {
  const model = await getModel();
  const image = tf.node.decodeImage(buffer, 3) as tf.Tensor3D;

  try {
    const raw = await model.classify(image);
    const predictions = toNsfwPredictions(raw);
    const categories = blockedCategoriesFromPredictions(predictions);
    return {
      flagged: categories.length > 0,
      categories,
    };
  } finally {
    image.dispose();
  }
}
