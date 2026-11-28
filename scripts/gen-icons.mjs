/**
 * Generates Steady's icons: an ensō — a hand-brushed Zen circle, open at the
 * top right — in moss on washi paper, with a single maple dot resting in the
 * opening.
 *
 * No image libraries. The brush stroke is a signed distance field in polar
 * coordinates: the radius wobbles slightly and the stroke swells through the
 * middle of the sweep and tapers to a point where the brush lands and lifts.
 * Rasterised with 4x supersampling and written out as PNG (and ICO) by hand,
 * so `npm run icons` works on a clean checkout.
 *
 *   node scripts/gen-icons.mjs
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ---------- Palette ----------

const WASHI = [0xf6, 0xf1, 0xe7];
const MOSS = [0x55, 0x66, 0x3f];
const MAPLE = [0xb5, 0x54, 0x2f];

// ---------- Geometry (unit space: the icon is 1x1, centred on 0.5,0.5) ----------

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** The opening sits at the top right. */
const GAP_DEGREES = 38;
const STROKE_START = 74 * DEG; // just past the gap, sweeping anticlockwise
const STROKE_SWEEP = (360 - GAP_DEGREES) * DEG;

const RADIUS = 0.34;
const HALF_WIDTH_MAX = 0.04;

const DOT_ANGLE = 55 * DEG; // centred in the opening
const DOT_DISTANCE = 0.64 * RADIUS; // just inside the ring
const DOT_RADIUS = 0.055;

const SAMPLES = 4;

/** A brushed circle is never perfectly round. */
function strokeRadius(t) {
  return (
    RADIUS *
    (1 +
      0.016 * Math.sin(2.3 * Math.PI * t + 1.1) +
      0.01 * Math.sin(5.1 * Math.PI * t + 0.4))
  );
}

/** Thin where the brush lands, swelling through the body, lifting at the end. */
function strokeHalfWidth(t) {
  const body = 0.72 + 0.28 * Math.pow(Math.sin(Math.PI * t), 0.5);
  const texture =
    1 + 0.18 * Math.sin(3.3 * Math.PI * t + 0.9) + 0.08 * Math.sin(7.7 * Math.PI * t);
  const lands = Math.min(1, Math.pow(t / 0.055, 0.5));
  const lifts = Math.min(1, Math.pow((1 - t) / 0.085, 0.5));

  return HALF_WIDTH_MAX * body * texture * lands * lifts;
}

/**
 * Is this point on the stroke, or in the dot? `scale` shrinks the mark about
 * the centre so maskable icons can sit inside the safe zone.
 */
function markAt(x, y, scale) {
  const nx = (x - 0.5) / scale;
  const ny = (y - 0.5) / scale; // y grows downwards

  const distance = Math.hypot(nx, ny);

  let angle = Math.atan2(-ny, nx); // measured with y upwards
  if (angle < 0) angle += TAU;

  let stroke = false;
  let sweep = angle < STROKE_START ? angle + TAU : angle;

  if (sweep <= STROKE_START + STROKE_SWEEP) {
    const t = (sweep - STROKE_START) / STROKE_SWEEP;
    stroke = Math.abs(distance - strokeRadius(t)) <= strokeHalfWidth(t);
  }

  const dotX = nx - Math.cos(DOT_ANGLE) * DOT_DISTANCE;
  const dotY = ny + Math.sin(DOT_ANGLE) * DOT_DISTANCE;
  const dot = Math.hypot(dotX, dotY) <= DOT_RADIUS;

  return { stroke, dot };
}

function mix(base, layer, alpha) {
  return [
    Math.round(base[0] + (layer[0] - base[0]) * alpha),
    Math.round(base[1] + (layer[1] - base[1]) * alpha),
    Math.round(base[2] + (layer[2] - base[2]) * alpha),
  ];
}

/** Opaque RGB — there is no alpha channel, so no icon is ever transparent. */
function renderIcon(size, { scale = 1 } = {}) {
  const pixels = Buffer.alloc(size * size * 3);
  const step = 1 / (SAMPLES + 1);
  const total = SAMPLES * SAMPLES;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let strokeHits = 0;
      let dotHits = 0;

      for (let sy = 1; sy <= SAMPLES; sy += 1) {
        for (let sx = 1; sx <= SAMPLES; sx += 1) {
          const { stroke, dot } = markAt(
            (px + sx * step) / size,
            (py + sy * step) / size,
            scale,
          );
          if (stroke) strokeHits += 1;
          if (dot) dotHits += 1;
        }
      }

      let colour = WASHI;
      colour = mix(colour, MOSS, strokeHits / total);
      colour = mix(colour, MAPLE, dotHits / total);

      const offset = (py * size + px) * 3;
      pixels[offset] = colour[0];
      pixels[offset + 1] = colour[1];
      pixels[offset + 2] = colour[2];
    }
  }

  return encodePng(size, size, pixels);
}

// ---------- PNG encoding ----------

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) {
    c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);

  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));

  return Buffer.concat([length, body, crc]);
}

/** `pixels` is RGB, 3 bytes per pixel, row major. */
function encodePng(width, height, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour, no alpha
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filtering
  ihdr[12] = 0; // no interlace

  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);

  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter type 0
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- ICO encoding (PNG payloads, understood by every current browser) ----------

function encodeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);

  const directory = Buffer.alloc(16 * images.length);
  let offset = header.length + directory.length;

  images.forEach((image, index) => {
    const at = index * 16;
    directory[at] = image.size >= 256 ? 0 : image.size;
    directory[at + 1] = image.size >= 256 ? 0 : image.size;
    directory[at + 2] = 0; // palette size
    directory[at + 3] = 0; // reserved
    directory.writeUInt16LE(1, at + 4); // colour planes
    directory.writeUInt16LE(32, at + 6); // bits per pixel
    directory.writeUInt32LE(image.png.length, at + 8);
    directory.writeUInt32LE(offset, at + 12);
    offset += image.png.length;
  });

  return Buffer.concat([
    header,
    directory,
    ...images.map((image) => image.png),
  ]);
}

// ---------- Output ----------

function write(path, data, note) {
  const absolute = join(ROOT, path);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, data);
  console.log(`wrote ${path} — ${note}`);
}

write("public/icons/icon-192.png", renderIcon(192), "PWA 192");
write("public/icons/icon-512.png", renderIcon(512), "PWA 512");
// Android crops maskable icons to a circle, so the mark sits in the safe zone.
write(
  "public/icons/icon-512-maskable.png",
  renderIcon(512, { scale: 0.7 }),
  "PWA 512 maskable, mark at 70%",
);
write("public/apple-touch-icon.png", renderIcon(180), "iOS home screen, full bleed");
write("src/app/icon.png", renderIcon(96), "favicon link tag");
write(
  "public/favicon.ico",
  encodeIco([
    { size: 32, png: renderIcon(32) },
    { size: 48, png: renderIcon(48) },
  ]),
  "/favicon.ico, 32 + 48",
);
