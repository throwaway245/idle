import { CLASSES, IMPRINT_MAX, RARITY_MULT, TRAITS, tierClasses } from "./data";
import type { BaseClassId, ClassDef, Faction, Rarity, Stats, UnitInstance } from "./types";

export interface StatContext {
  items: string[];
  cores: string[];
  units: UnitInstance[];
}

export interface FullStats extends Stats {
  critDmg: number;
  lifesteal: number;
  thorns: number;
  regen: number;
  pierce: number;
  splash: number;
  multishot: number;
  stunChance: number;
  burn: number;
  frenzy: boolean;
  chaosMax: number;
  shieldwall: boolean;
  charge: number;
  slow: boolean;
  barrier: number;
}

export const LEVEL_HP = 0.09;
export const LEVEL_ATK = 0.09;

export function nextPromotionLevel(unit: UnitInstance): number | null {
  const cls = CLASSES[unit.classId];
  if (cls.tier === 1) return 5;
  if (cls.tier === 2) return 12;
  return null;
}

export function canPromote(unit: UnitInstance): boolean {
  const n = nextPromotionLevel(unit);
  return n !== null && unit.level >= n && !!CLASSES[unit.classId].promotions;
}

/** Faction synergy levels: count distinct promoted classes per faction. */
export function factionLevels(units: UnitInstance[]): Record<Faction, number> {
  const sets: Record<Faction, Set<string>> = { empire: new Set(), forest: new Set(), holy: new Set(), outlaw: new Set(), tribe: new Set(), arcane: new Set() };
  for (const u of units) {
    const c = CLASSES[u.classId];
    if (c.tier >= 2 || u.rarity === "prism") sets[c.faction].add(c.id);
  }
  const out = {} as Record<Faction, number>;
  (Object.keys(sets) as Faction[]).forEach((f) => {
    const n = sets[f].size;
    out[f] = n >= 4 ? 3 : n >= 3 ? 2 : n >= 2 ? 1 : 0;
  });
  return out;
}

export function computeStats(unit: UnitInstance, ctx: StatContext): FullStats {
  const cls = CLASSES[unit.classId];
  const b = cls.stats;
  const lvl = unit.level;
  const rm = RARITY_MULT[unit.rarity];
  let hpM = 1, atkM = 1, defA = 0, aspdM = 1, critA = 0, spdM = 1, rangeA = 0;
  for (const t of unit.traits) {
    const tr = TRAITS[t];
    if (!tr) continue;
    hpM += tr.hp ?? 0;
    atkM += tr.atk ?? 0;
    defA += tr.def ?? 0;
    aspdM += tr.aspd ?? 0;
    critA += tr.crit ?? 0;
    spdM += tr.speed ?? 0;
  }
  // imprints
  const imp = unit.imprints;
  defA += (imp.warrior ?? 0) * 4;
  aspdM += (imp.archer ?? 0) * 0.06;
  atkM += (imp.spearman ?? 0) * 0.06;
  atkM += (imp.mage ?? 0) * 0.04;
  rangeA += (imp.mage ?? 0) * 8;
  spdM += (imp.cavalry ?? 0) * 0.08;
  atkM += (imp.cavalry ?? 0) * 0.03;
  critA += (imp.duelist ?? 0) * 0.04;

  // items
  const it = ctx.items;
  const has = (id: string) => it.includes(id);
  if (has("whetstone")) atkM += 0.1;
  if (has("oakshield")) defA += 6;
  if (has("stew")) hpM += 0.15;
  if (has("boots")) aspdM += 0.1;
  if (has("standard")) atkM += 0.02 * ctx.units.length;
  if (has("lens") && (cls.role === "ranged" || cls.role === "healer")) rangeA += 30;
  if (has("drum")) {
    spdM += 0.15;
    if (cls.role === "cavalry") atkM += 0.25;
  }
  // cores
  if (ctx.cores.includes("tempered")) {
    atkM += 0.1;
    hpM += 0.1;
  }
  // factions
  const fl = factionLevels(ctx.units)[cls.faction];
  if (fl > 0) {
    if (cls.faction === "empire") defA += 6 * fl;
    if (cls.faction === "forest") aspdM += 0.1 * fl;
    if (cls.faction === "outlaw") critA += 0.08 * fl;
    if (cls.faction === "tribe") atkM += 0.1 * fl;
    if (cls.faction === "arcane") {
      atkM += 0.1 * fl;
      rangeA += 10 * fl;
    }
  }
  const regen = (has("herb") ? 0.015 : 0) + (cls.faction === "holy" ? 0.01 * fl : 0);

  const lvlHp = 1 + LEVEL_HP * (lvl - 1);
  const lvlAtk = 1 + LEVEL_ATK * (lvl - 1);
  const a = cls.abilityId;
  const critDmg = (a === "crit" ? (cls.tier === 3 ? 3 : 2.5) : 1.5) + (has("anvil") ? 0.5 : 0);

  return {
    hp: Math.round(b.hp * lvlHp * rm * hpM),
    atk: Math.round(b.atk * lvlAtk * rm * atkM),
    def: Math.round(b.def + lvl * 0.6 + defA),
    aspd: +(b.aspd * aspdM).toFixed(2),
    range: Math.round(b.range + rangeA),
    speed: Math.round(b.speed * spdM),
    crit: Math.min(0.95, +(b.crit + critA).toFixed(2)),
    critDmg,
    lifesteal: (a === "lifesteal" ? (cls.tier === 3 ? 0.35 : 0.25) : 0) + (has("bloodvial") ? 0.08 : 0),
    thorns: (a === "thorns" ? 0.3 : 0) + (has("thornmail") && cls.role !== "ranged" && cls.role !== "healer" ? 0.15 : 0),
    regen,
    pierce: a === "pierce" ? (cls.tier === 1 ? 0.25 : cls.tier === 2 ? 0.4 : 0.6) : 0,
    splash: (a === "splash" ? (cls.tier === 1 ? 40 : cls.tier === 2 ? 55 : 75) : 0) || (has("fireoil") && cls.role === "ranged" ? 30 : 0),
    multishot: a === "multishot" ? (cls.tier === 3 ? 3 : 2) : 1,
    stunChance: a === "stun" ? 0.25 : 0,
    burn: a === "burn" ? 0.25 : 0,
    frenzy: a === "frenzy",
    chaosMax: a === "chaos" ? (cls.tier === 1 ? 3 : cls.tier === 2 ? 4 : 5) : 0,
    shieldwall: a === "shieldwall",
    charge: a === "charge" ? (cls.id === "templar" ? 3 : 2) : 0,
    slow: has("frost"),
    barrier: has("barrier") ? 4 : 0,
  };
}

