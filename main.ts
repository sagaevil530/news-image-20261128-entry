// The World in One Day — Saturday 28 November 2026.
// A self-contained Node 22 program (standard library only) that draws a
// newspaper front page summing up the day's world news and writes it to
// $MAKEFUN_OUTPUT_DIR/entry.png (or /output/entry.png in the grader).
// Every pixel is drawn from constants baked into this file: no network,
// no randomness, no clock reads, so two runs write identical bytes.
//
// Stories (all first reported on 28 Nov 2026, per AP / Reuters / BBC / NPR):
//   - Ukraine: Russia claims a record 1,246 Ukrainian drones downed
//     overnight; Kyiv proposes a Black Sea ceasefire; Ukraine says its
//     drones sank a Russian warship off Libya.
//   - Afghanistan: blast beside a school in Kunar kills 7 pupils, 99 hurt.
//   - Taiwan: local elections held as China sends 33 warplanes, 8 warships.
//   - Gaza: Israeli strike kills two MSF staff outside a Gaza City clinic.
//   - Australia: conservatives win a landslide in Victoria, ending 12 years
//     of Labor government.
//   - USA: Black Friday online sales hit $13.1bn; a $5.9bn Indiana bank is
//     seized, the biggest US bank failure since 2024.
// Ticker: Spain votes Sunday; Germany passes a EUR 556bn budget; Kenya's
// Shakahola cult leader found guilty; Peru helicopter crash kills 8;
// GTA 6 tops $3.7bn in first-day sales.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

// ---------------------------------------------------------------- canvas --

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3); // RGB, row-major

type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 232];
const INK: RGB = [20, 20, 20];
const NAVY: RGB = [22, 35, 63];
const GOLD: RGB = [232, 182, 76];
const RED: RGB = [179, 38, 30];
const SKY: RGB = [30, 47, 82];
const SKY2: RGB = [63, 92, 138];
const ORANGE: RGB = [232, 120, 40];
const YELLOW: RGB = [245, 196, 66];
const TEAL: RGB = [31, 122, 110];
const GREEN: RGB = [46, 125, 50];
const GREY: RGB = [120, 120, 118];
const WHITE: RGB = [255, 255, 255];

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = Math.floor(cy - r); yy <= Math.ceil(cy + r); yy++) {
    for (let xx = Math.floor(cx - r); xx <= Math.ceil(cx + r); xx++) {
      if ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r) setPx(xx, yy, c);
    }
  }
}

// Filled polygon by scanline.
function fillPoly(pts: [number, number][], c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i]!;
      const [x2, y2] = pts[(i + 1) % pts.length]!;
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]!); x <= Math.floor(xs[k + 1]!); x++) setPx(x, y, c);
    }
  }
}

// Thick line via Bresenham with a square brush.
function thickLine(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  const r = Math.max(1, Math.floor(t / 2));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (dx * i) / steps);
    const y = Math.round(y0 + (dy * i) / steps);
    fillCircle(x, y, r, c);
  }
}

