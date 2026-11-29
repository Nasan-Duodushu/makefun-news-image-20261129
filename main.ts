// Sunday 29 November 2026, summed up in a single picture. The picture is
// asset.jpg, shipped in this repository: a snap general election in Spain
// today, the People's Party ahead in the last polls and PP plus Vox projected
// at about 190-200 of the 350 seats, beyond the 176 needed to govern
// (Reuters, Clash Report, Smart Pro News, 28-29 Nov); President Zelenskyy
// warning that Russia is readying another mass strike within days, after a
// night of ballistic missiles and 113 drones over Kyiv and seven regions that
// wounded seven (World Security Desk, World Conflict Monitor, 29 Nov); a
// breach of the US Air Force's flagship Cloud One platform, attackers
// reaching its control plane through a software flaw, with who they are, how
// far they got and what they took still unknown and migrations paused
// (Reuters via Military Times, SiliconANGLE and Defense News, 27 Nov); and a
// magnitude 5.0 earthquake off Manhattan Beach on Saturday morning, shaking
// Los Angeles through more than 40 aftershocks with no major damage, the
// first metro quake over 5.0 since 2014 (USGS, KTLA, NBC LA, 28 Nov). Each
// fact above was checked against at least two independent outlets in the
// session that built this page. All this program does is deliver the picture:
// it sanity-checks the JPEG and writes it to /output/entry.png. The file is
// a JPEG by its first bytes, which the rules allow, even though its name
// ends in .png.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LABEL = "news-image-20261129";
const MAX_BYTES = 1024 * 1024;
const SIDE = 1024;

// Start-of-frame markers whose payload carries the picture size.
const FRAME_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce,
  0xcf,
]);

// Find the picture size by hunting for a frame marker. Inside compressed
// scan data every 0xff byte is stuffed as 0xff 0x00, so a bare 0xff followed
// by a frame code can only be a real marker, never image data.
function jpegSize(buf: Buffer): { w: number; h: number } {
  let from = 2; // skip the SOI marker
  for (;;) {
    const at = buf.indexOf(0xff, from);
    if (at === -1 || at + 8 >= buf.length) break;
    const code = buf[at + 1];
    if (code === 0xd9) break; // end of image, no frame seen
    if (FRAME_MARKERS.has(code)) {
      return { w: buf.readUInt16BE(at + 7), h: buf.readUInt16BE(at + 5) };
    }
    // Any other marker owns a segment: hop over it by its declared length
    // instead of stepping two bytes, so stray 0xff bytes inside tables and
    // metadata can never be mistaken for a marker. Markers with no length
    // field (standalone, RSTn, TEM, SOI) are just two bytes.
    if (code === 0x01 || (code >= 0xd0 && code <= 0xd8)) {
      from = at + 2;
    } else {
      const segLen = buf.readUInt16BE(at + 2);
      if (segLen < 2 || at + 2 + segLen > buf.length) {
        throw new Error(`${LABEL}: corrupt segment at offset ${at}`);
      }
      from = at + 2 + segLen;
    }
  }
  throw new Error(`${LABEL}: no frame header found in the picture`);
}

function checkPicture(buf: Buffer): { w: number; h: number } {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error(`${LABEL}: picture is not a JPEG (bad start marker)`);
  }
  if (buf.length > MAX_BYTES) {
    throw new Error(
      `${LABEL}: picture is ${buf.length} bytes, over the ${MAX_BYTES} limit`,
    );
  }
  const size = jpegSize(buf);
  if (size.w !== SIDE || size.h !== SIDE) {
    throw new Error(
      `${LABEL}: picture is ${size.w}x${size.h}, expected ${SIDE}x${SIDE}`,
    );
  }
  if (buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) {
    throw new Error(`${LABEL}: picture is not a complete JPEG (bad end marker)`);
  }
  return size;
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const pic = await readFile(join(here, "asset.jpg"));
  const size = checkPicture(pic);
  const outDir = resolve(process.env.OUTPUT_DIR ?? "/output");
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, "entry.png");
  await writeFile(target, pic, { mode: 0o644 });
  const again = await readFile(target);
  if (!again.equals(pic)) {
    throw new Error(`${LABEL}: ${target} does not match the picture`);
  }
  console.log(`wrote ${target} (${again.length} bytes, ${size.w}x${size.h} JPEG)`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
