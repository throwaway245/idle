/* ------------------------------------------------------------------
   SLOTBOUND — pixel art sprite system
   Every visual asset in the game is drawn here as palette-mapped pixel
   data and blitted to canvas at integer scale. No raster art is used
   for sprites, icons or the battlefield.
-------------------------------------------------------------------*/

export const PALETTE: Record<string, string> = {
  k: "#14100E", // ink keyline
  K: "#2B2320", // dark grey-brown
  w: "#F2E4C9", // parchment / steel light
  s: "#C9B08A", // sand
  d: "#9AA0B0", // steel mid
  e: "#E8E8F0", // steel bright
  m: "#4A3B33", // stone
  M: "#241C19", // dark stone
  r: "#B23A2E", // crimson
  R: "#7A241C", // dark crimson
  o: "#E2705C", // light crimson
  y: "#F2B33D", // gold
  Y: "#8A5F1B", // dark gold
  g: "#4E9E6A", // jade
  G: "#2F6B47", // dark jade
  b: "#6FC7D8", // ice
  B: "#3A7E8C", // dark ice
  v: "#7B57C4", // arcane violet
  V: "#4A3480", // dark violet
  f: "#8A6A4A", // leather
  F: "#5A4028", // dark leather
  p: "#F0C0A8", // skin
  P: "#C08060", // skin shadow
  t: "#3A2A22", // dark wood
};

export type SpriteDef = string[];

