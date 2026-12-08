// Frogue & Fortune art pipeline.
//
// Turns the source paintings in project/source_art into game-ready pixel art:
//   * every asset lands on the same 480x270 pixel grid (1 art pixel = 1 game pixel)
//   * every asset is snapped to one shared 32-colour palette, no dithering, no anti-aliasing
//   * every sprite gets a 1px outline ring that is lighter on top and darker underneath
//   * every sprite gets a second "squash" frame for frame-by-frame idle animation
//
// Requires ImageMagick (`convert`) for decoding/encoding only. Run: node scripts/build_art.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SRC = "project/source_art";
const OUT = "src/assets/art";
const PREVIEW = process.env.ART_PREVIEW || "";
const GAME_W = 480;
const GAME_H = 270;

// Shared palette (Endesga 32). All game art and UI colours come from here.
const HEX = "be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 ff0044 68386c b55088 f6757a e8b796 c28569".split(" ");
const PAL = HEX.map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const idx = (hex) => HEX.indexOf(hex);
const OUTLINE_TOP = idx("3a4466");
const OUTLINE_SIDE = idx("262b44");
const OUTLINE_BOTTOM = idx("181425");
const DARK = new Set([idx("181425"), idx("262b44"), idx("3e2731")]);

const cache = new Map();
function quant(r, g, b) {
  const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  let best = cache.get(key);
  if (best !== undefined) return best;
  let bestD = Infinity;
  for (let i = 0; i < PAL.length; i++) {
    const [pr, pg, pb] = PAL[i];
    const rm = (r + pr) / 2;
    const dr = r - pr, dg = g - pg, db = b - pb;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bestD) { bestD = d; best = i; }
  }
  cache.set(key, best);
  return best;
}

function load(path) {
  const [w, h] = execFileSync("convert", [path, "-format", "%w %h", "info:"]).toString().trim().split(" ").map(Number);
  const data = execFileSync("convert", [path, "-depth", "8", "rgba:-"], { maxBuffer: 1 << 30 });
  return { w, h, data };
}

function save(path, w, h, rgba, format = "PNG32") {
  execFileSync("convert", ["-size", `${w}x${h}`, "-depth", "8", "rgba:-", "-strip", "-define", "png:compression-level=9", `${format}:${path}`], { input: Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength) });
}

/* ---------------- backdrops ---------------- */

function pixelate(name, out) {
  const img = load(`${SRC}/${name}.png`);
  const rgba = new Uint8Array(GAME_W * GAME_H * 4);
  const votes = new Float32Array(PAL.length);
  for (let ty = 0; ty < GAME_H; ty++) {
    const y0 = Math.floor((ty * img.h) / GAME_H), y1 = Math.max(y0 + 1, Math.floor(((ty + 1) * img.h) / GAME_H));
    for (let tx = 0; tx < GAME_W; tx++) {
      const x0 = Math.floor((tx * img.w) / GAME_W), x1 = Math.max(x0 + 1, Math.floor(((tx + 1) * img.w) / GAME_W));
      votes.fill(0);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = (y * img.w + x) * 4;
        votes[quant(img.data[i], img.data[i + 1], img.data[i + 2])]++;
      }
      let best = 0;
      for (let i = 1; i < votes.length; i++) if (votes[i] > votes[best]) best = i;
      const o = (ty * GAME_W + tx) * 4;
      rgba[o] = PAL[best][0]; rgba[o + 1] = PAL[best][1]; rgba[o + 2] = PAL[best][2]; rgba[o + 3] = 255;
    }
  }
  save(`${OUT}/${out}.png`, GAME_W, GAME_H, rgba, "PNG8");
  return rgba;
}

/* ---------------- sprite sheets ---------------- */

const isKey = (r, g, b) => r > 150 && b > 150 && g < 110 && Math.abs(r - b) < 80;