// ------------------------------------------------------------- bitmap font --
// 5x7 glyphs, one string of 7 rows of 5 bits each, joined by '/'.
const FONT: Record<string, string> = {
  A: '01110/10001/10001/11111/10001/10001/10001',
  B: '11110/10001/10001/11110/10001/10001/11110',
  C: '01110/10001/10000/10000/10000/10001/01110',
  D: '11110/10001/10001/10001/10001/10001/11110',
  E: '11111/10000/10000/11110/10000/10000/11111',
  F: '11111/10000/10000/11110/10000/10000/10000',
  G: '01110/10001/10000/10111/10001/10001/01111',
  H: '10001/10001/10001/11111/10001/10001/10001',
  I: '01110/00100/00100/00100/00100/00100/01110',
  J: '00111/00010/00010/00010/00010/10010/01100',
  K: '10001/10010/10100/11000/10100/10010/10001',
  L: '10000/10000/10000/10000/10000/10000/11111',
  M: '10001/11011/10101/10101/10001/10001/10001',
  N: '10001/11001/10101/10011/10001/10001/10001',
  O: '01110/10001/10001/10001/10001/10001/01110',
  P: '11110/10001/10001/11110/10000/10000/10000',
  Q: '01110/10001/10001/10001/10101/10010/01101',
  R: '11110/10001/10001/11110/10100/10010/10001',
  S: '01111/10000/10000/01110/00001/00001/11110',
  T: '11111/00100/00100/00100/00100/00100/00100',
  U: '10001/10001/10001/10001/10001/10001/01110',
  V: '10001/10001/10001/10001/10001/01010/00100',
  W: '10001/10001/10001/10101/10101/11011/10001',
  X: '10001/10001/01010/00100/01010/10001/10001',
  Y: '10001/10001/01010/00100/00100/00100/00100',
  Z: '11111/00001/00010/00100/01000/10000/11111',
  '0': '01110/10001/10011/10101/11001/10001/01110',
  '1': '00100/01100/00100/00100/00100/00100/01110',
  '2': '01110/10001/00001/00010/00100/01000/11111',
  '3': '11111/00010/00100/00010/00001/10001/01110',
  '4': '00010/00110/01010/10010/11111/00010/00010',
  '5': '11111/10000/11110/00001/00001/10001/01110',
  '6': '01110/10000/10000/11110/10001/10001/01110',
  '7': '11111/00001/00010/00100/01000/01000/01000',
  '8': '01110/10001/10001/01110/10001/10001/01110',
  '9': '01110/10001/10001/01111/00001/00001/01110',
  ' ': '00000/00000/00000/00000/00000/00000/00000',
  '.': '00000/00000/00000/00000/00000/01100/01100',
  ',': '00000/00000/00000/00000/01100/00100/01000',
  ':': '00000/01100/01100/00000/01100/01100/00000',
  ';': '00000/01100/01100/00000/01100/00100/01000',
  '!': '00100/00100/00100/00100/00100/00000/00100',
  '?': '01110/10001/00001/00010/00100/00000/00100',
  "'": '00100/00100/01000/00000/00000/00000/00000',
  '-': '00000/00000/00000/01110/00000/00000/00000',
  '(': '00010/00100/01000/01000/01000/00100/00010',
  ')': '01000/00100/00010/00010/00010/00100/01000',
  '/': '00001/00010/00010/00100/01000/01000/10000',
  '&': '01100/10010/10100/01000/10101/10010/01101',
  '%': '11001/11010/00010/00100/01000/01011/10011',
  $: '00100/01111/10100/01110/00101/11110/00100',
  '+': '00000/00100/00100/11111/00100/00100/00000',
  '=': '00000/00000/11111/00000/11111/00000/00000',
  '"': '01010/01010/00000/00000/00000/00000/00000',
  '\u2022': '00000/00000/01100/01100/01100/00000/00000',
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] ?? FONT[' ']!;
    const rows = g.split('/');
    for (let r = 0; r < 7; r++) {
      const row = rows[r]!;
      for (let col = 0; col < 5; col++) {
        if (row[col] === '1') fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, Math.round(cx - textWidth(s, scale) / 2), y, scale, c);
}

// Word-wrap into lines of at most maxChars characters.
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur === '') cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// ------------------------------------------------------------------ PNG ----
// Minimal deterministic PNG writer: colour type 2 (RGB), filter 0 rows.
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------ pictograms --

// Eight-point starburst (explosion / blast flash).
function burst(cx: number, cy: number, r: number, c: RGB): void {
  const pts: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const ang = (i * Math.PI) / 8;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push([cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)]);
  }
  fillPoly(pts, c);
}

// Small quadcopter drone.
function drone(x: number, y: number, s: number, body: RGB): void {
  fillRect(x - 7 * s, y - 2 * s, 14 * s, 4 * s, body);
  fillRect(x - 2 * s, y + 2 * s, 4 * s, 3 * s, body);
  thickLine(x - 11 * s, y - 4 * s, x + 11 * s, y - 4 * s, 2, GREY);
  thickLine(x - 11 * s, y - 4 * s, x - 11 * s, y - 2 * s, 2, GREY);
  thickLine(x + 11 * s, y - 4 * s, x + 11 * s, y - 2 * s, 2, GREY);
  fillCircle(x - 12 * s, y - 5 * s, 2 * s, WHITE);
  fillCircle(x + 12 * s, y - 5 * s, 2 * s, WHITE);
  fillCircle(x, y, 2 * s, YELLOW);
}

