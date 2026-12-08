import type {
  BaseClassId,
  ClassDef,
  CoreDef,
  Difficulty,
  EnemyDef,
  Faction,
  ItemDef,
  Rarity,
  StageDef,
  Stats,
  SymbolId,
  Trait,
} from "./types";

const S = (hp: number, atk: number, def: number, aspd: number, range: number, speed: number, crit: number): Stats => ({
  hp,
  atk,
  def,
  aspd,
  range,
  speed,
  crit,
});

export const SYMBOLS: SymbolId[] = ["shield", "bow", "spear", "hat", "horse", "sword", "joker"];
export const SYMBOL_TO_CLASS: Record<SymbolId, BaseClassId> = {
  shield: "warrior",
  bow: "archer",
  spear: "spearman",
  hat: "mage",
  horse: "cavalry",
  sword: "duelist",
  joker: "jester",
};
export const SYMBOL_NAMES: Record<SymbolId, string> = {
  shield: "Shield",
  bow: "Bow",
  spear: "Spear",
  hat: "Hat",
  horse: "Horse",
  sword: "Sword",
  joker: "Joker",
};
export const SYMBOL_COLORS: Record<SymbolId, string> = {
  shield: "#4f8ef7",
  bow: "#5ad46a",
  spear: "#c9c9d6",
  hat: "#b26cf5",
  horse: "#f0a24a",
  sword: "#ff6b6b",
  joker: "#ffd93d",
};

export const FACTION_NAMES: Record<Faction, string> = {
  empire: "Empire",
  forest: "Forest",
  holy: "Holy",
  outlaw: "Outlaw",
  tribe: "Tribe",
  arcane: "Arcane",
};
export const FACTION_COLORS: Record<Faction, string> = {
  empire: "#5b8def",
  forest: "#4ec46a",
  holy: "#ffe28a",
  outlaw: "#ff7a7a",
  tribe: "#e0924a",
  arcane: "#c084fc",
};
export const FACTION_BONUS: Record<Faction, string> = {
  empire: "+6 DEF per tier",
  forest: "+10% ASPD per tier",
  holy: "+1% HP regen per tier",
  outlaw: "+8% Crit per tier",
  tribe: "+10% ATK per tier",
  arcane: "+10% ATK & range per tier",
};

export const RARITY_NAMES: Record<Rarity, string> = { normal: "Normal", advanced: "Advanced", rare: "Rare", prism: "Prism" };
export const RARITY_COLORS: Record<Rarity, string> = { normal: "#b8c0cc", advanced: "#4fd1ff", rare: "#c084fc", prism: "#ffd166" };
export const RARITY_MULT: Record<Rarity, number> = { normal: 1, advanced: 1.15, rare: 1.3, prism: 1.9 };

export const PROMOTE_LEVELS = [5, 12];

// ---------- CLASSES ----------
const C = (
  id: string,
  name: string,
  base: BaseClassId,
  tier: 1 | 2 | 3,
  role: ClassDef["role"],
  faction: Faction,
  stats: Stats,
  abilityId: ClassDef["abilityId"],
  ability: string,
  sprite: string,
  palette?: Record<string, string>,
  promotions?: [string, string]
): ClassDef => ({ id, name, base, tier, role, faction, stats, abilityId, ability, sprite, palette, promotions });

export const CLASSES: Record<string, ClassDef> = {};
const add = (c: ClassDef) => (CLASSES[c.id] = c);