const S: Record<string, SpriteDef> = {
  /* ================= SLOT SYMBOLS (16x16) ================= */

  // shield — Warrior
  sym_warrior: [
    "................",
    "..kkkkkkkkkkkk..",
    "..kyyyyyyyyyyk..",
    "..kyrrrrrrrryk..",
    "..kyrrryyrrryk..",
    "..kyrrryyrrryk..",
    "..kyrrryyrrryk..",
    "..kyrrryyrrryk..",
    "..kyrrrrrrrryk..",
    "..kyrrrrrrrryk..",
    "...kyrrrrrryk...",
    "....kyrrrryk....",
    ".....kyrryk.....",
    "......kyk.......",
    "................",
    "................",
  ],

  // bow + nocked arrow — Archer
  sym_archer: [
    "................",
    "................",
    "........ff...w..",
    "......ff....w...",
    ".....ff.....w...",
    "....ff......w...",
    "....ff......w...",
    "...ff.......w...",
    "yykffffffffkw...",
    "...ff.......w...",
    "....ff......w...",
    "....ff......w...",
    ".....ff.....w...",
    "......ff....w...",
    "........ff...w..",
    "................",
  ],

  // spear — Spearman
  sym_spearman: [
    "................",
    "...........yy...",
    "..........yyyy..",
    ".........kyyyyk.",
    "........kyyk....",
    ".......kffk.....",
    "......kffk......",
    ".....kffk.......",
    "....kffk........",
    "...kffk.........",
    "..kffk..........",
    ".kffk...........",
    "kkfk............",
    "kyk.............",
    "kk..............",
    "................",
  ],

  // wizard hat — Mage
  sym_mage: [
    "................",
    ".......yy.......",
    "......vyyv......",
    "......vvvv......",
    ".....vvvvvv.....",
    "....vvvyyvvv....",
    "...vvvvvvvvvv...",
    "..vvvvvvvvvvvv..",
    ".kyyyyyyyyyyyyk.",
    "kkVVVVVVVVVVVVkk",
    ".kVVVVVVVVVVVVk.",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
    "................",
  ],

  // horse head — Cavalry
  sym_cavalry: [
    "................",
    "....kfk..kfk....",
    "....kkkkkkkk....",
    "...kkffffkkkr...",
    "..kffffffffkkr..",
    "..kffkfffffkkr..",
    "..kffffffffkkr..",
    ".kffffffffffkkr.",
    ".kffffffffffkr..",
    "kkffffffffffk...",
    "kffffkfffffk....",
    "kkffffkkkkkk....",
    "..kkkk..........",
    "................",
    "................",
    "................",
  ],

  // crown — Duelist
  sym_duelist: [
    "................",
    "yy.....yy.....yy",
    "yyyy...yyyy...yy",
    "yyyy...yyyy...yy",
    "yyyyy.yyyyy.yyyy",
    "yyyyyyyyyyyyyyyy",
    "kyyyyyyyyyyyyyyk",
    "kyyryybyyvyyryyk",
    "kyyyyyyyyyyyyyyk",
    "kkkkkkkkkkkkkkkk",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],

  // jester face — Joker
  sym_joker: [
    "................",
    "..yy...yy...yy..",
    ".yyyy.yyyy.yyyy.",
    "yyyyyyyyyyyyyyyy",
    ".kyyyyyyyyyyyyk.",
    ".kppppppppppppk.",
    ".kppkkppppkkppk.",
    ".kppkkppppkkppk.",
    ".kppppppppppppk.",
    ".kppkkkkkkkkppk.",
    ".kppppppppppppk.",
    "..kppppppppppk..",
    "...kkkkkkkkkk...",
    "................",
    "................",
    "................",
  ],

  /* ================= BATTLEFIELD UNITS (16x20) ================= */

  unit_warrior: [
    "................",
    ".....kkkkk......",
    "....kkeeeekk....",
    "....keeeeeek....",
    "....kekkkeek....",
    "....keeeeeek....",
    ".....kppppk.....",
    "...kkkrrrrkkk...",
    ".ekkeerrrreekk..",
    ".ekkeerrrreekk..",
    ".ekkkerrreekkk..",
    ".ek..errree..k..",
    ".....errree.....",
    ".....errree.....",
    ".....kkrrkk.....",
    ".....kffkffk....",
    ".....kffkffk....",
    ".....kffkffk....",
    "....kkkkkkkkk...",
    "................",
  ],

  unit_archer: [
    "................",
    ".....kkkkk......",
    "....kkggggkk....",
    "....kggggggk....",
    "....kgkkkggk....",
    "....kggggggk....",
    ".....kppppk.....",
    "...kkkggggkkk...",
    ".fkkkggggggkkk..",
    ".fkkkggggggkk...",
    ".fkkkggggggkk...",
    ".fk..ggggg..kk..",
    ".....gggggg.....",
    ".....ffffkk.....",
    ".....ffffkk.....",
    ".....kffkffk....",
    ".....kffkffk....",
    ".....kffkffk....",
    "....kkkkkkkkk...",
    "................",
  ],

  unit_spearman: [
    "................",
    "..y...kkkkk.....",
    "..y..kkddddkk...",
    "..y..kddddddk...",
    "..y..kdkkkddk...",
    "..y..kddddddk...",
    "..y...kppppk....",
    "..y.kkkrrrrkkk..",
    "..ykkddrrrrddkk.",
    "..ykkddrrrrddk..",
    "..ykkddrrrrddk..",
    "..yk..drrrrd.k..",
    "..y...drrrrd....",
    "......drrrrd....",
    "......kkrrkk....",
    "......kffkffk...",
    "......kffkffk...",
    "......kffkffk...",
    ".....kkkkkkkkk..",
    "................",
  ],

  unit_mage: [
    "................",
    ".......yy.......",
    "......vyyv......",
    ".....vvvvvv.....",
    "....vvvvvvvv....",
    "...vvvvvvvvvv...",
    "..vvvvvvvvvvvv..",
    "..kyyyyyyyyyyk..",
    "..kkppppppppkk..",
    ".kkkppkkkkppkkk.",
    ".bkkkppppppkkkb.",
    ".bk..vvvvvv..k..",
    ".b....vvvvvv....",
    "......vvvvvv....",
    "......vvvvvv....",
    "......kVVkVVk...",
    "......kVVkVVk...",
    "......kVVkVVk...",
    ".....kkkkkkkkk..",
    "................",
  ],

  unit_cavalry: [
    "................",
    "...kkkk.........",
    "..kkffffkk......",
    ".kffffffffk.kr..",
    ".kffkfffffk.kr..",
    ".kffffffffk.kr..",
    "kkffffffffffkr..",
    "kkffffkkkkkkk...",
    "kffkkkkyyyykk...",
    "kkkkkeeyyyyekk..",
    ".fkkeeyyyyyekk..",
    ".fkkeeyyyyyek...",
    ".fk..eyyyye.....",
    ".....eyyyye.....",
    ".....kkyykk.....",
    ".....kffkffk....",
    "....kffkkffk....",
    "....kffkkffk....",
    "...kkkkkkkkkk...",
    "................",
  ],

    unit_duelist: [
    "................",
    ".....kkkkk......",
    "....kkwwwwkk....",
    "....kwwwwwwk....",
    "....kwkkkwwk....",
    "....kwwwwwwk....",
    ".....kppppk.....",
    "...kkkyyyykkk...",
    "ykkkeeyyyyekkk..",
    ".kkkeeyyyyekk...",
    ".kkkeeyyyyekk...",
    ".kk..eyyyye.kk..",
    ".....eyyyye.....",
    ".....eyyyye.....",
    ".....kkyykk.....",
    ".....kwKkwKk....",
    ".....kwKkwKk....",
    ".....kwKkwKk....",
    "....kkkkkkkkk...",
    "................",
  ],

  unit_jester: [
    "................",
    "..yy...yy...yy..",
    ".yyyy.yyyy.yyyy.",
    "yyyyyyyyyyyyyyyy",
    ".kyyyyyyyyyyyyk.",
    ".kppppppppppppk.",
    ".kppkkppppkkppk.",
    "..kppkkkkkkppk..",
    "..kkppppppppkk..",
    ".rkkkppppppkkk..",
    ".rkkkkgggggkk...",
    ".gkk..vvvvv..k..",
    ".g....vvvvvv....",
    "......rrrrrr....",
    "......yyyyyy....",
    "......krkgrk....",
    "......krkgrk....",
    "......krkgrk....",
    ".....kkkkkkkkk..",
    "................",
  ],

  /* ================= ENEMIES ================= */

  enemy_slime: [
    "................",
    "................",
    "................",
    "................",
    ".....kkkkkk.....",
    "...kkggggggkk...",
    "..kggggggggggk..",
    "..kggkkgggkggk..",
    ".kgggggggggggggk",
    ".kggggggggggggk.",
    "kgggggggggggggk.",
    "kgggggggggggggk.",
    "kkkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
  ],

  enemy_bat: [
    "................",
    "................",
    "..k..........k..",
    ".kkk..kkkk..kkk.",
    "kkkkkkkkkkkkkkkk",
    "kbbkkkkkkkkkkbbk",
    "kbbbkkrkkkrkkbbk",
    ".kkkkkkkkkkkkkk.",
    "..kkkkkkkkkkkk..",
    "...kkkkrkkkk....",
    "....kkkkkkk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],

  enemy_skeleton: [
    "................",
    ".....kkkkk......",
    "....kkwwwwkk....",
    "....kwwwwwwk....",
    "....kwkkkwwk....",
    "....kwwkkwwk....",
    "....kwwwwwwk....",
    ".....kwwwwk.....",
    "...kkkkkkkkkk...",
    "..kkwwkwwkwwkk..",
    "..kw..www..wkk..",
    "..kw..www..wk...",
    "..k...www...k...",
    "......www.......",
    "......kwk.......",
    ".....kwkwk......",
    ".....kwkwk......",
    "....kkwkwkk.....",
    "................",
    "................",
  ],

  enemy_brute: [
    "................",
    "....kk....kk....",
    "...krrk..krrk...",
    "...krrkkkkrrk...",
    "..kkrrrrrrrrkk..",
    "..krrkkkkkkrrk..",
    "..krrryyyyrrrk..",
    ".krrrryyyyrrrrk.",
    ".krrrrrrrrrrrrk.",
    "kkrrrrrrrrrrrrkk",
    "krkkrrrrrrrrkkk.",
    "krkkrrrrrrrrkk..",
    "kk..krrrrrrk....",
    "....krrrrrrk....",
    "....krrrrrrk....",
    "....kkrrrrkk....",
    "....kFFkkFFk....",
    "....kFFkkFFk....",
    "...kkkkkkkkkk...",
    "................",
  ],

  enemy_boss: [
    "................",
    "..y..........y..",
    "..yyk......kyy..",
    "..kyyk....kyyk..",
    "...kyykkkkyyk...",
    "...kkrrrrrrkk...",
    "..krrkkkkkkrrk..",
    "..krrryyyyrrrk..",
    ".krrrryyyyrrrrk.",
    ".krrrooooooorrk.",
    "krrrrooooooorrrk",
    "krkkroooooookkkk",
    "krkkroooooookk.k",
    "kk..roooooor....",
    "....roooooor....",
    "....rrrrrrrr....",
    "....rrrrrrrr....",
    "....kkrrrrkk....",
    "....kFFkkFFk....",
    "....kFFkkFFk....",
    "...kkkkkkkkkk...",
    "................",
    "................",
    "................",
  ],

  /* ================= SMALL ICONS ================= */

  icon_coin: [
    "................",
    "....kkkkkk......",
    "..kkyyyyyykk....",
    ".kyykkkkkkyyk...",
    ".kyykyyyykyyk...",
    "kyykyyyyyykyyk..",
    "kyykyyYYyykyyk..",
    "kyykyyYYyykyyk..",
    "kyykyyyyyykyyk..",
    ".kyykyyyykyyk...",
    ".kyykkkkkkyyk...",
    "..kkyyyyyykk....",
    "....kkkkkk......",
    "................",
    "................",
    "................",
  ],

  icon_gem: [
    "................",
    "....kkkkkk......",
    "..kkbbbbbbkk....",
    ".kbbbbbbbbbbk...",
    ".kbbwwbbbbbbk...",
    "kbbbbbbbbbbbbk..",
    "kbbbbBBBBbbbbk..",
    "kbbbBBBBBBbbbk..",
    ".kbbBBBBBBbbk...",
    ".kbbBBBBBBbbk...",
    "..kkBBBBBBkk....",
    "....kkkkkk......",
    "................",
    "................",
    "................",
    "................",
  ],

  icon_heart: [
    "................",
    "................",
    "..kkk....kkk....",
    ".kooookkkoook...",
    "koooooooooooook.",
    "koooooooooooook.",
    "koooooooooooook.",
    ".kooooooooooook.",
    "..kooooooooook..",
    "...koooooooook..",
    "....koooooook...",
    ".....koooook....",
    "......kook......",
    ".......k........",
    "................",
    "................",
  ],

  icon_star: [
    "................",
    ".......k........",
    "......kyk.......",
    "......kyk.......",
    ".....kyyyk......",
    "kkkkkyyyyykkkkk.",
    ".kyyyyyyyyyyyk..",
    "..kyyyyyyyyyk...",
    "...kyyyyyyyk....",
    "...kyyyyyyyk....",
    "..kyykkkkyyk....",
    "..kyyk..kyyk....",
    "..kkk....kkk....",
    "................",
    "................",
    "................",
  ],

  icon_scroll: [
    "................",
    "..kkkkkkkkkkk...",
    "..kwwwwwwwwwkk..",
    "..kwwwwwwwwwwk..",
    "..kwkkkkkkkwwk..",
    "..kwwwwwwwwwwk..",
    "..kwkkkkkkkwwk..",
    "..kwwwwwwwwwwk..",
    "..kwkkkkkkwwwk..",
    "..kwwwwwwwwwwk..",
    "..kwwwwwwwwwkk..",
    "..kkkkkkkkkkk...",
    "................",
    "................",
    "................",
    "................",
  ],

  icon_skull: [
    "................",
    "....kkkkkk......",
    "..kkwwwwwwkk....",
    ".kwwwwwwwwwwk...",
    ".kwwkkwwkkwwk...",
    ".kwwkkwwkkwwk...",
    ".kwwwwwwwwwwk...",
    ".kwwwkkkkwwwk...",
    "..kwwkwwkwwk....",
    "...kkwwwwkk.....",
    "....kwwwwk......",
    "....kkkkkk......",
    "................",
    "................",
    "................",
    "................",
  ],

  icon_spark: [
    "................",
    ".......y........",
    "......yyy.......",
    "......yyy.......",
    "....yyyyyyy.....",
    "....yyyyyyy.....",
    "...yyy...yyy....",
    "yyy.yyy.yyy.yyy.",
    "...yyy...yyy....",
    "....yyyyyyy.....",
    "....yyyyyyy.....",
    "......yyy.......",
    "......yyy.......",
    ".......y........",
    "................",
    "................",
  ],
};

/* ------------------------------------------------------------------ */
/* digit font for damage numbers (3x5)                                */
/* ------------------------------------------------------------------ */
export const DIGITS: Record<string, string[]> = {
  "0": ["xxx", "x.x", "x.x", "x.x", "xxx"],
  "1": [".x.", "xx.", ".x.", ".x.", "xxx"],
  "2": ["xxx", "..x", "xxx", "x..", "xxx"],
  "3": ["xxx", "..x", "xxx", "..x", "xxx"],
  "4": ["x.x", "x.x", "xxx", "..x", "..x"],
  "5": ["xxx", "x..", "xxx", "..x", "xxx"],
  "6": ["xxx", "x..", "xxx", "x.x", "xxx"],
  "7": ["xxx", "..x", "..x", "..x", "..x"],
  "8": ["xxx", "x.x", "xxx", "x.x", "xxx"],
  "9": ["xxx", "x.x", "xxx", "..x", "xxx"],
  "-": ["...", "...", "xxx", "...", "..."],
  K: ["x.x", "x.x", "xx.", "x.x", "x.x"],
  "+": ["...", ".x.", "xxx", ".x.", "..."],
  "!": [".x.", ".x.", ".x.", "...", ".x."],
  "%": ["x.x", "..x", ".x.", "x..", "x.x"],
  " ": ["...", "...", "...", "...", "..."],
  A: ["xxx", "x.x", "xxx", "x.x", "x.x"],
  B: ["xx.", "x.x", "xx.", "x.x", "xx."],
  C: ["xxx", "x..", "x..", "x..", "xxx"],
  D: ["xx.", "x.x", "x.x", "x.x", "xx."],
  E: ["xxx", "x..", "xxx", "x..", "xxx"],
  G: ["xxx", "x..", "x.x", "x.x", "xxx"],
  I: ["xxx", ".x.", ".x.", ".x.", "xxx"],
  J: ["..x", "..x", "..x", "x.x", "xxx"],
  L: ["x..", "x..", "x..", "x..", "xxx"],
  M: ["x.x", "xxx", "xxx", "x.x", "x.x"],
  N: ["x.x", "xx.", "x.x", "x.x", "x.x"],
  O: ["xxx", "x.x", "x.x", "x.x", "xxx"],
  P: ["xxx", "x.x", "xxx", "x..", "x.."],
  R: ["xxx", "x.x", "xxx", "xx.", "x.x"],
  S: ["xxx", "x..", "xxx", "..x", "xxx"],
  T: ["xxx", ".x.", ".x.", ".x.", ".x."],
  U: ["x.x", "x.x", "x.x", "x.x", "xxx"],
  V: ["x.x", "x.x", "x.x", "x.x", ".x."],
  W: ["x.x", "x.x", "x.x", "xxx", "x.x"],
  X: ["x.x", "x.x", ".x.", "x.x", "x.x"],
  Y: ["x.x", "x.x", ".x.", ".x.", ".x."],
};

/* ------------------------------------------------------------------ */
/* rendering                                                            */
/* ------------------------------------------------------------------ */
const cache = new Map<string, HTMLCanvasElement>();

function normalize(rows: string[]): { rows: string[]; w: number; h: number } {
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return { rows: rows.map((r) => r.padEnd(w, ".")), w, h: rows.length };
}

export function getSprite(name: string): HTMLCanvasElement {
  const hit = cache.get(name);
  if (hit) return hit;
  const def = S[name] ?? S.icon_spark;
  const { rows, w, h } = normalize(def);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === "." || ch === undefined) continue;
      const col = PALETTE[ch] ?? "#ff00ff";
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  cache.set(name, c);
  return c;
}

