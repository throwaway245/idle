/* ------------------------------------------------------------------
   SLOTBOUND — data tables
   Values follow the published game data: 6 class symbols with their
   per-cell weights (20/20/20/15/15/10), 8 paylines, 6 spins per wave
   at 100 Gold +50 per spin, judgement every 5th wave, boss every 10th.
-------------------------------------------------------------------*/

export type ClassId =
  | "warrior"
  | "archer"
  | "spearman"
  | "mage"
  | "cavalry"
  | "duelist"
  | "jester";

export type Rarity = "normal" | "advanced" | "rare" | "legendary" | "prism";

export interface Branch {
  name: string;
  tag: string;
  atk: number;
  hp: number;
  range: number;
  perk: string;
  color: string;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  unitName: string;
  symbol: string;
  unit: string;
  weight: number;
  hp: number;
  atk: number;
  range: number;
  cooldown: number;
  speed: number;
  ranged: boolean;
  color: string;
  blurb: string;
  branches: [Branch, Branch];
}

export const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: "warrior",
    name: "Warrior",
    unitName: "Warrior",
    symbol: "sym_warrior",
    unit: "unit_warrior",
    weight: 20,
    hp: 120,
    atk: 15,
    range: 20,
    cooldown: 1.0,
    speed: 12,
    ranged: false,
    color: "#B23A2E",
    blurb: "Front line. Holds the wall and refuses to die.",
    branches: [
      {
        name: "Paladin",
        tag: "Holy / Bulwark",
        atk: 1.25,
        hp: 1.9,
        range: 20,
        perk: "+90% max HP, heals the weakest ally for 6 on every third swing.",
        color: "#F2B33D",
      },
      {
        name: "Veil",
        tag: "Shadow / Duelist",
        atk: 1.95,
        hp: 1.1,
        range: 22,
        perk: "+95% ATK, strikes twice against enemies below half health.",
        color: "#7B57C4",
      },
    ],
  },
  archer: {
    id: "archer",
    name: "Archer",
    unitName: "Archer",
    symbol: "sym_archer",
    unit: "unit_archer",
    weight: 20,
    hp: 68,
    atk: 19,
    range: 105,
    cooldown: 1.15,
    speed: 12,
    ranged: true,
    color: "#4E9E6A",
    blurb: "Back line. Steady physical pressure from range.",
    branches: [
      {
        name: "Deadeye",
        tag: "Precision / Volley",
        atk: 2.0,
        hp: 1.15,
        range: 130,
        perk: "+100% ATK, every fourth shot is a critical for triple damage.",
        color: "#6FC7D8",
      },
      {
        name: "Gale",
        tag: "Wind / Tempo",
        atk: 1.3,
        hp: 1.25,
        range: 112,
        perk: "Attack speed doubled, arrows pierce one extra target.",
        color: "#4E9E6A",
      },
    ],
  },
  spearman: {
    id: "spearman",
    name: "Spearman",
    unitName: "Spearman",
    symbol: "sym_spearman",
    unit: "unit_spearman",
    weight: 20,
    hp: 96,
    atk: 23,
    range: 32,
    cooldown: 1.25,
    speed: 13,
    ranged: false,
    color: "#9AA0B0",
    blurb: "Mid line. Pierces the first target and hits the one behind.",
    branches: [
      {
        name: "Lance Master",
        tag: "Charge / Pierce",
        atk: 1.85,
        hp: 1.3,
        range: 40,
        perk: "Attacks pierce the whole column for 60% damage.",
        color: "#E8E8F0",
      },
      {
        name: "Warden",
        tag: "Hold / Guard",
        atk: 1.3,
        hp: 1.85,
        range: 34,
        perk: "+85% HP, gains a 25% damage shield while above half health.",
        color: "#C9B08A",
      },
    ],
  },
  mage: {
    id: "mage",
    name: "Mage",
    unitName: "Mage",
    symbol: "sym_mage",
    unit: "unit_mage",
    weight: 15,
    hp: 60,
    atk: 30,
    range: 118,
    cooldown: 1.7,
    speed: 11,
    ranged: true,
    color: "#7B57C4",
    blurb: "Back line. Slow, expensive, and hits everything nearby.",
    branches: [
      {
        name: "Necro Lord",
        tag: "Death / Summon",
        atk: 1.75,
        hp: 1.35,
        range: 124,
        perk: "Kills raise a 12 HP skeleton that fights for you.",
        color: "#7B57C4",
      },
      {
        name: "Arcanist",
        tag: "Arcane / Burst",
        atk: 2.25,
        hp: 1.1,
        range: 132,
        perk: "+125% ATK, blasts splash for half damage in a small area.",
        color: "#6FC7D8",
      },
    ],
  },
  cavalry: {
    id: "cavalry",
    name: "Cavalry",
    unitName: "Cavalry",
    symbol: "sym_cavalry",
    unit: "unit_cavalry",
    weight: 15,
    hp: 145,
    atk: 27,
    range: 26,
    cooldown: 1.35,
    speed: 30,
    ranged: false,
    color: "#F2B33D",
    blurb: "Charges the back line and soaks an absurd amount.",
    branches: [
      {
        name: "Dread Cavalry",
        tag: "Charge / Fear",
        atk: 1.7,
        hp: 1.6,
        range: 28,
        perk: "First contact deals 220% damage and stuns for 1s.",
        color: "#B23A2E",
      },
      {
        name: "Beast Cavalry",
        tag: "Feral / Sustain",
        atk: 1.45,
        hp: 1.95,
        range: 26,
        perk: "Heals 18% of damage dealt. Tramples two targets per swing.",
        color: "#4E9E6A",
      },
    ],
  },
  duelist: {
    id: "duelist",
    name: "Duelist",
    unitName: "Duelist",
    symbol: "sym_duelist",
    unit: "unit_duelist",
    weight: 10,
    hp: 88,
    atk: 42,
    range: 22,
    cooldown: 0.72,
    speed: 17,
    ranged: false,
    color: "#F2E4C9",
    blurb: "Rare on the reels for a reason. Shreds anything in reach.",
    branches: [
      {
        name: "Angel",
        tag: "Radiance / Judgement",
        atk: 1.9,
        hp: 1.5,
        range: 26,
        perk: "Every strike burns for 40% damage over 2s.",
        color: "#F2B33D",
      },
      {
        name: "Shade",
        tag: "Void / Execution",
        atk: 2.3,
        hp: 1.15,
        range: 24,
        perk: "Executes enemies below 15% health instantly.",
        color: "#7B57C4",
      },
    ],
  },
  jester: {
    id: "jester",
    name: "Jester",
    unitName: "Jester",
    symbol: "sym_joker",
    unit: "unit_jester",
    weight: 0,
    hp: 100,
    atk: 33,
    range: 24,
    cooldown: 0.85,
    speed: 20,
    ranged: false,
    color: "#E2705C",
    blurb: "Summoned only by a line of three Jokers. Counts as every class.",
    branches: [
      {
        name: "Harlequin",
        tag: "Wild / Chaos",
        atk: 1.8,
        hp: 1.4,
        range: 26,
        perk: "Counts as every faction at once for all synergy bonuses.",
        color: "#E2705C",
      },
      {
        name: "Fool",
        tag: "Wild / Fortune",
        atk: 1.35,
        hp: 1.8,
        range: 24,
        perk: "+35% to all rarity rolls for the rest of the run.",
        color: "#6FC7D8",
      },
    ],
  },
};