function slice(sheet, names, scale, floodOnly = []) {
  const img = load(`${SRC}/${sheet}.png`);
  const { w, h, data } = img;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = isKey(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) ? 0 : 1;

  // Background reachable from the border (used for sprites whose own colours are close to the key).
  const outside = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const seed = (p) => { if (!mask[p] && !outside[p]) { outside[p] = 1; stack[sp++] = p; } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (sp) {
    const p = stack[--sp];
    const x = p % w, y = (p - x) / w;
    if (x > 0) seed(p - 1);
    if (x < w - 1) seed(p + 1);
    if (y > 0) seed(p - w);
    if (y < h - 1) seed(p + w);
  }

  // Connected components of the opaque mask.
  const labels = new Int32Array(w * h);
  const comps = [];
  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || labels[start]) continue;
    const id = comps.length + 1;
    const c = { ids: new Set([id]), x0: w, y0: h, x1: 0, y1: 0, n: 0 };
    sp = 0; stack[sp++] = start; labels[start] = id;
    while (sp) {
      const p = stack[--sp];
      const x = p % w, y = (p - x) / w;
      c.n++;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (mask[q] && !labels[q]) { labels[q] = id; stack[sp++] = q; }
      }
    }
    comps.push(c);
  }
  // The largest blobs are the sprites; loose bits (sparkles, antennae) join their nearest sprite.
  const bySize = [...comps].sort((a, b) => b.n - a.n);
  const big = bySize.slice(0, names.length);
  for (const s of bySize.slice(names.length)) {
    if (s.n < 30) continue;
    let near = null, nearD = s.n >= 3000 ? Infinity : 90;
    for (const b of big) {
      const d = Math.max(0, b.x0 - s.x1, s.x0 - b.x1, b.y0 - s.y1, s.y0 - b.y1);
      if (d < nearD) { nearD = d; near = b; }
    }
    if (!near) continue;
    for (const id of s.ids) near.ids.add(id);
    near.x0 = Math.min(near.x0, s.x0); near.x1 = Math.max(near.x1, s.x1);
    near.y0 = Math.min(near.y0, s.y0); near.y1 = Math.max(near.y1, s.y1);
  }
  big.sort((a, b) => {
    const ra = (a.y0 + a.y1) / 2 < h / 2 ? 0 : 1, rb = (b.y0 + b.y1) / 2 < h / 2 ? 0 : 1;
    return ra - rb || a.x0 + a.x1 - b.x0 - b.x1;
  });
  if (big.length !== names.length) throw new Error(`${sheet}: expected ${names.length} sprites, found ${big.length}`);

  const block = 1 / scale;
  const votes = new Float32Array(PAL.length);
  return big.map((c, n) => {
    const flood = floodOnly.includes(names[n]);
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
    const tw = Math.ceil(bw * scale), th = Math.ceil(bh * scale);
    const left = c.x0 - (tw * block - bw) / 2, bottom = c.y1 + 1;
    const px = new Uint8Array(tw * th);
    for (let ty = 0; ty < th; ty++) {
      const y0 = Math.round(bottom - (th - ty) * block), y1 = Math.round(bottom - (th - ty - 1) * block);
      for (let tx = 0; tx < tw; tx++) {
        const x0 = Math.round(left + tx * block), x1 = Math.round(left + (tx + 1) * block);
        votes.fill(0);
        let opaque = 0;
        for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
          const p = y * w + x;
          const mine = flood ? !outside[p] && x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1 : mask[p] && c.ids.has(labels[p]);
          if (!mine) continue;
          opaque++;
          const q = quant(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]);
          votes[q] += DARK.has(q) ? 1.35 : 1;
        }
        if (opaque / ((y1 - y0) * (x1 - x0)) < 0.4) continue;
        let best = 0;
        for (let i = 1; i < votes.length; i++) if (votes[i] > votes[best]) best = i;
        px[ty * tw + tx] = best + 1;
      }
    }
    return { name: names[n], w: tw, h: th, px };
  });
}

/** Remove one row near the middle so the upper body sinks a pixel: the idle "breath" frame. */
function squash(s) {
  const px = new Uint8Array(s.px.length);
  const row = Math.round(s.h * 0.55);
  for (let y = 0; y < s.h; y++) {
    const from = y > row ? y : y - 1;
    if (from < 0) continue;
    px.set(s.px.subarray(from * s.w, (from + 1) * s.w), y * s.w);
  }
  return { ...s, name: `${s.name}_b`, px };
}

