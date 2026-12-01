import { createDeflate, constants } from "zlib";
import { Buffer } from "buffer";
import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { promisify } from "util";

const SIZE = 128;
const SCALE = SIZE / 32;

function hex(c) {
  return [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ];
}

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function roundedRect(px, py, x, y, w, h, r) {
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  if (px >= x + r && px <= x + w - r) return py >= y && py <= y + h;
  if (py >= y + r && py <= y + h - r) return px >= x && px <= x + w;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

function crcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
}

const CRC = crcTable();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, "ascii");
  data.copy(out, 8);
  const crcBuf = Buffer.concat([Buffer.from(type, "ascii"), data]);
  out.writeUInt32BE(crc32(crcBuf), 8 + data.length);
  return out;
}

const navyA = hex("#0b1b33");
const navyB = hex("#12305a");
const barA = hex("#34d399");
const barGold = hex("#f5b83d");

const pixels = Buffer.alloc(SIZE * SIZE * 4);

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const px = x / SCALE;
    const py = y / SCALE;
    if (!roundedRect(px, py, 0, 0, 32, 32, 8)) {
      pixels[i + 3] = 0;
      continue;
    }
    const t = (px + py) / 64;
    const bg = mix(navyA, navyB, Math.min(1, Math.max(0, t)));
    let [r, g, b] = bg;
    const overlay = Math.max(0, 1 - py / 16) * 0.12;
    r = Math.round(r + (255 - r) * overlay);
    g = Math.round(g + (255 - g) * overlay);
    b = Math.round(b + (255 - b) * overlay);

    const bars = [
      { x: 5, y: 17, w: 5.5, h: 10, color: barA, a: 0.55 },
      { x: 13.25, y: 11, w: 5.5, h: 16, color: barA, a: 0.8 },
      { x: 21.5, y: 5, w: 5.5, h: 22, color: barGold, a: 1 },
    ];
    for (const bar of bars) {
      if (roundedRect(px, py, bar.x, bar.y, bar.w, bar.h, 1.6)) {
        r = Math.round(r + (bar.color[0] - r) * bar.a);
        g = Math.round(g + (bar.color[1] - g) * bar.a);
        b = Math.round(b + (bar.color[2] - b) * bar.a);
      }
    }
    pixels[i] = r;
    pixels[i + 1] = g;
    pixels[i + 2] = b;
    pixels[i + 3] = 255;
  }
}

const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0;
  pixels.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
}

const deflate = promisify((buf, cb) => {
  const chunks = [];
  const stream = createDeflate({ level: constants.Z_BEST_COMPRESSION });
  stream.on("data", (c) => chunks.push(c));
  stream.on("end", () => cb(null, Buffer.concat(chunks)));
  stream.on("error", cb);
  stream.end(buf);
});

const compressed = await deflate(raw);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8;
ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", compressed),
  chunk("IEND", Buffer.alloc(0)),
]);

const dir = dirname(fileURLToPath(import.meta.url));
const outPublic = join(dir, "..", "public", "email-logo.png");
const outEmail = join(dir, "..", "src", "emails", "assets", "logo.png");
mkdirSync(dirname(outEmail), { recursive: true });
writeFileSync(outPublic, png);
writeFileSync(outEmail, png);
console.log("wrote", png.length, "bytes");
