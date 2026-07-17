/**
 * Server-only substitute for `@tensorflow/tfjs`.
 * The full package requires `@tensorflow/tfjs-backend-webgl` at load time, but we
 * exclude WebGL from Vercel traces to save bundle size. NSFWJS only needs core + CPU.
 */
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-cpu";

export default tf;