export const CLASS_ORDER: ClassId[] = [
  "warrior",
  "archer",
  "spearman",
  "mage",
  "cavalry",
  "duelist",
];

/* ---------------- rarities ---------------- */

export const RARITIES: Record<
  Rarity,
  { name: string; color: string; dark: string; mul: number; glow: string }
> = {
  normal: { name: "Normal", color: "#C9B08A", dark: "#8A7355", mul: 1, glow: "#C9B08A" },
  advanced: { name: "Advanced", color: "#4E9E6A", dark: "#2F6B47", mul: 1.55, glow: "#4E9E6A" },
  rare: { name: "Rare", color: "#6FC7D8", dark: "#3A7E8C", mul: 2.4, glow: "#6FC7D8" },
  legendary: { name: "Legendary", color: "#F2B33D", dark: "#8A5F1B", mul: 4, glow: "#F2B33D" },
  prism: { name: "Prism", color: "#F2E4C9", dark: "#B23A2E", mul: 6.6, glow: "#E2705C" },
};

export const RARITY_ORDER: Rarity[] = [
  "normal",
  "advanced",
  "rare",
  "legendary",
  "prism",
];

export interface Odds {
  advanced: number;
  rare: number;
  legendary: number;
  prism: number;
}

export function rollRarity(o: Odds, bonus = 0): Rarity {
  const adv = o.advanced + bonus;
  const rare = o.rare + bonus * 0.55;
  const leg = o.legendary + bonus * 0.12;
  const pri = o.prism + bonus * 0.03;
  const r = Math.random() * 100;
  if (r < pri) return "prism";
  if (r < pri + leg) return "legendary";
  if (r < pri + leg + rare) return "rare";
  if (r < pri + leg + rare + adv) return "advanced";
  return "normal";
}

