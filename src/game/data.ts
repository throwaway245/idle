/* ------------------------------------------------------------------
   FROGUE & FORTUNE — data tables
   Frogs vs. insects. A hero frog leads froglet companions summoned on
   a 3x3 slot board against waves of bugs. Distances are in game pixels
   on the 480x270 arena; speeds are pixels per second.
-------------------------------------------------------------------*/

export type ClassId = "warrior" | "archer" | "spearman" | "mage" | "cavalry" | "duelist" | "jester";
export type Rarity = "normal" | "advanced" | "rare" | "legendary" | "prism";
export type Shot = "dart" | "bolt" | "arrow";

/** Combat stats shared by hero frogs and companions. */
export interface BaseDef {
  name: string;
  sprite: string;
  hp: number;
  atk: number;
  range: number;
  cooldown: number;
  speed: number;
  shot: Shot | null;
}

export interface Branch {
  id: string;
  name: string;
  tag: string;
  atk: number;
  hp: number;
  range: number;
  perk: string;
}

export interface ClassDef extends BaseDef {
  id: ClassId;
  symbol: string;
  weight: number;
  blurb: string;
  branches: [Branch, Branch];
}

export const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: "warrior", name: "Squire", sprite: "unit_warrior", symbol: "unit_warrior", weight: 20,
    hp: 120, atk: 15, range: 36, cooldown: 1.0, speed: 30, shot: null,
    blurb: "Front line. A bucket on the head and no fear in the heart.",
    branches: [
      { id: "paladin", name: "Lily Paladin", tag: "Bulwark", atk: 1.25, hp: 1.9, range: 36, perk: "+90% HP. Every third swing heals the weakest ally." },
      { id: "veil", name: "Bog Reaver", tag: "Finisher", atk: 1.95, hp: 1.1, range: 38, perk: "+95% ATK. Strikes twice against bugs below half health." },
    ],
  },
  archer: {
    id: "archer", name: "Dartling", sprite: "unit_archer", symbol: "unit_archer", weight: 20,
    hp: 68, atk: 19, range: 150, cooldown: 1.15, speed: 28, shot: "dart",
    blurb: "Back line. Spits poison darts with steady aim.",
    branches: [
      { id: "deadeye", name: "Deadeye", tag: "Precision", atk: 2.0, hp: 1.15, range: 185, perk: "+100% ATK. One shot in four is a critical for triple damage." },
      { id: "gale", name: "Quickspit", tag: "Tempo", atk: 1.3, hp: 1.25, range: 160, perk: "Attacks twice as fast. Darts pierce to a second bug." },
    ],
  },
  spearman: {
    id: "spearman", name: "Reed Lancer", sprite: "unit_spearman", symbol: "unit_spearman", weight: 20,
    hp: 96, atk: 23, range: 50, cooldown: 1.25, speed: 30, shot: null,
    blurb: "Mid line. A long reed keeps the bugs at leg's length.",
    branches: [
      { id: "lance", name: "Skewer", tag: "Pierce", atk: 1.85, hp: 1.3, range: 62, perk: "+85% ATK. Every thrust also hits a second bug for 60%." },
      { id: "warden", name: "Leaf Warden", tag: "Guard", atk: 1.3, hp: 1.85, range: 52, perk: "+85% HP. Takes 25% less damage while above half health." },
    ],
  },
  mage: {
    id: "mage", name: "Shroom Mage", sprite: "unit_mage", symbol: "unit_mage", weight: 15,
    hp: 60, atk: 30, range: 165, cooldown: 1.7, speed: 26, shot: "bolt",
    blurb: "Back line. Slow to cast, and the swarm regrets it.",
    branches: [
      { id: "hex", name: "Bog Witch", tag: "Chain", atk: 1.75, hp: 1.35, range: 175, perk: "+75% ATK. Spells chain to a second bug for half damage." },
      { id: "arcanist", name: "Spore Sage", tag: "Burst", atk: 2.25, hp: 1.1, range: 185, perk: "+125% ATK. Blasts splash every nearby bug for half damage." },
    ],
  },
  cavalry: {
    id: "cavalry", name: "Snail Rider", sprite: "unit_cavalry", symbol: "unit_cavalry", weight: 15,
    hp: 145, atk: 27, range: 40, cooldown: 1.35, speed: 62, shot: null,
    blurb: "A racing snail and a striped lance. Hits the swarm first.",
    branches: [
      { id: "dread", name: "Shell Charger", tag: "Charge", atk: 1.7, hp: 1.6, range: 42, perk: "First hit each battle deals 220% damage and stuns for 1s." },
      { id: "beast", name: "Slime Trampler", tag: "Sustain", atk: 1.45, hp: 1.95, range: 40, perk: "Heals 18% of damage dealt. Tramples a second bug." },
    ],
  },
  duelist: {
    id: "duelist", name: "Fencer", sprite: "unit_duelist", symbol: "unit_duelist", weight: 10,
    hp: 88, atk: 42, range: 38, cooldown: 0.72, speed: 40, shot: null,
    blurb: "Rare on the board for a reason. Shreds anything in reach.",
    branches: [
      { id: "angel", name: "Sun Fencer", tag: "Radiance", atk: 1.9, hp: 1.5, range: 42, perk: "+90% ATK. Every strike burns for 40% extra damage." },
      { id: "shade", name: "Night Fencer", tag: "Execution", atk: 2.3, hp: 1.15, range: 40, perk: "+130% ATK. Finishes bugs below 15% health instantly." },
    ],
  },
  jester: {
    id: "jester", name: "Jester", sprite: "unit_jester", symbol: "sym_lotus", weight: 0,
    hp: 100, atk: 33, range: 38, cooldown: 0.85, speed: 44, shot: null,
    blurb: "Summoned only by three Lucky Lotuses in a line.",
    branches: [
      { id: "harlequin", name: "Harlequin", tag: "Chaos", atk: 1.8, hp: 1.4, range: 40, perk: "+80% ATK. One hit in five shakes 5 gold out of a bug." },
      { id: "fool", name: "Lucky Fool", tag: "Fortune", atk: 1.35, hp: 1.8, range: 38, perk: "+80% HP. +5% to all rarity rolls for the rest of the run." },
    ],
  },
};

