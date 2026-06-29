import sharp from "sharp";

/** Balances map legibility with byte size for location card previews. */
export const MAP_PREVIEW_WEBP_QUALITY = 78;

export async function encodeMapPreviewWebp(
  pngBuffer: ArrayBuffer,
): Promise<Uint8Array> {
  const webp = await sharp(Buffer.from(pngBuffer))
    .webp({ quality: MAP_PREVIEW_WEBP_QUALITY })
    .toBuffer();

  return new Uint8Array(webp);
}