export function oddsLabel(o: Odds): string[] {
  const leg = o.legendary;
  const pri = o.prism;
  const rare = o.rare;
  const adv = o.advanced;
  const norm = Math.max(0, 100 - (leg + pri + rare + adv));
  return [
    `NORMAL ${norm.toFixed(1)}%`,
    `ADVANCED ${adv.toFixed(1)}%`,
    `RARE ${rare.toFixed(1)}%`,
    `LEGENDARY ${leg.toFixed(2)}%`,
    `PRISM ${pri.toFixed(3)}%`,
  ];
}

/* ---------------- cores ---------------- */

export interface CoreDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  flavor: string;
}

export const CORES: CoreDef[] = [
  {
    id: "torn-note",
    name: "Torn Note",
    icon: "icon_scroll",
    desc: "Every 6th spin forces a Joker into a random cell.",
    flavor: "The ink is still wet. Someone wrote this for you.",
  },
  {
    id: "coin-sack",
    name: "Coin Sack",
    icon: "icon_coin",
    desc: "Every spin you do not spend pays 45 Gold at wave end.",
    flavor: "Patience is a currency.",
  },
  {
    id: "golden-lever",
    name: "Golden Lever",
    icon: "icon_spark",
    desc: "Lines that intersect on the grid upgrade every unit they summon by one rarity.",
    flavor: "Pull it like you mean it.",
  },
  {
    id: "weighted-faces",
    name: "Weighted Faces",
    icon: "icon_gem",
    desc: "+4% to Advanced, +2.2% to Rare, +0.5% to Legendary on every summon.",
    flavor: "The reels remember.",
  },
  {
    id: "blood-ledger",
    name: "Blood Ledger",
    icon: "icon_skull",
    desc: "Every unit you own gains +10% ATK and +10% HP.",
    flavor: "Debts compound.",
  },
];

/* ---------------- items ---------------- */

export interface ItemDef {
  id: string;
  name: string;
  icon: string;
  cost: number;
  desc: string;
}

export const ITEMS: ItemDef[] = [
  { id: "whetstone", name: "Whetstone", icon: "icon_crossed", cost: 3, desc: "+12% ATK for every unit on the field." },
  { id: "ironhide", name: "Ironhide Oil", icon: "icon_potion", cost: 2, desc: "+15% max HP for every unit on the field." },
  { id: "longscope", name: "Longscope", icon: "icon_spark", cost: 3, desc: "+18 range for ranged units." },
  { id: "banner", name: "War Banner", icon: "icon_flag", cost: 4, desc: "+1 unit slot and +8% ATK to the whole army." },
  { id: "loaded-die", name: "Loaded Die", icon: "icon_gem", cost: 5, desc: "+3% to all rarity rolls for the rest of the run." },
  { id: "heartstone", name: "Heartstone", icon: "icon_heart", cost: 2, desc: "Restore 1 gate life and increase the maximum by 1." },
  { id: "war-drum", name: "War Drum", icon: "icon_skull", cost: 4, desc: "Attack speed +12% for the whole army." },
  { id: "spyglass", name: "Spyglass", icon: "icon_scroll", cost: 2, desc: "Gain 60 Gold immediately." },
];

/* ---------------- stages ---------------- */

export interface StageDef {
  id: string;
  name: string;
  map: "forest" | "cave" | "astral" | "canyon" | "ruins" | "space";
  bosses: [string, string, string];
  waves: number;
}