export const CLASS_ORDER: ClassId[] = ["warrior", "archer", "spearman", "mage", "cavalry", "duelist"];

/* ---------------- hero frogs ---------------- */

export interface HeroDef extends BaseDef {
  id: string;
  title: string;
  /** Bog Gems needed to unlock. 0 means available from the start. */
  cost: number;
  hearts: number;
  blurb: string;
  perk: string;
}

export const HEROES: HeroDef[] = [
  {
    id: "knight", name: "Sir Ribbit", title: "Pond Knight", sprite: "hero_knight", cost: 0, hearts: 6,
    hp: 320, atk: 22, range: 40, cooldown: 1.0, speed: 34, shot: null,
    blurb: "Balanced and stubborn. Stands between the swarm and the pond.",
    perk: "Shield Wall: +15% max HP for the hero and every companion.",
  },
  {
    id: "wizard", name: "Wartsworth", title: "Toad Wizard", sprite: "hero_wizard", cost: 40, hearts: 5,
    hp: 210, atk: 30, range: 175, cooldown: 1.5, speed: 26, shot: "bolt",
    blurb: "Fragile, far-reaching, and very lucky.",
    perk: "Lucky Orb: +6% to all rarity rolls. His bolts splash nearby bugs.",
  },
  {
    id: "rogue", name: "Indigo", title: "Dart Rogue", sprite: "hero_rogue", cost: 70, hearts: 5,
    hp: 230, atk: 16, range: 38, cooldown: 0.45, speed: 52, shot: null,
    blurb: "Two daggers, very fast hands.",
    perk: "Sleight of Hand: 2 nudges per wave, and the first spin of every wave is free.",
  },
  {
    id: "bull", name: "Bullford", title: "Bullfrog Brawler", sprite: "hero_bull", cost: 100, hearts: 8,
    hp: 520, atk: 34, range: 40, cooldown: 1.6, speed: 24, shot: null,
    blurb: "Enormous. Slow. Does not fall over.",
    perk: "Thick Skin: 8 hearts. His slams stun bugs for 0.6s.",
  },
  {
    id: "ranger", name: "Fern", title: "Tree Frog Ranger", sprite: "hero_ranger", cost: 140, hearts: 5,
    hp: 220, atk: 24, range: 190, cooldown: 0.9, speed: 34, shot: "arrow",
    blurb: "Sees the whole swamp from the canopy.",
    perk: "Scout: 7 spins per wave. Ranged companions gain +20 range.",
  },
  {
    id: "king", name: "King Croak", title: "Golden Monarch", sprite: "hero_king", cost: 200, hearts: 6,
    hp: 280, atk: 20, range: 42, cooldown: 1.1, speed: 30, shot: null,
    blurb: "Rules the lily pads. Pays well.",
    perk: "Royal Treasury: +200 starting gold, +25% gold from bugs, +1 army slot.",
  },
];