// Warrior line
add(C("warrior", "Warrior", "warrior", 1, "melee", "empire", S(330, 22, 16, 1.0, 36, 55, 0.05), "none", "Sturdy frontline fighter.", "warrior", undefined, ["soldier", "guardian"]));
add(C("soldier", "Soldier", "warrior", 2, "melee", "empire", S(520, 40, 22, 1.1, 38, 60, 0.08), "frenzy", "Frenzy: attacks faster as HP drops.", "warrior", { A: "#8a94a8", B: "#c0392b", C: "#2c3e50" }, ["general", "berserker"]));
add(C("guardian", "Guardian", "warrior", 2, "melee", "empire", S(680, 32, 32, 0.9, 38, 50, 0.05), "shieldwall", "Shieldwall: gains a damage shield every 6s.", "warrior", { A: "#6f9ad1", B: "#f1c40f", C: "#1f3a5f" }, ["paladin", "bulwark"]));
add(C("general", "General", "warrior", 3, "melee", "empire", S(950, 78, 36, 1.2, 40, 62, 0.12), "shieldwall", "Shieldwall + inspiring presence.", "warrior", { A: "#d4af37", B: "#8e2d2d", C: "#3b1f1f", H: "#ffd166" }));
add(C("berserker", "Berserker", "warrior", 3, "melee", "tribe", S(820, 96, 20, 1.4, 40, 70, 0.2), "frenzy", "Frenzy: huge attack speed at low HP.", "warrior", { A: "#b03a2e", B: "#2c2c2c", C: "#5c2a1a", H: "#ff8c42" }));
add(C("paladin", "Paladin", "warrior", 3, "melee", "holy", S(1150, 62, 40, 0.9, 40, 52, 0.08), "lifesteal", "Holy strikes heal the Paladin.", "warrior", { A: "#f5f0d6", B: "#d4af37", C: "#3a5fa0", H: "#fff3b0" }));
add(C("bulwark", "Bulwark", "warrior", 3, "melee", "empire", S(1500, 46, 60, 0.8, 40, 45, 0.05), "thorns", "Thorns: reflects damage to attackers.", "warrior", { A: "#4a5568", B: "#2d3748", C: "#1a202c", H: "#a0aec0" }));

// Archer line
add(C("archer", "Archer", "archer", 1, "ranged", "forest", S(170, 26, 6, 1.3, 250, 50, 0.1), "none", "Quick ranged attacks.", "archer", undefined, ["crossbowman", "ranger"]));
add(C("crossbowman", "Crossbowman", "archer", 2, "ranged", "empire", S(260, 52, 10, 0.9, 260, 50, 0.12), "pierce", "Pierce: ignores 40% of enemy DEF.", "archer", { A: "#8a94a8", C: "#2c3e50", H: "#4a5568" }, ["longbowman", "sharpshooter"]));
add(C("ranger", "Ranger", "archer", 2, "ranged", "forest", S(240, 36, 8, 1.6, 240, 60, 0.15), "multishot", "Multishot: each volley hits 2 enemies.", "archer", { A: "#3f7a3a", C: "#1e4620", H: "#2f5d2a" }, ["hawkeye", "shadowbow"]));
add(C("longbowman", "Longbowman", "archer", 3, "ranged", "empire", S(400, 110, 14, 0.9, 340, 50, 0.15), "pierce", "Pierce: ignores 60% DEF, long range.", "archer", { A: "#d4af37", C: "#1f3a5f", H: "#2c3e50" }));
add(C("sharpshooter", "Sharpshooter", "archer", 3, "ranged", "outlaw", S(360, 95, 12, 1.1, 300, 50, 0.45), "crit", "Deadly crits deal 2.5x damage.", "archer", { A: "#5a3e2b", C: "#2b1d14", H: "#7f1d1d" }));
add(C("hawkeye", "Hawkeye", "archer", 3, "ranged", "forest", S(380, 72, 12, 1.9, 270, 60, 0.2), "multishot", "Multishot: hits 3 enemies per volley.", "archer", { A: "#6abf69", C: "#1e4620", H: "#a7f3d0" }));
add(C("shadowbow", "Shadowbow", "archer", 3, "ranged", "outlaw", S(340, 84, 10, 1.5, 260, 70, 0.25), "stun", "Shots have 25% chance to stun.", "archer", { A: "#3b2a4a", C: "#1a1026", H: "#7c3aed" }));

