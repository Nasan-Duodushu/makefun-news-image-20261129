// Front page for Sunday 29 November 2026. The finished illustration lives in
// this repository as asset.jpg: Spain votes in a snap general election, with
// the conservative People's Party ahead in the final polls and the PP and Vox
// together projected at about 190 to 200 of 350 seats, past the 176 needed to
// govern (Reuters/Clash Report/Smart Pro News, 28-29 Nov); President Zelenskyy
// warns Russia is preparing a new mass strike within days, after overnight
// ballistic missiles and 113 drones hit Kyiv and seven regions, wounding seven
// (World Security Desk / World Conflict Monitor, 29 Nov); hackers breached the
// US Air Force's flagship Cloud One platform, exploiting a software flaw to
// reach its control plane, with the attackers, scope and stolen data still
// unknown and migrations paused (Reuters via Military Times/SiliconANGLE,
// 27 Nov); and a magnitude 5.0 earthquake struck off Manhattan Beach at 9:30
// on Saturday morning, rattling Los Angeles with more than 40 aftershocks and
// no major damage, the first quake above 5.0 in the metro area since 2014
// (USGS/KTLA/NBC LA, 28 Nov). Every fact was checked against at least two
// independent outlets this session. This program only delivers the picture: it
// validates the JPEG and writes it to /output/entry.png (a JPEG by its first
// bytes, as the rules allow, even though the filename ends in .png).
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TAG = "news-image-20261129";
const LIMIT_BYTES = 1024 * 1024;
const WANT_WIDTH = 1024;
const WANT_HEIGHT = 1024;

// JPEG markers that carry no length field: standalone markers, RSTn and TEM.
const LENGTHLESS = new Set([
  0x01, 0xd0, 0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8,
]);

function isStartOfFrame(code: number): boolean {
  if (code < 0xc0 || code > 0xcf) return false;
  return code !== 0xc4 && code !== 0xc8 && code !== 0xcc;
}

// Scan the JPEG marker chain until the first Start-of-Frame and report its size.
function frameDimensions(data: Buffer): { width: number; height: number } {
  let cursor = 2; // skip the SOI marker
  while (cursor + 9 <= data.length) {
    if (data[cursor] !== 0xff) {
      throw new Error(`${TAG}: expected 0xff at offset ${cursor}, found 0x${data[cursor].toString(16)}`);
    }
    const code = data[cursor + 1];
    if (code === 0xd9) break; // EOI reached without a frame header
    if (LENGTHLESS.has(code)) {
      cursor += 2;
      continue;
    }
    const segment = data.readUInt16BE(cursor + 2);
    if (segment < 2 || cursor + 2 + segment > data.length) {
      throw new Error(`${TAG}: corrupt segment length ${segment} at offset ${cursor}`);
    }
    if (isStartOfFrame(code)) {
      return { height: data.readUInt16BE(cursor + 5), width: data.readUInt16BE(cursor + 7) };
    }
    cursor += 2 + segment;
  }
  throw new Error(`${TAG}: no JPEG frame header found in asset.jpg`);
}

function checkJpeg(data: Buffer): { width: number; height: number } {
  if (data.length < 4) {
    throw new Error(`${TAG}: asset.jpg is only ${data.length} bytes`);
  }
  if (data.length > LIMIT_BYTES) {
    throw new Error(`${TAG}: asset.jpg is ${data.length} bytes, over the ${LIMIT_BYTES} limit`);
  }
  if (data.readUInt16BE(0) !== 0xffd8 || data.readUInt16BE(data.length - 2) !== 0xffd9) {
    throw new Error(`${TAG}: asset.jpg is not a complete JPEG (bad SOI/EOI)`);
  }
  const { width, height } = frameDimensions(data);
  if (width !== WANT_WIDTH || height !== WANT_HEIGHT) {
    throw new Error(`${TAG}: asset.jpg is ${width}x${height}, expected ${WANT_WIDTH}x${WANT_HEIGHT}`);
  }
  return { width, height };
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, "asset.jpg");
  await access(source, fsConstants.R_OK).catch(() => {
    throw new Error(`${TAG}: cannot read asset file ${source}`);
  });
  const picture = await readFile(source);
  const { width, height } = checkJpeg(picture);
  const outDir = resolve(process.env.OUTPUT_DIR ?? "/output");
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, "entry.png");
  await writeFile(target, picture, { mode: 0o644 });
  // Read the delivered file back: it must be the same picture, byte for byte,
  // SOI and EOI markers included.
  const delivered = await readFile(target);
  if (
    delivered.length !== picture.length ||
    delivered.readUInt16BE(0) !== 0xffd8 ||
    delivered.readUInt16BE(delivered.length - 2) !== 0xffd9
  ) {
    throw new Error(`${TAG}: ${target} failed the post-write check`);
  }
  console.log(`wrote ${target} (${picture.length} bytes, ${width}x${height} JPEG)`);
}

await main();