// Schoolhouse with a flag, smoke rising behind it.
function schoolhouse(x: number, y: number, w: number, h: number): void {
  const wall: RGB = [214, 186, 138];
  const roof: RGB = [150, 48, 40];
  fillRect(x, y + h * 0.35, w, h * 0.65, wall);
  fillPoly([[x - w * 0.06, y + h * 0.38], [x + w / 2, y], [x + w * 1.06, y + h * 0.38]], roof);
  fillRect(x + w * 0.42, y + h * 0.62, w * 0.16, h * 0.38, [90, 60, 30]);
  fillRect(x + w * 0.12, y + h * 0.48, w * 0.18, h * 0.2, [120, 170, 205]);
  fillRect(x + w * 0.7, y + h * 0.48, w * 0.18, h * 0.2, [120, 170, 205]);
  thickLine(x + w / 2, y - h * 0.22, x + w / 2, y, 3, INK);
  fillPoly([[x + w / 2, y - h * 0.22], [x + w * 0.72, y - h * 0.15], [x + w / 2, y - h * 0.08]], RED);
  fillCircle(x + w * 0.12, y + h * 0.02, w * 0.07, GREY);
  fillCircle(x + w * 0.3, y - h * 0.08, w * 0.09, GREY);
  fillCircle(x + w * 0.52, y - h * 0.14, w * 0.06, GREY);
}

// Ballot box with a paper going in and a big check.
function ballotBox(x: number, y: number, w: number, h: number): void {
  fillPoly([[x + w * 0.55, y + h * 0.05], [x + w * 0.75, y - h * 0.28], [x + w * 0.9, y - h * 0.18], [x + w * 0.72, y + h * 0.18]], WHITE);
  thickLine(x + w * 0.62, y - h * 0.12, x + w * 0.82, y - h * 0.02, 2, INK);
  fillRect(x, y + h * 0.18, w * 0.62, h * 0.72, [38, 90, 160]);
  fillRect(x + w * 0.08, y + h * 0.08, w * 0.46, h * 0.14, [22, 60, 120]);
  fillRect(x + w * 0.2, y + h * 0.12, w * 0.22, h * 0.05, INK);
  thickLine(x + w * 0.08, y + h * 0.62, x + w * 0.24, y + h * 0.76, 6, GREEN);
  thickLine(x + w * 0.24, y + h * 0.76, x + w * 0.56, y + h * 0.4, 6, GREEN);
}

// Jet silhouette flying right.
function jet(x: number, y: number, s: number, c: RGB): void {
  fillPoly([
    [x, y], [x + 34 * s, y - 4 * s], [x + 52 * s, y], [x + 34 * s, y + 4 * s],
  ], c);
  fillPoly([[x + 14 * s, y - 3 * s], [x + 22 * s, y - 16 * s], [x + 28 * s, y - 3 * s]], c);
  fillPoly([[x + 14 * s, y + 3 * s], [x + 20 * s, y + 13 * s], [x + 26 * s, y + 3 * s]], c);
  fillPoly([[x + 40 * s, y - 2 * s], [x + 46 * s, y - 9 * s], [x + 48 * s, y - 2 * s]], c);
}

// Red cross on a white field (medical aid).
function medCross(x: number, y: number, s: number): void {
  fillRect(x, y, 64 * s, 64 * s, WHITE);
  fillRect(x + 24 * s, y + 8 * s, 16 * s, 48 * s, RED);
  fillRect(x + 8 * s, y + 24 * s, 48 * s, 16 * s, RED);
}

// Parliament building with columns.
function parliament(x: number, y: number, w: number, h: number): void {
  fillRect(x, y + h * 0.72, w, h * 0.28, [70, 80, 95]);
  fillPoly([[x, y + h * 0.3], [x + w / 2, y], [x + w, y + h * 0.3]], [90, 100, 118]);
  for (let i = 0; i < 4; i++) {
    const cx = x + w * (0.14 + i * 0.24);
    fillRect(cx, y + h * 0.34, w * 0.1, h * 0.4, [225, 220, 205]);
  }
  fillRect(x + w * 0.42, y + h * 0.55, w * 0.16, h * 0.2, [50, 55, 65]);
}

