import { CLASSES, CORES, DIFFICULTIES, ITEMS, SHOP_SIZE, STAGES, SYMBOL_TO_CLASS, UPGRADES } from "./data";
import { findLines, jackpotSymbol, nudgeGrid, randomGrid, rollGrid, type ReelMods } from "./slot";
import type { Difficulty, Grid, MetaState, SymbolId, UnitInstance, WaveResult } from "./types";
import { absorbInto, canPromote, makeUnit } from "./units";

export type Phase = "prep" | "battle" | "result" | "over" | "victory";

export interface Toast {
  id: number;
  text: string;
  color: string;
}

export interface PendingRoll {
  grid: Grid;
  hidden: SymbolId[];
  kind: "spin" | "nudge";
  col?: number;
}

export interface RunState {
  stageId: string;
  difficulty: Difficulty;
  wave: number;
  totalWaves: number;
  phase: Phase;
  gold: number;
  essence: number;
  lives: number;
  capacity: number;
  units: UnitInstance[];
  nextUid: number;
  grid: Grid;
  hidden: SymbolId[];
  pendingRoll: PendingRoll | null;
  spinsUsed: number;
  spinsPerWave: number;
  nudgesUsed: number;
  nudgesPerWave: number;
  paidLines: number[];
  hitLines: { index: number; symbol: SymbolId }[];
  hitStamp: number;
  totalSpins: number;
  coreEvery: number;
  missStreak: number;
  banned: SymbolId[];
  cores: string[];
  items: string[];
  coreOffer: string[] | null;
  pendingBan: boolean;
  promotionQueue: number[];
  shop: string[];
  restockIn: number;
  shopOpen: boolean;
  speed: 1 | 2 | 3;
  maxSpeed: 2 | 3;
  lastResult: WaveResult | null;
  toasts: Toast[];
  nextToast: number;
  odds: { advanced: number; rare: number; prism: number };
  essencePerWave: number;
  wavesCleared: number;
  kills: number;
  goldEarned: number;
  startTime: number;
  jackpotFlash: number;
  selectedUid: number | null;
  summonFx: { uid: number; stamp: number }[];
  originiteEarned: number;
  paused: boolean;
}

export type Action =
  | { type: "SPIN" }
  | { type: "ROLL_DONE" }
  | { type: "NUDGE"; col: number }
  | { type: "MOVE_UNIT"; uid: number; x: number; y: number }
  | { type: "ABSORB"; target: number; source: number }
  | { type: "ABSORB_ALL"; target: number }
  | { type: "DISMISS"; uid: number }
  | { type: "SELECT"; uid: number | null }
  | { type: "CHOOSE_CORE"; id: string }
  | { type: "REROLL_CORES" }
  | { type: "BAN_SYMBOL"; symbol: SymbolId }
  | { type: "PROMOTE"; uid: number; classId: string }
  | { type: "BUY_ITEM"; id: string }
  | { type: "REROLL_SHOP" }
  | { type: "TOGGLE_SHOP"; open?: boolean }
  | { type: "START_BATTLE" }
  | { type: "ADD_GOLD"; amount: number }
  | { type: "BATTLE_END"; result: WaveResult }
  | { type: "NEXT_WAVE" }
  | { type: "SET_SPEED"; speed: 1 | 2 | 3 }
  | { type: "TOGGLE_PAUSE" }
  | { type: "DISMISS_TOAST"; id: number };

export function isJudgment(wave: number, total: number) {
  return wave % 5 === 0 && wave !== total;
}
export function isBoss(wave: number, total: number) {
  return wave === total;
}
export function waveKind(wave: number, total: number): "normal" | "judgment" | "boss" {
  if (isBoss(wave, total)) return "boss";
  if (isJudgment(wave, total)) return "judgment";
  return "normal";
}

export function spinCost(s: RunState) {
  const step = s.cores.includes("oiledlever") ? 25 : 50;
  const cost = 100 + step * s.spinsUsed;
  // Mercy pull: an empty field (or an empty purse at the start of a wave) never soft-locks the run.
  if (s.units.length === 0 && (s.gold < cost || s.spinsUsed >= s.spinsPerWave)) return 0;
  if (s.spinsUsed === 0 && s.gold < cost) return 0;
  return cost;
}
export function isEmergencySpin(s: RunState) {
  return spinCost(s) === 0;
}

export function reelMods(s: RunState): ReelMods {
  return { banned: s.banned, jokerBoost: s.cores.includes("jokergrin") };
}

export function overCapacity(s: RunState) {
  return s.units.length > s.capacity;
}