export const STAGES: StageDef[] = [
  { id: "open-forest", name: "Open Forest", map: "forest", bosses: ["Grimwolf", "Howl", "Orc Arch Shaman"], waves: 30 },
  { id: "deep-cave", name: "Deep Cave", map: "cave", bosses: ["Beholder", "Venom Maw", "Cave Basilisk"], waves: 30 },
  { id: "wasteland", name: "Wasteland", map: "canyon", bosses: ["Dunefang", "Bloodtail", "Wasteland Piper"], waves: 30 },
  { id: "lost-ruins", name: "Lost Ruins", map: "ruins", bosses: ["Dragonkin Shaman", "Spine Tyrant", "Razorscale"], waves: 30 },
  { id: "crimson-hell", name: "Crimson Hell", map: "astral", bosses: ["Dark Lord", "Skeleton Dragon", "Doom Dragon"], waves: 30 },
  { id: "split-space", name: "Split Space", map: "space", bosses: ["Twin Star Lords", "Star Judge", "Cosmic Sovereign"], waves: 30 },
];

export function bossName(stage: StageDef, wave: number) {
  return stage.bosses[Math.max(0, Math.floor(wave / 10) - 1) % stage.bosses.length];
}

/* ---------------- research (meta progression) ---------------- */

export interface ResearchDef {
  id: string;
  name: string;
  cost: number;
  max: number;
  desc: string;
}

export const RESEARCH: ResearchDef[] = [
  { id: "advanced", name: "Advanced Unlock", cost: 4, max: 4, desc: "+3.5% Advanced chance per level." },
  { id: "rare", name: "Rare Unlock", cost: 12, max: 3, desc: "+1.2% Rare chance per level." },
  { id: "legendary", name: "Legendary Unlock", cost: 40, max: 2, desc: "+0.35% Legendary chance per level." },
  { id: "interest", name: "Compound Interest", cost: 8, max: 3, desc: "+4 Gold interest per 100 held, per level." },
  { id: "supply", name: "Starting Supply", cost: 10, max: 3, desc: "+120 starting Gold per level." },
  { id: "army", name: "Field Command", cost: 15, max: 2, desc: "+1 army slot per level." },
];

export function oddsFromResearch(r: Record<string, number>): Odds {
  return {
    advanced: 15 + (r.advanced ?? 0) * 3.5,
    rare: 3 + (r.rare ?? 0) * 1.2,
    legendary: 0.1 + (r.legendary ?? 0) * 0.35,
    prism: 0.02,
  };
}

/* ---------------- slot machine ---------------- */

export const PAYLINES: [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function rollSymbol(): ClassId {
  const total = CLASS_ORDER.reduce((s, c) => s + CLASSES[c].weight, 0);
  let r = Math.random() * total;
  for (const c of CLASS_ORDER) {
    r -= CLASSES[c].weight;
    if (r <= 0) return c;
  }
  return "warrior";
}

export interface LineResult {
  line: [number, number, number];
  cls: ClassId;
  cells: number[];
}

export function evalLines(grid: ClassId[]): LineResult[] {
  const out: LineResult[] = [];
  for (const line of PAYLINES) {
    const vals = line.map((i) => grid[i]);
    // Jokers are wild: they count as any symbol
    const nonJoker = vals.filter((v) => v !== "jester");
    if (nonJoker.length > 0 && !nonJoker.every((v) => v === nonJoker[0])) continue;
    const cls: ClassId = nonJoker.length ? nonJoker[0] : "jester";
    out.push({ line, cls, cells: [...line] });
  }
  return out;
}

export function isJackpot(grid: ClassId[]): boolean {
  const first = grid.find((c) => c !== "jester");
  return grid.every((c) => c === "jester" || c === first);
}

export function countSymbol(grid: ClassId[], cls: ClassId): number {
  return grid.filter((c) => c === cls).length;
}

/* ---------------- misc helpers ---------------- */

export function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 10_000) return (n / 1000).toFixed(1) + "K";
  return Math.floor(n).toString();
}

export function waveLabel(n: number): { text: string; kind: "normal" | "judgement" | "boss" } {
  if (n % 10 === 0) return { text: "BOSS WAVE", kind: "boss" };
  if (n % 5 === 0) return { text: "JUDGEMENT WAVE", kind: "judgement" };
  return { text: `WAVE ${n}`, kind: "normal" };
}