// Shopping bags with a price tag.
function shoppingBags(x: number, y: number, s: number): void {
  fillPoly([[x, y], [x + 40 * s, y], [x + 36 * s, y + 46 * s], [x + 4 * s, y + 46 * s]], RED);
  thickLine(x + 12 * s, y, x + 12 * s, y - 10 * s, 3, INK);
  thickLine(x + 28 * s, y, x + 28 * s, y - 10 * s, 3, INK);
  thickLine(x + 12 * s, y - 10 * s, x + 28 * s, y - 10 * s, 3, INK);
  fillPoly([[x + 34 * s, y + 8 * s], [x + 70 * s, y + 8 * s], [x + 66 * s, y + 50 * s], [x + 38 * s, y + 50 * s]], TEAL);
  thickLine(x + 44 * s, y + 8 * s, x + 44 * s, y - 2 * s, 3, INK);
  thickLine(x + 60 * s, y + 8 * s, x + 60 * s, y - 2 * s, 3, INK);
  thickLine(x + 44 * s, y - 2 * s, x + 60 * s, y - 2 * s, 3, INK);
  fillPoly([[x + 62 * s, y + 22 * s], [x + 84 * s, y + 30 * s], [x + 76 * s, y + 48 * s], [x + 56 * s, y + 40 * s]], GOLD);
  drawText('$', x + 64 * s, y + 28 * s, 1, INK);
}

// ------------------------------------------------------------- panel frame --
// A story panel: coloured kicker band, pictogram zone, headline, subline.
function panel(
  x: number, y: number, w: number, h: number,
  kicker: string, kickerBg: RGB,
  headline: string, headlineScale: number,
  subline: string, pic: (px0: number, py0: number, pw: number, ph: number) => void,
): void {
  fillRect(x, y, w, h, PAPER);
  fillRect(x, y, 3, h, kickerBg);
  fillRect(x, y, w, 30, kickerBg);
  drawText(kicker, x + 12, y + 8, 2, WHITE);
  const picY = y + 30;
  const picH = Math.floor(h * 0.42);
  pic(x, picY, w, picH);
  const maxChars = Math.floor((w - 24) / (6 * headlineScale));
  const headLines = wrap(headline, maxChars);
  let ty = picY + picH + 8;
  for (const ln of headLines) {
    drawText(ln, x + 12, ty, headlineScale, INK);
    ty += 7 * headlineScale + 4;
  }
  const subChars = Math.floor((w - 24) / 12);
  const subLines = wrap(subline, subChars);
  for (const ln of subLines) {
    drawText(ln, x + 12, ty, 2, [70, 70, 70]);
    ty += 18;
  }
}

// ------------------------------------------------------------------ page --