export function canSpin(s: RunState) {
  const spinsOk = s.spinsUsed < s.spinsPerWave || isEmergencySpin(s);
  return s.phase === "prep" && !s.pendingRoll && spinsOk && s.gold >= spinCost(s) && !overCapacity(s) && !s.coreOffer && s.promotionQueue.length === 0 && !s.pendingBan;
}

export function canNudge(s: RunState) {
  return s.phase === "prep" && !s.pendingRoll && s.nudgesUsed < s.nudgesPerWave && s.totalSpins > 0 && !overCapacity(s) && !s.coreOffer && s.promotionQueue.length === 0 && !s.pendingBan && s.spinsUsed > 0;
}

export function nextSpecial(s: RunState): { wave: number; kind: "judgment" | "boss"; inWaves: number } {
  for (let w = s.wave; w <= s.totalWaves; w++) {
    const k = waveKind(w, s.totalWaves);
    if (k !== "normal") return { wave: w, kind: k, inWaves: w - s.wave };
  }
  return { wave: s.totalWaves, kind: "boss", inWaves: s.totalWaves - s.wave };
}

function upg(meta: MetaState, id: string) {
  return meta.upgrades[id] ?? 0;
}

function rollShop(owned: string[], n = SHOP_SIZE): string[] {
  const pool = Object.keys(ITEMS).filter((i) => !owned.includes(i));
  const out: string[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

function rollCores(owned: string[], n = 3): string[] {
  const pool = Object.keys(CORES).filter((i) => !owned.includes(i));
  const out: string[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

export function newRun(stageId: string, difficulty: Difficulty, meta: MetaState): RunState {
  const d = DIFFICULTIES[difficulty];
  const mods: ReelMods = { banned: [], jokerBoost: false };
  return {
    stageId,
    difficulty,
    wave: 1,
    totalWaves: d.waves,
    phase: "prep",
    gold: 450 + 150 * upg(meta, "purse"),
    essence: 0,
    lives: 5 + upg(meta, "life"),
    capacity: 5 + upg(meta, "barracks"),
    units: [],
    nextUid: 1,
    grid: randomGrid(mods),
    hidden: ["shield", "bow", "spear"],
    pendingRoll: null,
    spinsUsed: 0,
    spinsPerWave: 6 + upg(meta, "lever"),
    nudgesUsed: 0,
    nudgesPerWave: 1 + upg(meta, "nudge"),
    paidLines: [],
    hitLines: [],
    hitStamp: 0,
    totalSpins: 0,
    coreEvery: 5,
    missStreak: 0,
    banned: [],
    cores: [],
    items: [],
    coreOffer: null,
    pendingBan: false,
    promotionQueue: [],
    shop: rollShop([]),
    restockIn: 2,
    shopOpen: false,
    speed: 1,
    maxSpeed: upg(meta, "haste") ? 3 : 2,
    lastResult: null,
    toasts: [],
    nextToast: 1,
    odds: { advanced: 0.05 * upg(meta, "advanced"), rare: 0.03 * upg(meta, "rare"), prism: 0.01 * upg(meta, "prism") },
    essencePerWave: 1 + upg(meta, "essence"),
    wavesCleared: 0,
    kills: 0,
    goldEarned: 0,
    startTime: Date.now(),
    jackpotFlash: 0,
    selectedUid: null,
    summonFx: [],
    originiteEarned: 0,
    paused: false,
  };
}

function toast(s: RunState, text: string, color = "#ffd166"): RunState {
  const t = { id: s.nextToast, text, color };
  return { ...s, toasts: [...s.toasts.slice(-4), t], nextToast: s.nextToast + 1 };
}

function queuePromotions(s: RunState): RunState {
  const q = [...s.promotionQueue];
  for (const u of s.units) if (canPromote(u) && !q.includes(u.uid)) q.push(u.uid);
  return { ...s, promotionQueue: q };
}

function effectiveOdds(s: RunState) {
  const o = { ...s.odds };
  if (s.cores.includes("clover")) o.advanced += 0.1;
  if (s.cores.includes("prismshard")) {
    o.rare += 0.04;
    o.prism += 0.015;
  }
  return o;
}

function summon(s: RunState, symbol: SymbolId, forcedRarity?: UnitInstance["rarity"]): RunState {
  const base = SYMBOL_TO_CLASS[symbol];
  const o = effectiveOdds(s);
  const r = Math.random();
  const rarity = forcedRarity ?? (r < o.prism ? "prism" : r < o.prism + o.rare ? "rare" : r < o.prism + o.rare + o.advanced ? "advanced" : "normal");
  const unit = makeUnit(s.nextUid, base, rarity, s.units);
  let ns: RunState = { ...s, units: [...s.units, unit], nextUid: s.nextUid + 1, summonFx: [...s.summonFx.slice(-8), { uid: unit.uid, stamp: Date.now() }] };
  const cls = CLASSES[unit.classId];
  if (rarity !== "normal") ns = toast(ns, `${rarity.toUpperCase()} ${cls.name} summoned!`, rarity === "prism" ? "#ffd166" : rarity === "rare" ? "#c084fc" : "#4fd1ff");
  return ns;
}

function resolveRoll(s: RunState): RunState {
  const roll = s.pendingRoll!;
  let ns: RunState = { ...s, grid: roll.grid, hidden: roll.hidden, pendingRoll: null };
  const hits = findLines(roll.grid);
  const jackpot = roll.kind === "spin" ? jackpotSymbol(roll.grid) : null;
  const newHits = hits.filter((h) => !ns.paidLines.includes(h.line.index));
  ns.hitLines = newHits.map((h) => ({ index: h.line.index, symbol: h.symbol }));
  ns.hitStamp = Date.now();
  ns.paidLines = hits.map((h) => h.line.index);

  if (jackpot) {
    ns = { ...ns, jackpotFlash: Date.now(), gold: ns.gold + 500, goldEarned: ns.goldEarned + 500 };
    ns = summon(ns, jackpot, "prism");
    ns = toast(ns, "JACKPOT! Prism unit summoned! +500 gold", "#ffd166");
  } else {
    for (const h of newHits) {
      ns = summon(ns, h.symbol);
      if (ns.cores.includes("echoreel") && Math.random() < 0.25) {
        ns = summon(ns, h.symbol);
        ns = toast(ns, "Echo Reel! Extra unit summoned", "#7cf5ff");
      }
      if (ns.cores.includes("magnet")) {
        ns = { ...ns, gold: ns.gold + 60, goldEarned: ns.goldEarned + 60 };
      }
    }
  }

  if (roll.kind === "spin") {
    if (newHits.length === 0 && !jackpot) {
      ns.missStreak += 1;
      if (ns.cores.includes("mulligan") && ns.spinsUsed === 1) {
        ns = { ...ns, gold: ns.gold + 100 };
        ns = toast(ns, "Mulligan Gear: first spin refunded", "#b8c0cc");
      }
    } else {
      ns.missStreak = 0;
    }
    if (ns.totalSpins % ns.coreEvery === 0) {
      ns = { ...ns, coreOffer: rollCores(ns.cores) };
    }
  }
  ns = queuePromotions(ns);
  if (overCapacity(ns)) ns = toast(ns, "Over capacity! Absorb units before spinning again.", "#ff5a5a");
  return ns;
}

export function reduce(s: RunState, a: Action): RunState {
  switch (a.type) {
    case "SPIN": {
      if (!canSpin(s)) return s;
      const cost = spinCost(s);
      const forceHit = (s.cores.includes("pity") && s.missStreak >= 2) || s.totalSpins === 0 || (s.units.length === 0 && s.missStreak >= 2);
      const roll = rollGrid(reelMods(s), { forceHit, luck: 0 });
      return {
        ...s,
        gold: s.gold - cost,
        spinsUsed: s.spinsUsed + 1,
        totalSpins: s.totalSpins + 1,
        paidLines: [],
        hitLines: [],
        pendingRoll: { grid: roll.grid, hidden: roll.hidden, kind: "spin" },
      };
    }
    case "ROLL_DONE": {
      if (!s.pendingRoll) return s;
      return resolveRoll(s);
    }
    case "NUDGE": {
      if (!canNudge(s)) return s;
      const r = nudgeGrid(s.grid, s.hidden, a.col, reelMods(s));
      return { ...s, nudgesUsed: s.nudgesUsed + 1, pendingRoll: { grid: r.grid, hidden: r.hidden, kind: "nudge", col: a.col } };
    }
    case "MOVE_UNIT": {
      return { ...s, units: s.units.map((u) => (u.uid === a.uid ? { ...u, x: a.x, y: a.y } : u)) };
    }
    case "ABSORB": {
      if (a.target === a.source) return s;
      const target = s.units.find((u) => u.uid === a.target);
      const source = s.units.find((u) => u.uid === a.source);
      if (!target || !source) return s;
      const extra = s.cores.includes("spareparts") ? 1 : 0;
      const merged = absorbInto(target, source, extra);
      let ns: RunState = { ...s, units: s.units.filter((u) => u.uid !== a.source).map((u) => (u.uid === a.target ? merged : u)), selectedUid: a.target };
      ns = queuePromotions(ns);
      return ns;
    }
    case "ABSORB_ALL": {
      const target = s.units.find((u) => u.uid === a.target);
      if (!target) return s;
      const extra = s.cores.includes("spareparts") ? 1 : 0;
      const rank = (u: UnitInstance) => ["normal", "advanced", "rare", "prism"].indexOf(u.rarity) * 1000 + u.level;
      const feed = s.units.filter((u) => u.uid !== a.target && rank(u) <= rank(target));
      if (!feed.length) return s;
      let merged = target;
      for (const f of feed) merged = absorbInto(merged, f, extra);
      const feedIds = new Set(feed.map((f) => f.uid));
      let ns: RunState = { ...s, units: s.units.filter((u) => !feedIds.has(u.uid)).map((u) => (u.uid === a.target ? merged : u)), selectedUid: a.target };
      ns = toast(ns, `Absorbed ${feed.length} unit${feed.length > 1 ? "s" : ""} into ${CLASSES[merged.classId].name}`, "#4ec46a");
      return queuePromotions(ns);
    }
    case "DISMISS": {
      const u = s.units.find((x) => x.uid === a.uid);
      if (!u) return s;
      const refund = 20 * u.level;
      return toast({ ...s, units: s.units.filter((x) => x.uid !== a.uid), gold: s.gold + refund, selectedUid: null }, `Dismissed for ${refund} gold`, "#b8c0cc");
    }
    case "SELECT":
      return { ...s, selectedUid: a.uid };
    case "CHOOSE_CORE": {
      if (!s.coreOffer || !s.coreOffer.includes(a.id)) return s;
      let ns: RunState = { ...s, cores: [...s.cores, a.id], coreOffer: null };
      if (a.id === "ironheart") ns.lives += 1;
      if (a.id === "widebanner") ns.capacity += 1;
      if (a.id === "overclock") ns.spinsPerWave += 1;
      if (a.id === "secondwind") ns.nudgesPerWave += 1;
      if (a.id === "blacklist") ns.pendingBan = true;
      return toast(ns, `Core acquired: ${CORES[a.id].name}`, "#c084fc");
    }
    case "REROLL_CORES": {
      if (!s.coreOffer || s.essence < 1) return s;
      return { ...s, essence: s.essence - 1, coreOffer: rollCores(s.cores) };
    }
    case "BAN_SYMBOL": {
      if (!s.pendingBan || s.banned.includes(a.symbol) || a.symbol === "joker") return s;
      const banned = [...s.banned, a.symbol];
      const mods = { banned, jokerBoost: s.cores.includes("jokergrin") };
      return toast({ ...s, banned, pendingBan: false, grid: randomGrid(mods), paidLines: [], hitLines: [] }, `${a.symbol.toUpperCase()} banned from the reels`, "#ff5a5a");
    }
    case "PROMOTE": {
      const u = s.units.find((x) => x.uid === a.uid);
      if (!u) return { ...s, promotionQueue: s.promotionQueue.filter((id) => id !== a.uid) };
      const cls = CLASSES[u.classId];
      if (!cls.promotions || !cls.promotions.includes(a.classId)) return { ...s, promotionQueue: s.promotionQueue.filter((id) => id !== a.uid) };
      let ns: RunState = {
        ...s,
        units: s.units.map((x) => (x.uid === a.uid ? { ...x, classId: a.classId } : x)),
        promotionQueue: s.promotionQueue.filter((id) => id !== a.uid),
      };
      ns = toast(ns, `${cls.name} promoted to ${CLASSES[a.classId].name}!`, "#ffd166");
      return queuePromotions(ns);
    }
    case "BUY_ITEM": {
      const item = ITEMS[a.id];
      if (!item || !s.shop.includes(a.id)) return s;
      const cost = Math.max(1, item.cost - (s.cores.includes("thrift") ? 1 : 0));
      if (s.essence < cost) return s;
      return toast({ ...s, essence: s.essence - cost, items: [...s.items, a.id], shop: s.shop.filter((i) => i !== a.id) }, `Bought ${item.name}`, "#4ec46a");
    }
    case "REROLL_SHOP": {
      if (s.essence < 1) return s;
      return { ...s, essence: s.essence - 1, shop: rollShop(s.items) };
    }
    case "TOGGLE_SHOP":
      return { ...s, shopOpen: a.open ?? !s.shopOpen };
    case "START_BATTLE": {
      if (s.phase !== "prep" || s.units.length === 0 || s.pendingRoll || s.coreOffer || s.promotionQueue.length || s.pendingBan) return s;
      return { ...s, phase: "battle", shopOpen: false, selectedUid: null, lastResult: null };
    }
    case "ADD_GOLD":
      return { ...s, gold: s.gold + a.amount, goldEarned: s.goldEarned + a.amount };
    case "BATTLE_END": {
      if (s.phase !== "battle") return s;
      const kind = waveKind(s.wave, s.totalWaves);
      let ns: RunState = { ...s, lastResult: a.result, kills: s.kills + a.result.kills };
      ns.units = ns.units.map((u) => {
        const st = a.result.unitStats[u.uid];
        return st ? { ...u, kills: u.kills + st.kills, damage: u.damage + st.damage } : u;
      });
      if (a.result.won) {
        const bonus = 250 + 40 * s.wave + (kind === "judgment" ? 200 : 0) + (kind === "boss" ? 500 : 0);
        const ess = ns.essencePerWave + (kind === "judgment" ? 2 : 0) + (kind === "boss" ? 4 : 0) + (ns.cores.includes("siphon") ? 1 : 0);
        ns = { ...ns, gold: ns.gold + bonus, goldEarned: ns.goldEarned + bonus, essence: ns.essence + ess, wavesCleared: ns.wavesCleared + 1 };
        if (kind !== "normal") ns.capacity += 1;
        ns.phase = s.wave >= s.totalWaves ? "victory" : "result";
      } else {
        if (kind !== "normal") {
          ns.phase = "over";
        } else {
          ns.lives -= 1;
          ns.phase = ns.lives <= 0 ? "over" : "result";
          // salvage: enough to keep the reels turning
          ns = { ...ns, gold: ns.gold + 150, goldEarned: ns.goldEarned + 150 };
        }
      }
      if (ns.phase === "over" || ns.phase === "victory") ns.originiteEarned = originiteFor(ns);
      return ns;
    }
    case "NEXT_WAVE": {
      if (s.phase !== "result") return s;
      const wave = s.wave + 1;
      let restockIn = s.restockIn - 1;
      let shop = s.shop;
      if (restockIn <= 0) {
        shop = rollShop(s.items);
        restockIn = 2;
      }
      return {
        ...s,
        wave,
        phase: "prep",
        spinsUsed: 0,
        nudgesUsed: 0,
        paidLines: [],
        hitLines: [],
        shop,
        restockIn,
        grid: randomGrid(reelMods(s)),
        lastResult: null,
      };
    }
    case "SET_SPEED":
      return { ...s, speed: a.speed };
    case "TOGGLE_PAUSE":
      return { ...s, paused: !s.paused };
    case "DISMISS_TOAST":
      return { ...s, toasts: s.toasts.filter((t) => t.id !== a.id) };
    default:
      return s;
  }
}

export function originiteFor(s: RunState): number {
  let o = s.wavesCleared;
  for (let w = 1; w <= s.wavesCleared; w++) if (waveKind(w, s.totalWaves) !== "normal") o += 2;
  if (s.phase === "victory") o += 5;
  return o;
}

export function stageDef(id: string) {
  return STAGES.find((st) => st.id === id) ?? STAGES[0];
}

// ---------- META ----------
const META_KEY = "reelsworn_meta_v1";

export function loadMeta(): MetaState {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) return { originite: 0, upgrades: {}, clears: {}, bestWave: {}, totalRuns: 0, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { originite: 0, upgrades: {}, clears: {}, bestWave: {}, totalRuns: 0 };
}

export function saveMeta(m: MetaState) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(m));
  } catch {
    /* ignore */
  }
}

export function canBuyUpgrade(meta: MetaState, id: string): boolean {
  const u = UPGRADES.find((x) => x.id === id)!;
  const lvl = meta.upgrades[id] ?? 0;
  if (lvl >= u.max) return false;
  if (u.requires && !(meta.upgrades[u.requires] ?? 0)) return false;
  return meta.originite >= u.cost;
}

export function stageUnlocked(meta: MetaState, stageIdx: number, difficulty: Difficulty): boolean {
  const stage = STAGES[stageIdx];
  if (difficulty === "easy") {
    if (stageIdx === 0) return true;
    const prev = STAGES[stageIdx - 1];
    return !!meta.clears[`${prev.id}:easy`] || !!meta.clears[`${prev.id}:normal`] || !!meta.clears[`${prev.id}:hard`];
  }
  if (difficulty === "normal") return !!meta.clears[`${stage.id}:easy`];
  return !!meta.clears[`${stage.id}:normal`];
}