export const heroById = (id: string) => HEROES.find((hero) => hero.id === id) ?? HEROES[0];

/* ---------------- insects ---------------- */

export type BugKind = "ladybug" | "mosquito" | "wasp" | "ant" | "pillbug" | "beetle" | "boss";

export interface BugDef {
  kind: Exclude<BugKind, "boss">;
  name: string;
  sprite: string;
  /** First wave this bug can appear in. */
  from: number;
  weight: number;
  hp: number;
  atk: number;
  range: number;
  speed: number;
  cooldown: number;
  flying: boolean;
  ranged: boolean;
  blurb: string;
}

export const BUGS: BugDef[] = [
  { kind: "ladybug", name: "Ladybug Grunt", sprite: "bug_ladybug", from: 1, weight: 10, hp: 1, atk: 1, range: 36, speed: 24, cooldown: 1.35, flying: false, ranged: false, blurb: "The bulk of every swarm. Round, red, and furious." },
  { kind: "mosquito", name: "Mosquito", sprite: "bug_mosquito", from: 2, weight: 5, hp: 0.55, atk: 0.7, range: 34, speed: 46, cooldown: 0.8, flying: true, ranged: false, blurb: "Fast and frail. Arrives before everything else." },
  { kind: "wasp", name: "Wasp", sprite: "bug_wasp", from: 3, weight: 5, hp: 0.7, atk: 0.8, range: 125, speed: 30, cooldown: 1.3, flying: true, ranged: true, blurb: "Fires stingers from range. Reach it or outshoot it." },
  { kind: "ant", name: "Soldier Ant", sprite: "bug_ant", from: 4, weight: 6, hp: 1.5, atk: 1.1, range: 44, speed: 22, cooldown: 1.35, flying: false, ranged: false, blurb: "Disciplined spear line. Tougher than it looks." },
  { kind: "pillbug", name: "Pill Bug", sprite: "bug_pillbug", from: 6, weight: 4, hp: 2.4, atk: 0.6, range: 34, speed: 14, cooldown: 1.5, flying: false, ranged: false, blurb: "Rolls up into a shield. Soaks hits for the swarm." },
  { kind: "beetle", name: "Rhino Beetle", sprite: "bug_beetle", from: 8, weight: 3, hp: 2.6, atk: 1.8, range: 38, speed: 15, cooldown: 1.5, flying: false, ranged: false, blurb: "A horn with legs. Breaks front lines." },
];

export interface BossDef {
  id: string;
  name: string;
  sprite: string;
  flying: boolean;
  blurb: string;
}

