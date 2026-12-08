export type SymbolId = "shield" | "bow" | "spear" | "hat" | "horse" | "sword" | "joker";
export type BaseClassId = "warrior" | "archer" | "spearman" | "mage" | "cavalry" | "duelist" | "jester";
export type Rarity = "normal" | "advanced" | "rare" | "prism";
export type Faction = "empire" | "forest" | "holy" | "outlaw" | "tribe" | "arcane";
export type Role = "melee" | "ranged" | "healer" | "cavalry";
export type Difficulty = "easy" | "normal" | "hard";

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  aspd: number; // attacks per second
  range: number; // px
  speed: number; // px per second
  crit: number; // 0..1
}

export interface ClassDef {
  id: string;
  name: string;
  base: BaseClassId;
  tier: 1 | 2 | 3;
  role: Role;
  faction: Faction;
  stats: Stats;
  promotions?: [string, string];
  ability: string;
  abilityId: AbilityId;
  sprite: string; // sprite key
  palette?: Record<string, string>;
}

export type AbilityId =
  | "none"
  | "shieldwall" // periodic damage shield
  | "pierce" // ignore part of DEF
  | "splash" // area damage
  | "heal" // heals allies
  | "charge" // bonus damage on first hit of a target
  | "crit" // high crit
  | "chaos" // random multiplier
  | "multishot" // hits 2 targets
  | "lifesteal"
  | "frenzy" // attack speed ramps as hp drops
  | "thorns"
  | "burn"
  | "stun";

export interface Trait {
  id: string;
  name: string;
  desc: string;
  hp?: number;
  atk?: number;
  def?: number;
  aspd?: number;
  crit?: number;
  speed?: number;
}

export interface UnitInstance {
  uid: number;
  classId: string;
  level: number;
  rarity: Rarity;
  x: number;
  y: number;
  imprints: Partial<Record<BaseClassId, number>>; // imprint level per source class
  traits: string[];
  kills: number;
  damage: number;
  pendingPromotion: boolean;
}

export interface CoreDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  rarity: "common" | "rare" | "epic";
}

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  icon: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  sprite: string;
  palette?: Record<string, string>;
  scale: number;
  role: "melee" | "ranged" | "healer" | "sniper";
  stats: Stats;
  gold: number;
  boss?: boolean;
  elite?: boolean;
}

export interface StageDef {
  id: string;
  name: string;
  subtitle: string;
  bg: "forest" | "cave" | "hell";
  enemies: string[]; // regular pool
  elite: string;
  boss: string;
  tint: string;
  waveMult: number;
}

export interface WaveResult {
  won: boolean;
  kills: number;
  gold: number;
  unitStats: Record<number, { kills: number; damage: number }>;
}

export interface Line {
  index: number;
  cells: [number, number][]; // [row, col]
}

export type Grid = SymbolId[][]; // [row][col]

export interface MetaState {
  originite: number;
  upgrades: Record<string, number>;
  clears: Record<string, boolean>; // `${stage}:${difficulty}`
  bestWave: Record<string, number>;
  totalRuns: number;
}