// Spearman line
add(C("spearman", "Spearman", "spearman", 1, "melee", "empire", S(250, 25, 12, 0.9, 80, 55, 0.05), "pierce", "Pierce: ignores 25% enemy DEF.", "spearman", undefined, ["lancer", "halberdier"]));
add(C("lancer", "Lancer", "spearman", 2, "melee", "empire", S(400, 50, 16, 1.0, 85, 65, 0.1), "pierce", "Pierce: ignores 40% enemy DEF.", "spearman", { A: "#6f9ad1", C: "#1f3a5f", H: "#f1c40f" }, ["dragoon", "phalanx"]));
add(C("halberdier", "Halberdier", "spearman", 2, "melee", "tribe", S(460, 44, 20, 0.85, 90, 55, 0.08), "splash", "Sweep: hits all enemies near the target.", "spearman", { A: "#7a5230", C: "#3b2a1a", H: "#c0392b" }, ["sentinel", "warlord"]));
add(C("dragoon", "Dragoon", "spearman", 3, "melee", "empire", S(700, 105, 24, 1.1, 90, 90, 0.15), "charge", "Charge: first strike on a target deals 2x.", "spearman", { A: "#d4af37", C: "#1f3a5f", H: "#ff6b6b" }));
add(C("phalanx", "Phalanx", "spearman", 3, "melee", "empire", S(950, 70, 42, 0.9, 90, 50, 0.08), "shieldwall", "Shieldwall: periodic damage shield.", "spearman", { A: "#4a5568", C: "#1a202c", H: "#a0aec0" }));
add(C("sentinel", "Sentinel", "spearman", 3, "melee", "holy", S(900, 78, 36, 0.9, 95, 55, 0.1), "thorns", "Thorns + sweeping strikes.", "spearman", { A: "#f5f0d6", C: "#3a5fa0", H: "#d4af37" }));
add(C("warlord", "Warlord", "spearman", 3, "melee", "tribe", S(820, 118, 26, 1.0, 95, 60, 0.18), "frenzy", "Frenzy: attack speed rises as HP falls.", "spearman", { A: "#b03a2e", C: "#2c2c2c", H: "#ff8c42" }));

// Mage line
add(C("mage", "Mage", "mage", 1, "ranged", "arcane", S(150, 34, 4, 0.7, 230, 45, 0.05), "splash", "Fireball: splash damage.", "mage", undefined, ["sorcerer", "cleric"]));
add(C("sorcerer", "Sorcerer", "mage", 2, "ranged", "arcane", S(230, 66, 6, 0.75, 240, 45, 0.1), "splash", "Big fireballs with wider splash.", "mage", { A: "#7c3aed", C: "#3b0764", H: "#a78bfa" }, ["archmage", "pyromancer"]));
add(C("cleric", "Cleric", "mage", 2, "healer", "holy", S(280, 30, 10, 0.9, 220, 45, 0.05), "heal", "Heals the most wounded ally.", "mage", { A: "#f5f0d6", C: "#e2c275", H: "#fff3b0" }, ["highpriest", "oracle"]));
add(C("archmage", "Archmage", "mage", 3, "ranged", "arcane", S(380, 140, 10, 0.8, 260, 45, 0.15), "splash", "Massive splash explosions.", "mage", { A: "#4c1d95", C: "#1e1b4b", H: "#f0abfc" }));
add(C("pyromancer", "Pyromancer", "mage", 3, "ranged", "arcane", S(360, 120, 8, 0.9, 250, 45, 0.12), "burn", "Burn: targets take damage over time.", "mage", { A: "#dc2626", C: "#431407", H: "#fb923c" }));
add(C("highpriest", "High Priest", "mage", 3, "healer", "holy", S(480, 50, 14, 1.0, 240, 45, 0.05), "heal", "Powerful healing light.", "mage", { A: "#fffbe6", C: "#d4af37", H: "#ffe28a" }));
add(C("oracle", "Oracle", "mage", 3, "ranged", "holy", S(420, 95, 12, 0.8, 250, 45, 0.1), "stun", "Bolts of judgement stun enemies.", "mage", { A: "#67e8f9", C: "#155e75", H: "#ecfeff" }));