/** Outline ring: lighter above the silhouette, darker beneath it. */
function ring(s) {
  const w = s.w + 2, h = s.h + 2;
  const px = new Uint8Array(w * h);
  const at = (x, y) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? 0 : s.px[y * s.w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x - 1, sy = y - 1;
    const own = at(sx, sy);
    if (own) { px[y * w + x] = own; continue; }
    if (at(sx, sy + 1)) px[y * w + x] = OUTLINE_TOP + 1;
    else if (at(sx, sy - 1)) px[y * w + x] = OUTLINE_BOTTOM + 1;
    else if (at(sx - 1, sy) || at(sx + 1, sy)) px[y * w + x] = OUTLINE_SIDE + 1;
  }
  return { ...s, w, h, px };
}

/** Trim empty rows from the top only, so both animation frames keep the same feet and centre. */
function trimTop(s) {
  let top = 0;
  while (top < s.h - 1 && s.px.subarray(top * s.w, (top + 1) * s.w).every((v) => !v)) top++;
  return { ...s, h: s.h - top, px: s.px.slice(top * s.w) };
}

const DEW = ["124e89", "0099db", "2ce8f5", "ffffff"];
const RAMPS = { icon_spark: DEW, icon_gem: DEW, icon_originite: ["68386c", "b55088", "f6757a", "ffffff"] };

// Flat recolours for icons that were drawn dark-on-light, and ranked ramps (darkest to lightest) for coin and heart.
const SOLID = { icon_gear: "ffffff", icon_reroll: "ffffff", icon_swords: "c0cbdc" };
const RANK = { icon_coin: ["f77622", "feae34", "fee761"], icon_heart: ["a22633", "e43b44", "f6757a"] };

function legacyIcons() {
  const img = load(`${SRC}/legacy_icons.png`);
  const rects = JSON.parse(readFileSync(`${SRC}/legacy_icons.json`, "utf8"));
  return Object.entries(rects).filter(([name]) => name.startsWith("icon_")).map(([name, [x, y, w, h]]) => {
    const px = new Uint8Array(w * h);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const i = ((y + yy) * img.w + x + xx) * 4;
      if (img.data[i + 3] > 127) px[yy * w + xx] = quant(img.data[i], img.data[i + 1], img.data[i + 2]) + 1;
    }
    // The currency icons get their own ramps so dew reads blue and Bog Gems read pink.
    const ramp = RAMPS[name];
    if (ramp) for (let i = 0; i < px.length; i++) {
      if (!px[i]) continue;
      const [r, g, b] = PAL[px[i] - 1];
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      if (lum >= 60) px[i] = idx(ramp[lum < 110 ? 0 : lum < 160 ? 1 : lum < 215 ? 2 : 3]) + 1;
    }
    if (SOLID[name]) for (let i = 0; i < px.length; i++) if (px[i]) px[i] = idx(SOLID[name]) + 1;
    const rank = RANK[name];
    if (rank) {
      const lum = (v) => 0.3 * PAL[v - 1][0] + 0.59 * PAL[v - 1][1] + 0.11 * PAL[v - 1][2];
      const lightestFirst = [...new Set(px)].filter((v) => v && lum(v) >= 60).sort((a, b) => lum(b) - lum(a));
      const map = new Map(lightestFirst.map((v, k) => [v, idx(rank[Math.max(0, rank.length - 1 - k)]) + 1]));
      for (let i = 0; i < px.length; i++) if (map.has(px[i])) px[i] = map.get(px[i]);
    }
    return ring({ name, w, h, px });
  });
}

/* ---------------- build ---------------- */

mkdirSync(OUT, { recursive: true });
for (const name of ["temple", "burrow", "hive", "rotwood"]) pixelate(`arena_${name}`, `arena_${name}`);
pixelate("title", "title");