function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);

  // ---- masthead ----
  fillRect(8, 8, W - 16, 112, NAVY);
  fillRect(8, 8, W - 16, 4, GOLD);
  fillRect(8, 116, W - 16, 4, GOLD);
  drawTextCentered('THE WORLD IN ONE DAY', W / 2, 28, 5, WHITE);
  drawTextCentered('SATURDAY 28 NOVEMBER 2026', W / 2, 76, 3, GOLD);

  // ---- lead story: the drone war over Ukraine ----
  const LX = 8;
  const LY = 120;
  const LW = W - 16;
  const LH = 272;
  // Night sky with a lighter horizon band.
  for (let yy = 0; yy < 176; yy++) {
    const t = yy / 176;
    const c: RGB = [
      Math.round(SKY[0] + (SKY2[0] - SKY[0]) * t),
      Math.round(SKY[1] + (SKY2[1] - SKY[1]) * t),
      Math.round(SKY[2] + (SKY2[2] - SKY[2]) * t),
    ];
    fillRect(LX, LY + yy, LW, 1, c);
  }
  // Stars.
  const stars: [number, number][] = [
    [60, 140], [150, 170], [260, 135], [400, 160], [520, 138], [640, 168],
    [760, 142], [880, 165], [950, 138], [330, 195], [700, 200], [90, 205],
  ];
  for (const [sx, sy] of stars) fillCircle(sx, sy, 2, WHITE);
  // Drones crossing the sky.
  drone(180, 175, 2, [40, 40, 40]);
  drone(430, 150, 2, [40, 40, 40]);
  drone(700, 185, 2, [40, 40, 40]);
  drone(880, 150, 3, [40, 40, 40]);
  drone(560, 215, 1, [40, 40, 40]);
  // Distant blasts on the horizon.
  burst(120, 272, 26, ORANGE);
  burst(120, 272, 14, YELLOW);
  burst(930, 268, 22, ORANGE);
  burst(930, 268, 12, YELLOW);
  burst(520, 276, 16, ORANGE);
  // Lead headline strip on paper.
  fillRect(LX, LY + 176, LW, 96, PAPER);
  fillRect(LX, LY + 176, LW, 3, RED);
  drawText('RECORD DRONE NIGHT OVER UKRAINE', LX + 14, LY + 188, 4, INK);
  drawText('RUSSIA CLAIMS 1,246 DRONES DOWNED - KYIV OFFERS BLACK SEA CEASEFIRE', LX + 14, LY + 228, 2, [70, 70, 70]);
  drawText('UKRAINE SAYS ITS DRONES SANK A RUSSIAN WARSHIP OFF LIBYA', LX + 14, LY + 250, 2, [70, 70, 70]);

  // ---- row 2: Kunar and Taiwan ----
  panel(8, 392, 500, 272, 'AFGHANISTAN', RED,
    'BLAST BESIDE SCHOOL KILLS 7 PUPILS', 3,
    '99 HURT IN KUNAR AS BLAST HITS DEPOT BY CLASSROOMS',
    (px0, py0, pw, ph) => {
      burst(px0 + pw - 90, py0 + ph - 30, 34, ORANGE);
      burst(px0 + pw - 90, py0 + ph - 30, 18, YELLOW);
      schoolhouse(px0 + 60, py0 + 30, 200, 80);
    });
  panel(516, 392, 500, 272, 'TAIWAN', [38, 90, 160],
    'TAIWAN VOTES AS CHINA SENDS JETS', 3,
    '33 WARPLANES, 8 WARSHIPS AROUND ISLAND ON POLLING DAY',
    (px0, py0, pw, ph) => {
      jet(px0 + 300, py0 + 30, 2, [60, 60, 70]);
      jet(px0 + 60, py0 + 62, 1, [90, 90, 100]);
      ballotBox(px0 + 70, py0 + 34, 150, 70);
    });

  // ---- row 3: Gaza, Victoria, Black Friday ----
  const RW = 330;
  panel(8, 664, RW, 264, 'GAZA', [120, 40, 40],
    'TWO MSF STAFF KILLED', 2,
    'STRIKE OUTSIDE CLINIC IN GAZA CITY; 17 AID STAFF DEAD',
    (px0, py0, pw, ph) => {
      medCross(px0 + pw / 2 - 32, py0 + 12, 1);
      drawTextCentered('MSF', px0 + pw / 2, py0 + 84, 2, RED);
    });
  panel(347, 664, RW, 264, 'AUSTRALIA', GREEN,
    'LANDSLIDE IN VICTORIA', 2,
    'CONSERVATIVES END 12 YEARS OF LABOR RULE',
    (px0, py0, pw, ph) => {
      parliament(px0 + 55, py0 + 16, 220, 88);
    });
  panel(686, 664, RW, 264, 'UNITED STATES', [150, 110, 20],
    'BLACK FRIDAY: $13.1BN', 2,
    'US SHOPPERS SPEND BIG ONLINE; $5.9BN BANK SEIZED',
    (px0, py0, pw, ph) => {
      shoppingBags(px0 + 105, py0 + 26, 2);
    });

  // ---- ticker: the rest of the day ----
  fillRect(8, 928, W - 16, 88, INK);
  drawText('ALSO: SPAIN VOTES SUNDAY - GERMANY PASSES EUR 556BN BUDGET', 24, 944, 2, WHITE);
  drawText('KENYA CULT LEADER GUILTY - PERU CRASH KILLS 8 - GTA 6: $3.7BN IN A DAY', 24, 972, 2, GOLD);
}

// ------------------------------------------------------------------- main --

drawPage();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const bytes = encodePNG();
writeFileSync(join(outDir, 'entry.png'), bytes);
if (bytes.length > 1048576) {
  console.error(`picture cap: entry.png is ${bytes.length.toLocaleString('en-US')} bytes (max 1,048,576)`);
} else {
  console.error(`wrote entry.png: ${bytes.length.toLocaleString('en-US')} bytes, ${W}x${H} pixels`);
}