// Cavalry line
add(C("cavalry", "Cavalry", "cavalry", 1, "cavalry", "empire", S(290, 30, 12, 0.9, 42, 130, 0.08), "charge", "Charge: first strike on a target deals 2x.", "cavalry", undefined, ["heavycav", "raider"]));
add(C("heavycav", "Heavy Cavalry", "cavalry", 2, "cavalry", "empire", S(560, 52, 24, 0.85, 44, 120, 0.1), "charge", "Armored charge, 2x first strike.", "cavalry", { A: "#8a94a8", B: "#2c3e50", C: "#c0392b", M: "#5b4636" }, ["commander", "templar"]));
add(C("raider", "Raider", "cavalry", 2, "cavalry", "outlaw", S(420, 60, 14, 1.2, 44, 150, 0.2), "lifesteal", "Lifesteal: heals for 25% of damage dealt.", "cavalry", { A: "#7a5230", B: "#3b2a1a", C: "#1f2937", M: "#2b2b2b" }, ["outrider", "nomad"]));
add(C("commander", "Knight Commander", "cavalry", 3, "cavalry", "empire", S(1000, 100, 34, 0.9, 46, 125, 0.15), "shieldwall", "Shieldwall + charging strikes.", "cavalry", { A: "#d4af37", B: "#1f3a5f", C: "#8e2d2d", M: "#f5f0d6" }));
add(C("templar", "Templar", "cavalry", 3, "cavalry", "holy", S(900, 110, 30, 0.9, 46, 125, 0.12), "charge", "Holy charge deals 3x first strike.", "cavalry", { A: "#f5f0d6", B: "#d4af37", C: "#3a5fa0", M: "#e5e7eb" }));
add(C("outrider", "Outrider", "cavalry", 3, "cavalry", "outlaw", S(720, 125, 18, 1.4, 46, 170, 0.35), "crit", "Deadly crits at blinding speed.", "cavalry", { A: "#3b2a4a", B: "#1a1026", C: "#7c3aed", M: "#2b2b2b" }));
add(C("nomad", "Nomad", "cavalry", 3, "cavalry", "tribe", S(800, 118, 20, 1.2, 46, 160, 0.2), "lifesteal", "Lifesteal 35% and frenzied charges.", "cavalry", { A: "#b03a2e", B: "#5c2a1a", C: "#e0924a", M: "#8b5a2b" }));

// Duelist line
add(C("duelist", "Duelist", "duelist", 1, "melee", "outlaw", S(210, 28, 8, 1.4, 38, 70, 0.3), "crit", "High crit chance.", "duelist", undefined, ["swordmaster", "rogue"]));
add(C("swordmaster", "Swordmaster", "duelist", 2, "melee", "empire", S(360, 54, 14, 1.5, 40, 75, 0.4), "crit", "Crits deal 2.5x damage.", "duelist", { A: "#8a94a8", C: "#1f3a5f", H: "#f1c40f" }, ["blademaster", "champion"]));
add(C("rogue", "Rogue", "duelist", 2, "melee", "outlaw", S(320, 58, 10, 1.6, 40, 90, 0.35), "lifesteal", "Lifesteal 25% of damage dealt.", "duelist", { A: "#2d2d3a", C: "#111827", H: "#7f1d1d" }, ["assassin", "corsair"]));
add(C("blademaster", "Blademaster", "duelist", 3, "melee", "empire", S(640, 108, 20, 1.7, 42, 80, 0.55), "crit", "Crits deal 3x damage.", "duelist", { A: "#d4af37", C: "#1f3a5f", H: "#fff3b0" }));
add(C("champion", "Champion", "duelist", 3, "melee", "tribe", S(760, 100, 26, 1.5, 42, 75, 0.4), "frenzy", "Frenzy: faster strikes at low HP.", "duelist", { A: "#b03a2e", C: "#2c2c2c", H: "#ff8c42" }));
add(C("assassin", "Assassin", "duelist", 3, "melee", "outlaw", S(560, 130, 14, 1.8, 42, 100, 0.5), "stun", "Strikes have 25% chance to stun.", "duelist", { A: "#1a1026", C: "#0f0a1a", H: "#7c3aed" }));
add(C("corsair", "Corsair", "duelist", 3, "melee", "outlaw", S(620, 112, 18, 1.6, 42, 85, 0.4), "chaos", "Chaos: wild random damage multipliers.", "duelist", { A: "#7a5230", C: "#1f2937", H: "#dc2626" }));