export const BOSSES: Record<string, BossDef> = {
  mantis: { id: "mantis", name: "Mantis Warlord", sprite: "boss_mantis", flying: false, blurb: "Carries the swarm's banner and two scythes." },
  hornet: { id: "hornet", name: "Hornet Queen", sprite: "boss_hornet", flying: true, blurb: "Crowned, armoured, and always angry." },
  stag: { id: "stag", name: "Stag Beetle King", sprite: "boss_stag", flying: false, blurb: "His mandibles have ended many frog legends." },
  moth: { id: "moth", name: "Moth Empress", sprite: "boss_moth", flying: true, blurb: "Her wings watch you back." },
};

/* ---------------- rarities ---------------- */

export const RARITIES: Record<Rarity, { name: string; color: string; mul: number }> = {
  normal: { name: "Normal", color: "#c0cbdc", mul: 1 },
  advanced: { name: "Advanced", color: "#63c74d", mul: 1.55 },
  rare: { name: "Rare", color: "#2ce8f5", mul: 2.4 },
  legendary: { name: "Legendary", color: "#feae34", mul: 4 },
  prism: { name: "Prism", color: "#f6757a", mul: 6.6 },
};

export const RARITY_ORDER: Rarity[] = ["normal", "advanced", "rare", "legendary", "prism"];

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

/** Displayed odds, including the run's rarity bonus, matching rollRarity. */
export function oddsTable(o: Odds, bonus = 0): { rarity: Rarity; chance: number }[] {
  const adv = o.advanced + bonus;
  const rare = o.rare + bonus * 0.55;
  const leg = o.legendary + bonus * 0.12;
  const pri = o.prism + bonus * 0.03;
  return [
    { rarity: "normal", chance: Math.max(0, 100 - adv - rare - leg - pri) },
    { rarity: "advanced", chance: adv },
    { rarity: "rare", chance: rare },
    { rarity: "legendary", chance: leg },
    { rarity: "prism", chance: pri },
  ];
}

/* ---------------- relics (one offered every few spins) ---------------- */

export interface CoreDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  flavor: string;
}

export const CORES: CoreDef[] = [
  { id: "torn-note", name: "Lotus Seed", icon: "icon_star", desc: "Every 6th spin plants a Lucky Lotus in a random cell.", flavor: "Lotuses are wild. So is luck." },
  { id: "coin-sack", name: "Fly Jar", icon: "icon_bag", desc: "Every spin you leave unspent pays 45 gold at wave end.", flavor: "Patience is a currency." },
  { id: "golden-lever", name: "Crossed Reeds", icon: "icon_crossed", desc: "Winning lines that cross each other summon one rarity higher.", flavor: "Two lines, one better frog." },
  { id: "weighted-faces", name: "Loaded Pebble", icon: "icon_originite", desc: "+4% Advanced, +2.2% Rare, +0.5% Legendary on every summon.", flavor: "The board remembers." },
  { id: "blood-ledger", name: "War Journal", icon: "icon_book", desc: "Companions gain +10% ATK and HP for every relic you hold.", flavor: "Every scar gets a page." },
];

/* ---------------- shop items (bought with dew) ---------------- */

export interface ItemDef {
  id: string;
  name: string;
  icon: string;
  cost: number;
  desc: string;
}

export const ITEMS: ItemDef[] = [
  { id: "whetstone", name: "River Whetstone", icon: "icon_swords", cost: 3, desc: "+12% ATK for the hero and every companion." },
  { id: "ironhide", name: "Mud Tonic", icon: "icon_potion", cost: 2, desc: "+15% max HP for the hero and every companion." },
  { id: "longscope", name: "Dragonfly Lens", icon: "icon_full", cost: 3, desc: "+18 range for ranged frogs." },
  { id: "banner", name: "Pond Banner", icon: "icon_flag", cost: 4, desc: "+1 army slot and +8% ATK." },
  { id: "loaded-die", name: "Lucky Clover", icon: "icon_star", cost: 5, desc: "+3% to all rarity rolls this run." },
  { id: "heartstone", name: "Heart Lily", icon: "icon_heart", cost: 2, desc: "Restore 1 heart and raise the maximum by 1." },
  { id: "war-drum", name: "Croak Drum", icon: "icon_skull", cost: 4, desc: "Everyone attacks 12% faster." },
  { id: "spyglass", name: "Coin Purse", icon: "icon_coin", cost: 2, desc: "Gain 60 gold right now." },
];

