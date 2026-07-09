import { Buffer } from "node:buffer";
import { describe, expect, test } from "vitest";

import {
  INVALID_ATTACHMENT_BYTES_ERROR,
  INVALID_IMAGE_BYTES_ERROR,
  assertSafeImageBuffer,
  assertSafeSupportAttachmentBuffer,
  isPdfBuffer,
  sniffImageMime,
} from "@/shared/lib/uploads/image-bytes";

function buf(...bytes: number[]): Buffer {
  return Buffer.from(bytes);
}

describe("image magic-byte validation", () => {
  test("sniffs jpeg/png/webp/gif", () => {
    expect(sniffImageMime(buf(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(
      sniffImageMime(buf(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)),
    ).toBe("image/png");
    expect(
      sniffImageMime(
        Buffer.concat([
          Buffer.from("RIFF"),
          Buffer.from([0, 0, 0, 0]),
          Buffer.from("WEBP"),
        ]),
      ),
    ).toBe("image/webp");
    expect(sniffImageMime(Buffer.from("GIF89a...."))).toBe("image/gif");
  });

  test("rejects html/svg/script payloads", () => {
    expect(sniffImageMime(Buffer.from("<script>alert(1)</script>"))).toBeNull();
    expect(sniffImageMime(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'>"))).toBeNull();
    expect(sniffImageMime(Buffer.from("<?xml version='1.0'?><svg>"))).toBeNull();
    expect(sniffImageMime(Buffer.from(""))).toBeNull();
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
    expect(
      assertSafeImageBuffer(gif, {
        allowedMimes: ["image/gif", "image/jpeg", "image/png", "image/webp"],
      }).mime,
    ).toBe("image/gif");
  });

  test("detects pdf magic", () => {
    expect(isPdfBuffer(Buffer.from("%PDF-1.4"))).toBe(true);
    expect(isPdfBuffer(Buffer.from("not-pdf"))).toBe(false);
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