// Jester line
add(C("jester", "Jester", "jester", 1, "ranged", "arcane", S(190, 24, 8, 1.1, 160, 60, 0.15), "chaos", "Chaos: damage x0.5 to x3 at random.", "jester", undefined, ["trickster", "bard"]));
add(C("trickster", "Trickster", "jester", 2, "ranged", "outlaw", S(300, 48, 12, 1.2, 170, 65, 0.25), "chaos", "Chaos: damage x0.5 to x4 at random.", "jester", { A: "#7c3aed", B: "#ffd93d", C: "#111827" }, ["harlequin", "ringmaster"]));
add(C("bard", "Bard", "jester", 2, "healer", "holy", S(320, 30, 12, 1.0, 200, 60, 0.1), "heal", "Songs heal the most wounded ally.", "jester", { A: "#4ec46a", B: "#ffd93d", C: "#1e4620" }, ["maestro", "muse"]));
add(C("harlequin", "Harlequin", "jester", 3, "ranged", "outlaw", S(520, 98, 16, 1.4, 180, 70, 0.35), "chaos", "Chaos: damage x0.5 to x5 at random.", "jester", { A: "#dc2626", B: "#111827", C: "#7c3aed" }));
add(C("ringmaster", "Ringmaster", "jester", 3, "ranged", "outlaw", S(560, 86, 18, 1.3, 200, 65, 0.3), "multishot", "Throws 3 knives at once.", "jester", { A: "#d4af37", B: "#dc2626", C: "#111827" }));
add(C("maestro", "Maestro", "jester", 3, "healer", "holy", S(560, 46, 18, 1.1, 220, 60, 0.1), "heal", "Grand symphony of healing.", "jester", { A: "#f5f0d6", B: "#d4af37", C: "#3a5fa0" }));
add(C("muse", "Muse", "jester", 3, "ranged", "arcane", S(500, 92, 14, 1.2, 210, 60, 0.2), "stun", "Dazzling notes stun enemies.", "jester", { A: "#67e8f9", B: "#f0abfc", C: "#155e75" }));

export const BASE_CLASS_BY_ID: Record<BaseClassId, string> = {
  warrior: "warrior",
  archer: "archer",
  spearman: "spearman",
  mage: "mage",
  cavalry: "cavalry",
  duelist: "duelist",
  jester: "jester",
};

export function tierClasses(base: BaseClassId, tier: 1 | 2 | 3): ClassDef[] {
  return Object.values(CLASSES).filter((c) => c.base === base && c.tier === tier);
}

// ---------- TRAITS ----------
export const TRAITS: Record<string, Trait> = {
  sturdy: { id: "sturdy", name: "Sturdy", desc: "+12% HP", hp: 0.12 },
  fierce: { id: "fierce", name: "Fierce", desc: "+10% ATK", atk: 0.1 },
  armored: { id: "armored", name: "Armored", desc: "+5 DEF", def: 5 },
  nimble: { id: "nimble", name: "Nimble", desc: "+12% ASPD", aspd: 0.12 },
  keen: { id: "keen", name: "Keen", desc: "+8% Crit", crit: 0.08 },
  swift: { id: "swift", name: "Swift", desc: "+25% Move Speed", speed: 0.25 },
  giant: { id: "giant", name: "Giant", desc: "+25% HP, -10% ASPD", hp: 0.25, aspd: -0.1 },
  glass: { id: "glass", name: "Glass Cannon", desc: "+22% ATK, -15% HP", atk: 0.22, hp: -0.15 },
  veteran: { id: "veteran", name: "Veteran", desc: "+6% ATK, +6% HP", atk: 0.06, hp: 0.06 },
  frail: { id: "frail", name: "Frail", desc: "-8% HP", hp: -0.08 },
  clumsy: { id: "clumsy", name: "Clumsy", desc: "-8% ASPD", aspd: -0.08 },
};

// ---------- IMPRINTS ----------
export const IMPRINTS: Record<BaseClassId, { name: string; desc: (l: number) => string }> = {
  warrior: { name: "Fortify", desc: (l) => `+${l * 4} DEF` },
  archer: { name: "Swiftness", desc: (l) => `+${l * 6}% attack speed` },
  spearman: { name: "Pierce", desc: (l) => `+${l * 6}% ATK` },
  mage: { name: "Arcana", desc: (l) => `+${l * 4}% ATK, +${l * 8} range` },
  cavalry: { name: "Momentum", desc: (l) => `+${l * 8}% move speed, +${l * 3}% ATK` },
  duelist: { name: "Precision", desc: (l) => `+${l * 4}% crit chance` },
  jester: { name: "Fortune", desc: (l) => `+${l * 12}% gold from kills` },
};
export const IMPRINT_MAX = 5;