/* ---------------- arenas ---------------- */

export type ArenaId = "temple" | "burrow" | "hive" | "rotwood";

export interface StageDef {
  id: string;
  name: string;
  map: ArenaId;
  /** Boss ids for waves 10, 20 and 30. */
  bosses: [string, string, string];
  waves: number;
  blurb: string;
}

export const STAGES: StageDef[] = [
  { id: "lilypad-temple", name: "Lilypad Temple", map: "temple", bosses: ["mantis", "hornet", "stag"], waves: 30, blurb: "Home pond. The swarm starts here." },
  { id: "burrow-depths", name: "Burrow Depths", map: "burrow", bosses: ["stag", "moth", "mantis"], waves: 30, blurb: "Old tunnels under the roots." },
  { id: "honeycomb-hive", name: "Honeycomb Hive", map: "hive", bosses: ["hornet", "mantis", "moth"], waves: 30, blurb: "Sticky floors, sharp tenants." },
  { id: "rotwood-hollow", name: "Rotwood Hollow", map: "rotwood", bosses: ["moth", "stag", "hornet"], waves: 30, blurb: "Where the swarm is born." },
];

export function bossOf(stage: StageDef, wave: number): BossDef {
  return BOSSES[stage.bosses[Math.max(0, Math.floor(wave / 10) - 1) % stage.bosses.length]];
}

/* ---------------- research (meta progression, bought with Bog Gems) ---------------- */

export interface ResearchDef {
  id: string;
  name: string;
  cost: number;
  max: number;
  desc: string;
}

export const RESEARCH: ResearchDef[] = [
  { id: "advanced", name: "Better Tadpoles", cost: 4, max: 4, desc: "+3.5% Advanced chance per level." },
  { id: "rare", name: "Rare Spawn", cost: 12, max: 3, desc: "+1.2% Rare chance per level." },
  { id: "legendary", name: "Frog Legends", cost: 40, max: 2, desc: "+0.35% Legendary chance per level." },
  { id: "interest", name: "Fly Savings", cost: 8, max: 3, desc: "+4 gold per 100 held at wave end, per level." },
  { id: "supply", name: "Packed Lunch", cost: 10, max: 3, desc: "+120 starting gold per level." },
  { id: "army", name: "Bigger Pond", cost: 15, max: 2, desc: "+1 army slot per level." },
];

export function oddsFromResearch(r: Record<string, number>): Odds {
  return {
    advanced: 15 + (r.advanced ?? 0) * 3.5,
    rare: 3 + (r.rare ?? 0) * 1.2,
    legendary: 0.1 + (r.legendary ?? 0) * 0.35,
    prism: 0.02,
  };
}

/* ---------------- slot board ---------------- */

export const PAYLINES: [number, number, number][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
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
    // Lotuses are wild: they count as any symbol.
    const plain = vals.filter((v) => v !== "jester");
    if (plain.length > 0 && !plain.every((v) => v === plain[0])) continue;
    out.push({ line, cls: plain.length ? plain[0] : "jester", cells: [...line] });
  }
  return out;
}

export function isJackpot(grid: ClassId[]): boolean {
  const first = grid.find((c) => c !== "jester");
  return grid.every((c) => c === "jester" || c === first);
}

/* ---------------- helpers ---------------- */

export function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 10_000) return (n / 1000).toFixed(1) + "K";
  return Math.floor(n).toString();
}

export type WaveKind = "normal" | "elite" | "boss";

export function waveKind(n: number): WaveKind {
  return n % 10 === 0 ? "boss" : n % 5 === 0 ? "elite" : "normal";
}
