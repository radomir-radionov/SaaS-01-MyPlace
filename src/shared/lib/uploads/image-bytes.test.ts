import { Buffer } from "node:buffer";
import { describe, expect, test } from "vitest";

import {
  INVALID_ATTACHMENT_BYTES_ERROR,
  INVALID_IMAGE_BYTES_ERROR,
  assertSafeImageBuffer,
  assertSafeSupportAttachmentBuffer,
} from "@/shared/lib/uploads/image-bytes";

function buf(...bytes: number[]): Buffer {
  return Buffer.from(bytes);
}

const gifAllowed = {
  allowedMimes: ["image/gif", "image/jpeg", "image/png", "image/webp"],
} as const;

describe("image magic-byte validation", () => {
  test("accepts jpeg/png/webp/gif magic", () => {
    expect(assertSafeImageBuffer(buf(0xff, 0xd8, 0xff, 0xe0)).mime).toBe(
      "image/jpeg",
    );
    expect(
      assertSafeImageBuffer(buf(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))
        .mime,
    ).toBe("image/png");
    expect(
      assertSafeImageBuffer(
        Buffer.concat([
          Buffer.from("RIFF"),
          Buffer.from([0, 0, 0, 0]),
          Buffer.from("WEBP"),
        ]),
      ).mime,
    ).toBe("image/webp");
    expect(
      assertSafeImageBuffer(Buffer.from("GIF89a...."), gifAllowed).mime,
    ).toBe("image/gif");
  });

  test("rejects html/svg/script payloads", () => {
    expect(() =>
      assertSafeImageBuffer(Buffer.from("<script>alert(1)</script>")),
    ).toThrow(INVALID_IMAGE_BYTES_ERROR);
    expect(() =>
      assertSafeImageBuffer(
        Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'>"),
      ),
    ).toThrow(INVALID_IMAGE_BYTES_ERROR);
    expect(() =>
      assertSafeImageBuffer(Buffer.from("<?xml version='1.0'?><svg>")),
    ).toThrow(INVALID_IMAGE_BYTES_ERROR);
    expect(() => assertSafeImageBuffer(Buffer.from(""))).toThrow(
      INVALID_IMAGE_BYTES_ERROR,
    );
  });

  test("assertSafeImageBuffer uses sniffed mime and rejects mime mismatch", () => {
    const jpeg = buf(0xff, 0xd8, 0xff, 0xdb);
    expect(assertSafeImageBuffer(jpeg, { claimedMime: "image/jpeg" })).toEqual({
      mime: "image/jpeg",
      ext: ".jpg",
    });

    expect(() =>
      assertSafeImageBuffer(jpeg, { claimedMime: "image/png" }),
    ).toThrow(INVALID_IMAGE_BYTES_ERROR);

    expect(() =>
      assertSafeImageBuffer(Buffer.from("<html>"), {
        claimedMime: "image/jpeg",
      }),
    ).toThrow(INVALID_IMAGE_BYTES_ERROR);
  });

  test("gif allowed only when listed", () => {
    const gif = Buffer.from("GIF87a....");
    expect(() => assertSafeImageBuffer(gif)).toThrow(INVALID_IMAGE_BYTES_ERROR);
    expect(assertSafeImageBuffer(gif, gifAllowed).mime).toBe("image/gif");
  });

  test("detects pdf magic on support attachments", () => {
    expect(() =>
      assertSafeSupportAttachmentBuffer(Buffer.from("%PDF-1.4"), "application/pdf"),
    ).not.toThrow();
    expect(() =>
      assertSafeSupportAttachmentBuffer(Buffer.from("not-pdf"), "application/pdf"),
    ).toThrow(INVALID_ATTACHMENT_BYTES_ERROR);
  });

  test("rejects html disguised as plain text attachment", () => {
    expect(() =>
      assertSafeSupportAttachmentBuffer(
        Buffer.from("<script>alert(1)</script>"),
        "text/plain",
      ),
    ).toThrow(INVALID_ATTACHMENT_BYTES_ERROR);

    expect(() =>
      assertSafeSupportAttachmentBuffer(
        Buffer.from("Hello support, I need help."),
        "text/plain",
      ),
    ).not.toThrow();
  });
});