// ---------- CORES ----------
export const CORES: Record<string, CoreDef> = {
  coffers: { id: "coffers", name: "Fat Coffers", desc: "Kills pay +40% gold.", icon: "coin", rarity: "common" },
  secondwind: { id: "secondwind", name: "Second Wind", desc: "Nudge can be used one extra time per wave.", icon: "arrow", rarity: "rare" },
  mulligan: { id: "mulligan", name: "Mulligan Gear", desc: "The first spin of each wave is refunded if it hits no line.", icon: "clock", rarity: "common" },
  jokergrin: { id: "jokergrin", name: "Joker's Grin", desc: "Joker symbols appear twice as often.", icon: "joker", rarity: "rare" },
  oiledlever: { id: "oiledlever", name: "Oiled Lever", desc: "Spin cost only rises by 25 gold per spin.", icon: "lever", rarity: "common" },
  ironheart: { id: "ironheart", name: "Iron Heart", desc: "+1 life.", icon: "heart", rarity: "common" },
  widebanner: { id: "widebanner", name: "Wide Banner", desc: "Unit capacity +1.", icon: "flag", rarity: "rare" },
  blacklist: { id: "blacklist", name: "Blacklist Seal", desc: "Ban one symbol from the reels forever.", icon: "ban", rarity: "epic" },
  echoreel: { id: "echoreel", name: "Echo Reel", desc: "Each line hit has a 25% chance to summon a second unit.", icon: "echo", rarity: "epic" },
  clover: { id: "clover", name: "Lucky Clover", desc: "+10% chance for Advanced units.", icon: "clover", rarity: "rare" },
  prismshard: { id: "prismshard", name: "Prism Shard", desc: "+4% Rare chance and +1.5% Prism chance.", icon: "gem", rarity: "epic" },
  siphon: { id: "siphon", name: "Essence Siphon", desc: "+1 Essence for every wave cleared.", icon: "vial", rarity: "common" },
  magnet: { id: "magnet", name: "Magnet Coil", desc: "Every line hit also pays 60 gold.", icon: "magnet", rarity: "common" },
  bounty: { id: "bounty", name: "Bounty Board", desc: "Every 5th kill in a wave pays +60 gold.", icon: "skull", rarity: "common" },
  overclock: { id: "overclock", name: "Overclock", desc: "+1 spin per wave.", icon: "gear", rarity: "rare" },
  tempered: { id: "tempered", name: "Tempered Steel", desc: "All units +10% ATK and +10% HP.", icon: "anvil", rarity: "rare" },
  thrift: { id: "thrift", name: "Thrift Shop", desc: "Shop items cost 1 Essence less (min 1).", icon: "bag", rarity: "common" },
  spareparts: { id: "spareparts", name: "Spare Parts", desc: "Absorbing grants +1 extra level.", icon: "star", rarity: "epic" },
  pity: { id: "pity", name: "Loaded Reels", desc: "After 2 spins without a line, the next spin is guaranteed to hit.", icon: "dice", rarity: "epic" },
};
export const CORE_RARITY_COLORS = { common: "#b8c0cc", rare: "#4fd1ff", epic: "#c084fc" };

// ---------- ITEMS ----------
export const ITEMS: Record<string, ItemDef> = {
  whetstone: { id: "whetstone", name: "Whetstone", desc: "All units +10% ATK.", cost: 2, icon: "sword" },
  oakshield: { id: "oakshield", name: "Oak Shield", desc: "All units +6 DEF.", cost: 2, icon: "shield" },
  stew: { id: "stew", name: "Hearty Stew", desc: "All units +15% HP.", cost: 2, icon: "pot" },
  boots: { id: "boots", name: "Swift Boots", desc: "All units +10% attack speed.", cost: 3, icon: "boot" },
  luckycoin: { id: "luckycoin", name: "Lucky Coin", desc: "+20% gold from kills.", cost: 2, icon: "coin" },
  barrier: { id: "barrier", name: "Barrier Charm", desc: "Units take no damage for the first 4s of battle.", cost: 3, icon: "charm" },
  herb: { id: "herb", name: "Healing Herb", desc: "Units regenerate 1.5% HP per second.", cost: 3, icon: "herb" },
  fireoil: { id: "fireoil", name: "Fire Oil", desc: "Ranged attacks splash nearby enemies.", cost: 4, icon: "flame" },
  thornmail: { id: "thornmail", name: "Thorn Mail", desc: "Melee units reflect 15% of damage taken.", cost: 3, icon: "thorn" },
  standard: { id: "standard", name: "Battle Standard", desc: "+2% ATK per unit on the field.", cost: 3, icon: "flag" },
  lens: { id: "lens", name: "Crystal Lens", desc: "Ranged units +30 range.", cost: 2, icon: "lens" },
  drum: { id: "drum", name: "War Drum", desc: "Cavalry +25% ATK; all units +15% move speed.", cost: 3, icon: "drum" },
  bloodvial: { id: "bloodvial", name: "Blood Vial", desc: "All units heal for 8% of damage dealt.", cost: 4, icon: "vial" },
  frost: { id: "frost", name: "Frost Charm", desc: "Hits slow enemies by 25% for 1s.", cost: 4, icon: "snow" },
  anvil: { id: "anvil", name: "Rune Anvil", desc: "Crit damage +50%.", cost: 3, icon: "anvil" },
};
export const SHOP_SIZE = 3;