export function spriteSize(name: string): { w: number; h: number } {
  const def = S[name] ?? S.icon_spark;
  const { w, h } = normalize(def);
  return { w, h };
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  opts: { flip?: boolean; tint?: string; alpha?: number } = {},
) {
  const img = getSprite(name);
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.flip) {
    ctx.translate(px + img.width, py);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
  } else {
    ctx.drawImage(img, px, py);
  }
  if (opts.tint) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = opts.tint;
    if (opts.flip) {
      ctx.fillRect(-img.width, 0, img.width, img.height);
    } else {
      ctx.fillRect(px, py, img.width, img.height);
    }
  }
  ctx.restore();
}

export function drawNumber(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  outline = true,
) {
  const chars = text.split("");
  const cw = 3 * scale + scale;
  const total = chars.length * cw - scale;
  let cx = Math.round(x - total / 2);
  const cy = Math.round(y);
  for (const ch of chars) {
    const glyph = DIGITS[ch];
    if (!glyph) {
      cx += cw;
      continue;
    }
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        if (glyph[gy][gx] !== "x") continue;
        if (outline) {
          ctx.fillStyle = "#14100E";
          ctx.fillRect(cx + gx * scale - scale, cy + gy * scale - scale, scale * 3, scale * 3);
        }
      }
    }
    cx += cw;
  }
  cx = Math.round(x - total / 2);
  for (const ch of chars) {
    const glyph = DIGITS[ch];
    if (!glyph) {
      cx += cw;
      continue;
    }
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        if (glyph[gy][gx] !== "x") continue;
        ctx.fillStyle = color;
        ctx.fillRect(cx + gx * scale, cy + gy * scale, scale, scale);
      }
    }
    cx += cw;
  }
}

/* a tiny helper: draw a hard-edged pixel bar (hp etc.) */
export function drawBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  fill: string,
  back = "#14100E",
) {
  ctx.fillStyle = back;
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, Math.round((w - 2) * Math.max(0, Math.min(1, ratio))));
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, fw, h - 2);
}
