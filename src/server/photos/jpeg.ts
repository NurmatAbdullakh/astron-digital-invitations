import { photoLimits } from "@/lib/invitations/photos";

// Minimal JPEG reader: checks the structure, reads the size and drops metadata
// segments (EXIF with GPS, XMP, IPTC, comments) before anything is stored.
// The image data itself is copied unchanged; nothing here decodes pixels.

const SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

/** APP1 (EXIF, XMP), APP3–APP13 and APP15 (vendor and IPTC data) and comments. APP0 (JFIF), APP2 (colour profile) and APP14 (Adobe colour transform) stay. */
function isMetadata(marker: number) {
  return marker === 0xe1 || (marker >= 0xe3 && marker <= 0xed) || marker === 0xef || marker === 0xfe;
}

export type InspectedJpeg = { width: number; height: number; bytes: Buffer };

export function inspectJpeg(input: Uint8Array): InspectedJpeg | null {
  const data = Buffer.from(input.buffer, input.byteOffset, input.byteLength);
  if (data.length < 128 || data.length > photoLimits.maxBytes) return null;
  if (data[0] !== 0xff || data[1] !== 0xd8) return null;
  if (data[data.length - 2] !== 0xff || data[data.length - 1] !== 0xd9) return null;

  const kept: Buffer[] = [data.subarray(0, 2)];
  let offset = 2;
  let width = 0;
  let height = 0;
  while (offset + 4 <= data.length) {
    if (data[offset] !== 0xff) return null;
    const marker = data[offset + 1];
    if (marker === 0xff) { offset += 1; continue; } // fill byte
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) return null; // not expected before the scan
    const length = data.readUInt16BE(offset + 2);
    if (length < 2 || offset + 2 + length > data.length) return null;
    const segmentEnd = offset + 2 + length;
    if (SOF_MARKERS.has(marker)) {
      if (length < 7) return null;
      height = data.readUInt16BE(offset + 5);
      width = data.readUInt16BE(offset + 7);
    }
    if (marker === 0xda) {
      // Start of scan: the rest is compressed image data up to the end marker.
      if (!width || !height) return null;
      kept.push(data.subarray(offset));
      const bytes = Buffer.concat(kept);
      if (width > photoLimits.maxSide || height > photoLimits.maxSide) return null;
      return { width, height, bytes };
    }
    if (!isMetadata(marker)) kept.push(data.subarray(offset, segmentEnd));
    offset = segmentEnd;
  }
  return null;
}
