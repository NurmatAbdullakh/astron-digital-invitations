import assert from "node:assert/strict";
import test from "node:test";
import { inspectJpeg } from "./jpeg";

function segment(marker: number, payload: Buffer) {
  const head = Buffer.alloc(4);
  head[0] = 0xff; head[1] = marker; head.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([head, payload]);
}

function jpeg({ width = 1200, height = 800, extra = [] as Buffer[], scan = Buffer.alloc(200, 0x11) } = {}) {
  const sof = Buffer.alloc(15);
  sof[0] = 8; sof.writeUInt16BE(height, 1); sof.writeUInt16BE(width, 3); sof[5] = 3;
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    segment(0xe0, Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0", "binary")),
    ...extra,
    segment(0xdb, Buffer.alloc(65, 1)),
    segment(0xc0, sof),
    segment(0xda, Buffer.alloc(10, 2)),
    scan,
    Buffer.from([0xff, 0xd9]),
  ]);
}

test("reads the size of a JPEG and keeps its image data", () => {
  const input = jpeg();
  const result = inspectJpeg(input);
  assert.ok(result);
  assert.equal(result.width, 1200);
  assert.equal(result.height, 800);
  assert.deepEqual(result.bytes, input);
});

test("drops EXIF, XMP, IPTC and comments", () => {
  const exif = segment(0xe1, Buffer.from("Exif\0\0GPS 41.31N 69.28E"));
  const iptc = segment(0xed, Buffer.from("Photoshop 3.0 by someone"));
  const comment = segment(0xfe, Buffer.from("taken at home"));
  const icc = segment(0xe2, Buffer.from("ICC_PROFILE\0sRGB"));
  const result = inspectJpeg(jpeg({ extra: [exif, iptc, comment, icc] }));
  assert.ok(result);
  const text = result.bytes.toString("binary");
  assert.equal(text.includes("GPS"), false);
  assert.equal(text.includes("Photoshop"), false);
  assert.equal(text.includes("taken at home"), false);
  assert.equal(text.includes("ICC_PROFILE"), true);
  assert.deepEqual(result.bytes, jpeg({ extra: [icc] }));
});

test("refuses anything that is not a well-formed JPEG", () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(300)]);
  assert.equal(inspectJpeg(png), null);
  const good = jpeg();
  assert.equal(inspectJpeg(good.subarray(0, good.length - 2)), null, "no end marker");
  assert.equal(inspectJpeg(jpeg({ width: 5000 })), null, "too large");
  assert.equal(inspectJpeg(jpeg({ width: 0 })), null, "no size");
  const broken = Buffer.from(good);
  broken.writeUInt16BE(60000, 4); // APP0 length runs past the end
  assert.equal(inspectJpeg(broken), null);
  assert.equal(inspectJpeg(Buffer.alloc(2 * 1024 * 1024, 0)), null, "over the size limit");
});