export function powerScore(unit: UnitInstance, ctx: StatContext): number {
  const s = computeStats(unit, ctx);
  return Math.round(s.hp / 10 + s.atk * s.aspd * (1 + s.crit) * 2 + s.def * 2);
}

export const FORMATION_SLOTS: [number, number][] = [
  [330, 300], [330, 370], [330, 440],
  [250, 300], [250, 370], [250, 440],
  [170, 300], [170, 370], [170, 440],
  [90, 300], [90, 370], [90, 440],
  [300, 335], [220, 335], [140, 335], [300, 405], [220, 405], [140, 405],
];

export function findFreeSlot(units: UnitInstance[]): [number, number] {
  for (const [x, y] of FORMATION_SLOTS) {
    if (!units.some((u) => Math.hypot(u.x - x, u.y - y) < 28)) return [x, y];
  }
  return [100 + Math.random() * 250, 300 + Math.random() * 140];
}

const TRAIT_POOL = ["sturdy", "fierce", "armored", "nimble", "keen", "swift", "giant", "glass", "veteran", "frail", "clumsy"];

export function rollTraits(rng: () => number = Math.random): string[] {
  const n = rng() < 0.6 ? 1 : 2;
  const out: string[] = [];
  const pool = [...TRAIT_POOL];
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(rng() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function rollRarity(odds: { advanced: number; rare: number; prism: number }, rng: () => number = Math.random): Rarity {
  const r = rng();
  if (r < odds.prism) return "prism";
  if (r < odds.prism + odds.rare) return "rare";
  if (r < odds.prism + odds.rare + odds.advanced) return "advanced";
  return "normal";
}

export function classForSpawn(base: BaseClassId, rarity: Rarity, rng: () => number = Math.random): { cls: ClassDef; level: number } {
  if (rarity === "normal") return { cls: CLASSES[base], level: 1 };
  if (rarity === "advanced") {
    const opts = tierClasses(base, 2);
    return { cls: opts[Math.floor(rng() * opts.length)], level: 5 };
  }
  const opts = tierClasses(base, 3);
  return { cls: opts[Math.floor(rng() * opts.length)], level: rarity === "prism" ? 16 : 12 };
}

export function makeUnit(uid: number, base: BaseClassId, rarity: Rarity, units: UnitInstance[], rng: () => number = Math.random): UnitInstance {
  const { cls, level } = classForSpawn(base, rarity, rng);
  const [x, y] = findFreeSlot(units);
  return {
    uid,
    classId: cls.id,
    level,
    rarity,
    x,
    y,
    imprints: {},
    traits: rollTraits(rng),
    kills: 0,
    damage: 0,
    pendingPromotion: false,
  };
}

export function absorbInto(target: UnitInstance, source: UnitInstance, extraLevels: number): UnitInstance {
  const srcBase = CLASSES[source.classId].base;
  const imprints = { ...target.imprints };
  imprints[srcBase] = Math.min(IMPRINT_MAX, (imprints[srcBase] ?? 0) + 1);
  // prism absorption carries weight
  const gained = source.level + extraLevels + (source.rarity === "prism" ? 3 : 0);
  return { ...target, level: target.level + gained, imprints };
}

export function absorbPreview(target: UnitInstance, source: UnitInstance, extraLevels: number): { levels: number; imprint: BaseClassId; imprintLevel: number } {
  const srcBase = CLASSES[source.classId].base;
  return {
    levels: source.level + extraLevels + (source.rarity === "prism" ? 3 : 0),
    imprint: srcBase,
    imprintLevel: Math.min(IMPRINT_MAX, (target.imprints[srcBase] ?? 0) + 1),
  };
}
