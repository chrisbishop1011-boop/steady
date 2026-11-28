/**
 * Generates Steady's PWA icons: a moss square with a ginkgo tick circle.
 *
 * No image libraries — it rasterises signed distance fields with 3x
 * supersampling and writes the PNGs by hand, so `npm run icons` works on a
 * clean checkout.
 *
 *   node scripts/gen-icons.mjs
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const MOSS = [0x55, 0x66, 0x3f];
const GINKGO = [0xc9, 0xa0, 0x4a];
const WASHI = [0xf6, 0xf1, 0xe7];

const SAMPLES = 3;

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
  ihdr[9] = 2; // colour type: truecolour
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

// ---------- Geometry ----------

/** Distance from point p to the segment ab. */
function distanceToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const apx = px - ax;
  const apy = py - ay;

  const lengthSquared = abx * abx + aby * aby;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, (apx * abx + apy * aby) / lengthSquared));

  const dx = apx - abx * t;
  const dy = apy - aby * t;

  return Math.hypot(dx, dy);
}

function mix(base, layer, alpha) {
  return [
    Math.round(base[0] + (layer[0] - base[0]) * alpha),
    Math.round(base[1] + (layer[1] - base[1]) * alpha),
    Math.round(base[2] + (layer[2] - base[2]) * alpha),
  ];
}

/**
 * Coverage of the glyph (ring + tick) at a point in unit space, where the
 * glyph is centred on 0.5,0.5 and `scale` shrinks it for maskable safe zones.
 */
function glyphCoverage(x, y, scale) {
  const cx = 0.5;
  const cy = 0.5;

  const nx = (x - cx) / scale + cx;
  const ny = (y - cy) / scale + cy;

  const ringRadius = 0.3;
  const ringHalfWidth = 0.032;

  const ring =
    Math.abs(Math.hypot(nx - cx, ny - cy) - ringRadius) <= ringHalfWidth;

  // Tick: two segments, rounded joins, in the same unit space.
  const tickHalfWidth = 0.03;
  const tick =
    distanceToSegment(nx, ny, 0.395, 0.505, 0.465, 0.59) <= tickHalfWidth ||
    distanceToSegment(nx, ny, 0.465, 0.59, 0.625, 0.405) <= tickHalfWidth;

  return { ring, tick };
}

function renderIcon(size, { scale = 1, background = MOSS } = {}) {
  const pixels = Buffer.alloc(size * size * 3);
  const step = 1 / (SAMPLES + 1);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let ringHits = 0;
      let tickHits = 0;

      for (let sy = 1; sy <= SAMPLES; sy += 1) {
        for (let sx = 1; sx <= SAMPLES; sx += 1) {
          const x = (px + sx * step) / size;
          const y = (py + sy * step) / size;
          const { ring, tick } = glyphCoverage(x, y, scale);
          if (ring) ringHits += 1;
          if (tick) tickHits += 1;
        }
      }

      const total = SAMPLES * SAMPLES;
      let colour = background;
      colour = mix(colour, GINKGO, ringHits / total);
      colour = mix(colour, WASHI, tickHits / total);

      const offset = (py * size + px) * 3;
      pixels[offset] = colour[0];
      pixels[offset + 1] = colour[1];
      pixels[offset + 2] = colour[2];
    }
  }

  return encodePng(size, size, pixels);
}

// ---------- Output ----------

const targets = [
  { path: "public/icons/icon-192.png", size: 192, options: {} },
  { path: "public/icons/icon-512.png", size: 512, options: {} },
  // Maskable icons get cropped to a circle on Android, so shrink into the
  // 80% safe zone.
  { path: "public/icons/icon-512-maskable.png", size: 512, options: { scale: 0.7 } },
  { path: "public/apple-touch-icon.png", size: 180, options: {} },
  { path: "src/app/icon.png", size: 96, options: {} },
];

for (const { path, size, options } of targets) {
  const absolute = join(ROOT, path);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, renderIcon(size, options));
  console.log(`wrote ${path} (${size}x${size})`);
}
