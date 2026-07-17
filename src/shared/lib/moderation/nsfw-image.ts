import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-cpu";
import {
  load as loadNsfwCore,
  type NSFWJS,
  type PredictionType,
} from "nsfwjs/core";
import { MobileNetV2MidModel } from "nsfwjs/models/mobilenet_v2_mid";
import sharp from "sharp";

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

let modelPromise: Promise<NSFWJS> | null = null;
let backendReady: Promise<void> | null = null;

async function ensureBackend(): Promise<void> {
  if (!backendReady) {
    backendReady = (async () => {
      tf.enableProdMode();
      await tf.setBackend("cpu");
      await tf.ready();
    })().catch((error) => {
      backendReady = null;
      throw error;
    });
  }
  await backendReady;
}

async function getModel(): Promise<NSFWJS> {
  if (!modelPromise) {
    modelPromise = (async () => {
      await ensureBackend();
      // Mid graph model catches sheer/suggestive clothing that MobileNetV2
      // often scores as Neutral. Load only this model (not Inception / V2).
      // Pass model name as string so LoadOptions (modelDefinitions) is accepted.
      return loadNsfwCore("MobileNetV2Mid" as string, {
        type: "graph",
        modelDefinitions: [MobileNetV2MidModel],
      });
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

async function bufferToRgbTensor(buffer: Buffer): Promise<tf.Tensor3D> {
  const { data, info } = await sharp(buffer)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.channels !== 3) {
    throw new Error(
      `Expected 3-channel RGB after decode, got ${info.channels} channels`,
    );
  }

  return tf.tensor3d(new Uint8Array(data), [info.height, info.width, 3]);
}

/**
 * Classify an image buffer with a process-cached NSFWJS MobileNetV2Mid model.
 * Uses pure-JS TensorFlow (CPU) + sharp decode — no native tfjs-node binaries.
 * Throws on decode/load/classify failure (caller maps to unavailable).
 */
export async function classifyImageBuffer(
  buffer: Buffer,
): Promise<NsfwImageCheckResult> {
  const model = await getModel();
  const image = await bufferToRgbTensor(buffer);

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
