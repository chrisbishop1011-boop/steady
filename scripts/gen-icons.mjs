/**
 * Generates Steady's icons: the Balance point mark — a flat washi slab with a
 * pale lake stone resting at the tipping point — on a moss square.
 *
 * No image libraries. Geometry is defined in the same 100x100 space as the
 * SVG logo in src/components/logo.tsx, tested per pixel with 4x supersampling,
 * and written out as PNG (and ICO) by hand, so `npm run icons` works on a
 * clean checkout.
 *
 *   node scripts/gen-icons.mjs
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ---------- Palette ----------

const MOSS = [0x55, 0x66, 0x3f]; // background
const WASHI = [0xf6, 0xf1, 0xe7]; // the slab
const PALE_LAKE = [0xb9, 0xc8, 0xcf]; // the stone

// ---------- Geometry, in a 100x100 design space ----------

const DEG = Math.PI / 180;

const SLAB = { cx: 48, cy: 64, rx: 24, ry: 7.5, rotation: -6 };
const STONE = { cx: 58, cy: 49, r: 7.5 };

const SAMPLES = 4;

/**
 * `scale` shrinks the mark about the centre of the square. Maskable icons use
 * it if the mark would otherwise reach outside the safe zone.
 */
function markAt(x, y, scale) {
  const px = (x * 100 - 50) / scale + 50;
  const py = (y * 100 - 50) / scale + 50;

  // Rotate the sample back into the ellipse's own frame, then do the
  // ordinary axis-aligned test.
  const dx = px - SLAB.cx;
  const dy = py - SLAB.cy;
  const angle = -SLAB.rotation * DEG;
  const u = dx * Math.cos(angle) - dy * Math.sin(angle);
  const v = dx * Math.sin(angle) + dy * Math.cos(angle);
  const slab = (u / SLAB.rx) ** 2 + (v / SLAB.ry) ** 2 <= 1;

  const stone =
    Math.hypot(px - STONE.cx, py - STONE.cy) <= STONE.r;

  return { slab, stone };
}

/**
 * Furthest the mark reaches from the centre of the square. Android masks a
 * maskable icon to a circle of radius 40 in this space, so this must stay
 * under that.
 */
function markReach() {
  let furthest = 0;

  for (let step = 0; step < 720; step += 1) {
    const t = (step / 720) * Math.PI * 2;

    // A point on the slab's rim, rotated into place.
    const ex = SLAB.rx * Math.cos(t);
    const ey = SLAB.ry * Math.sin(t);
    const angle = SLAB.rotation * DEG;
    const sx = SLAB.cx + ex * Math.cos(angle) - ey * Math.sin(angle);
    const sy = SLAB.cy + ex * Math.sin(angle) + ey * Math.cos(angle);
    furthest = Math.max(furthest, Math.hypot(sx - 50, sy - 50));

    // And one on the stone's rim.
    const tx = STONE.cx + STONE.r * Math.cos(t);
    const ty = STONE.cy + STONE.r * Math.sin(t);
    furthest = Math.max(furthest, Math.hypot(tx - 50, ty - 50));
  }

  return furthest;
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
      let slabHits = 0;
      let stoneHits = 0;

      for (let sy = 1; sy <= SAMPLES; sy += 1) {
        for (let sx = 1; sx <= SAMPLES; sx += 1) {
          const { slab, stone } = markAt(
            (px + sx * step) / size,
            (py + sy * step) / size,
            scale,
          );
          if (slab) slabHits += 1;
          if (stone) stoneHits += 1;
        }
      }

      let colour = MOSS;
      colour = mix(colour, WASHI, slabHits / total);
      colour = mix(colour, PALE_LAKE, stoneHits / total);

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

  return Buffer.concat([header, directory, ...images.map((i) => i.png)]);
}

// ---------- Output ----------

const SAFE_ZONE_RADIUS = 40; // of 50, i.e. the inner 80% circle
const reach = markReach();
const maskableScale = reach <= SAFE_ZONE_RADIUS ? 1 : SAFE_ZONE_RADIUS / reach;

console.log(
  `mark reaches ${reach.toFixed(1)} of ${SAFE_ZONE_RADIUS} safe-zone units ` +
    `— maskable scale ${maskableScale.toFixed(2)}`,
);

function write(path, data, note) {
  const absolute = join(ROOT, path);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, data);
  console.log(`wrote ${path} — ${note}`);
}

write("public/icons/icon-192.png", renderIcon(192), "PWA 192");
write("public/icons/icon-512.png", renderIcon(512), "PWA 512");
write(
  "public/icons/icon-512-maskable.png",
  renderIcon(512, { scale: maskableScale }),
  "PWA 512 maskable",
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