const sheets = [
  ...slice("sheet_heroes", ["hero_knight", "hero_wizard", "hero_rogue", "hero_bull", "hero_ranger", "hero_king"], 0.113),
  ...slice("sheet_companions", ["unit_warrior", "unit_archer", "unit_spearman", "unit_mage", "unit_cavalry", "unit_duelist", "unit_jester", "sym_lotus"], 0.085),
  ...slice("sheet_bugs", ["bug_ladybug", "bug_wasp", "bug_ant", "bug_beetle", "bug_mosquito", "bug_pillbug"], 0.08),
  ...slice("sheet_bosses", ["boss_hornet", "boss_mantis", "boss_stag", "boss_moth"], 0.14, ["boss_moth"]),
];
const sprites = [];
for (const s of sheets) {
  sprites.push(trimTop(ring(s)));
  if (s.name !== "sym_lotus") sprites.push(trimTop(ring(squash(s))));
}
sprites.push(...legacyIcons());

const ATLAS_W = 512;
const rects = {};
let x = 0, y = 0, rowH = 0;
for (const s of [...sprites].sort((a, b) => b.h - a.h)) {
  if (x + s.w > ATLAS_W) { x = 0; y += rowH + 1; rowH = 0; }
  rects[s.name] = [x, y, s.w, s.h];
  s.at = [x, y];
  x += s.w + 1;
  rowH = Math.max(rowH, s.h);
}
const ATLAS_H = y + rowH;
const atlas = new Uint8Array(ATLAS_W * ATLAS_H * 4);
for (const s of sprites) for (let yy = 0; yy < s.h; yy++) for (let xx = 0; xx < s.w; xx++) {
  const v = s.px[yy * s.w + xx];
  if (!v) continue;
  const o = ((s.at[1] + yy) * ATLAS_W + s.at[0] + xx) * 4;
  atlas[o] = PAL[v - 1][0]; atlas[o + 1] = PAL[v - 1][1]; atlas[o + 2] = PAL[v - 1][2]; atlas[o + 3] = 255;
}
save(`${OUT}/sprites.png`, ATLAS_W, ATLAS_H, atlas);
writeFileSync(`${OUT}/sprites.json`, JSON.stringify({ _size: [ATLAS_W, ATLAS_H], ...rects }, null, 1).replace(/\n\s+(?=[\d\]])/g, " ") + "\n");

// Favicon: the squire froglet on a 32x32 tile.
const face = sprites.find((s) => s.name === "unit_warrior");
const icon = new Uint8Array(32 * 32 * 4);
const ox = Math.floor((32 - face.w) / 2), oy = Math.floor((32 - face.h) / 2);
for (let yy = 0; yy < face.h; yy++) for (let xx = 0; xx < face.w; xx++) {
  const v = face.px[yy * face.w + xx];
  if (!v || ox + xx < 0 || oy + yy < 0 || ox + xx >= 32 || oy + yy >= 32) continue;
  const o = ((oy + yy) * 32 + ox + xx) * 4;
  icon[o] = PAL[v - 1][0]; icon[o + 1] = PAL[v - 1][1]; icon[o + 2] = PAL[v - 1][2]; icon[o + 3] = 255;
}
save(`${OUT}/favicon.png`, 32, 32, icon);

console.log(`atlas ${ATLAS_W}x${ATLAS_H}, ${sprites.length} sprites`);
for (const s of sprites) if (!s.name.endsWith("_b") && !s.name.startsWith("icon_")) console.log(` ${s.name} ${s.w}x${s.h}`);

if (PREVIEW) {
  mkdirSync(PREVIEW, { recursive: true });
  execFileSync("convert", [`${OUT}/sprites.png`, "-background", "#8b9bb4", "-flatten", "-filter", "point", "-resize", "300%", `${PREVIEW}/atlas.png`]);
  for (const name of ["arena_temple", "arena_burrow", "arena_hive", "arena_rotwood", "title"]) {
    execFileSync("convert", [`${OUT}/${name}.png`, "-filter", "point", "-resize", "200%", `${PREVIEW}/${name}.png`]);
  }
}