// ---------- ENEMIES ----------
const E = (
  id: string,
  name: string,
  sprite: string,
  scale: number,
  role: EnemyDef["role"],
  stats: Stats,
  gold: number,
  palette?: Record<string, string>,
  flags?: { boss?: boolean; elite?: boolean }
): EnemyDef => ({ id, name, sprite, scale, role, stats, gold, palette, ...flags });

export const ENEMIES: Record<string, EnemyDef> = {
  // Stage 1 – Thornwood Glade
  mossgoblin: E("mossgoblin", "Mossgoblin", "goblin", 1, "melee", S(95, 11, 2, 1.1, 30, 75, 0.05), 30),
  greywolf: E("greywolf", "Grey Wolf", "wolf", 1, "melee", S(125, 15, 3, 1.2, 34, 115, 0.1), 36),
  bogbrute: E("bogbrute", "Bogbrute Orc", "orc", 1.15, "melee", S(280, 24, 8, 0.7, 38, 45, 0.05), 60),
  thornshaman: E("thornshaman", "Thorn Shaman", "shaman", 1, "healer", S(120, 16, 2, 0.8, 210, 40, 0.05), 54),
  wargalpha: E("wargalpha", "Warg Alpha", "wolf", 1.7, "melee", S(520, 30, 8, 1.0, 44, 95, 0.15), 250, { F: "#3b3b4a", G: "#1f1f2a", E: "#ff3b3b" }, { elite: true }),
  fangmaw: E("fangmaw", "Fangmaw Warchief", "orc", 2.3, "melee", S(1900, 48, 14, 0.6, 60, 38, 0.1), 900, { A: "#4a7a3a", B: "#d4af37", C: "#7f1d1d" }, { boss: true }),
  // Stage 2 – Gloomhollow Caverns
  cavebat: E("cavebat", "Cave Bat", "bat", 1, "melee", S(85, 13, 1, 1.5, 30, 135, 0.1), 33),
  ooze: E("ooze", "Gloom Ooze", "slime", 1.1, "melee", S(330, 15, 12, 0.8, 32, 35, 0.0), 48),
  scaleborn: E("scaleborn", "Scaleborn Raider", "lizard", 1, "melee", S(240, 26, 9, 0.9, 36, 62, 0.1), 66),
  gazer: E("gazer", "Gazer", "eye", 1, "sniper", S(160, 30, 3, 0.7, 270, 40, 0.1), 72),
  venomcrawler: E("venomcrawler", "Venom Crawler", "lizard", 1.7, "melee", S(760, 38, 13, 0.9, 46, 70, 0.15), 300, { A: "#5b2d8e", B: "#9d4edd", E: "#39ff14" }, { elite: true }),
  basilisk: E("basilisk", "Deepmaw Basilisk", "lizard", 2.4, "melee", S(2600, 60, 20, 0.6, 64, 42, 0.1), 1100, { A: "#1f6f5f", B: "#7fffd4", E: "#ffd93d" }, { boss: true }),
  // Stage 3 – Cinder Reach
  emberimp: E("emberimp", "Ember Imp", "goblin", 1, "ranged", S(120, 20, 4, 0.9, 190, 65, 0.1), 48, { A: "#b91c1c", B: "#7f1d1d", E: "#ffd93d" }),
  bonewalker: E("bonewalker", "Bonewalker", "skeleton", 1, "melee", S(260, 28, 10, 1.0, 36, 60, 0.1), 60),
  cinderhound: E("cinderhound", "Cinderhound", "wolf", 1.05, "melee", S(230, 30, 6, 1.3, 36, 125, 0.15), 60, { F: "#2b2b2b", G: "#111111", E: "#ff6a00" }),
  ashcultist: E("ashcultist", "Ash Cultist", "shaman", 1, "healer", S(200, 26, 6, 0.8, 220, 42, 0.05), 72, { R: "#2b2b2b", T: "#7f1d1d", E: "#ff6a00" }),
  hellknight: E("hellknight", "Hellknight", "skeleton", 1.7, "melee", S(1200, 52, 20, 0.9, 48, 65, 0.15), 380, { A: "#7f1d1d", B: "#2b2b2b", E: "#ff6a00" }, { elite: true }),
  tyrant: E("tyrant", "Infernal Tyrant", "orc", 2.5, "melee", S(4000, 85, 28, 0.6, 70, 40, 0.15), 1500, { A: "#7f1d1d", B: "#ffb347", C: "#2b0a0a", S: "#b91c1c" }, { boss: true }),
};

// ---------- STAGES ----------
export const STAGES: StageDef[] = [
  { id: "glade", name: "Thornwood Glade", subtitle: "Goblins, wolves and orc raiders", bg: "forest", enemies: ["mossgoblin", "greywolf", "bogbrute", "thornshaman"], elite: "wargalpha", boss: "fangmaw", tint: "#4ec46a", waveMult: 1 },
  { id: "caverns", name: "Gloomhollow Caverns", subtitle: "Beware the Gazers that snipe your backline", bg: "cave", enemies: ["cavebat", "ooze", "scaleborn", "gazer"], elite: "venomcrawler", boss: "basilisk", tint: "#4fd1ff", waveMult: 1.2 },
  { id: "cinder", name: "Cinder Reach", subtitle: "The dead march with the flames", bg: "hell", enemies: ["emberimp", "bonewalker", "cinderhound", "ashcultist"], elite: "hellknight", boss: "tyrant", tint: "#ff6a00", waveMult: 1.3 },
];

export const DIFFICULTIES: Record<Difficulty, { name: string; waves: number; mult: number; color: string }> = {
  easy: { name: "Easy", waves: 10, mult: 1, color: "#4ec46a" },
  normal: { name: "Normal", waves: 20, mult: 1.2, color: "#f0a24a" },
  hard: { name: "Hard", waves: 30, mult: 1.5, color: "#ff5a5a" },
};

// ---------- META UPGRADES ----------
export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  max: number;
  requires?: string;
  icon: string;
}
export const UPGRADES: UpgradeDef[] = [
  { id: "sigil", name: "Sigil of Unsealing", desc: "Unlocks the upgrade tree.", cost: 1, max: 1, icon: "star" },
  { id: "life", name: "Extra Life", desc: "+1 life at the start of a run.", cost: 3, max: 3, requires: "sigil", icon: "heart" },
  { id: "purse", name: "Fat Purse", desc: "+150 starting gold.", cost: 2, max: 3, requires: "sigil", icon: "coin" },
  { id: "advanced", name: "Advanced Insight", desc: "+5% chance for Advanced units.", cost: 3, max: 4, requires: "sigil", icon: "clover" },
  { id: "barracks", name: "Wide Barracks", desc: "+1 unit slot.", cost: 4, max: 2, requires: "life", icon: "flag" },
  { id: "lever", name: "Lucky Lever", desc: "+1 spin per wave.", cost: 4, max: 2, requires: "purse", icon: "lever" },
  { id: "essence", name: "Essence Flow", desc: "+1 Essence per wave cleared.", cost: 3, max: 2, requires: "purse", icon: "vial" },
  { id: "rare", name: "Rare Insight", desc: "+3% chance for Rare units.", cost: 6, max: 3, requires: "advanced", icon: "gem" },
  { id: "nudge", name: "Second Nudge", desc: "+1 Nudge per wave.", cost: 5, max: 1, requires: "lever", icon: "arrow" },
  { id: "haste", name: "Battle Haste", desc: "Unlock x3 battle speed.", cost: 4, max: 1, requires: "sigil", icon: "gear" },
  { id: "prism", name: "Prism Attunement", desc: "+1% chance for Prism units.", cost: 8, max: 2, requires: "rare", icon: "gem" },
];
