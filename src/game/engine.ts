import { useEffect, useMemo, useReducer, useRef } from "react";
import {
  BUGS,
  CLASSES,
  CORES,
  HEROES,
  ITEMS,
  PAYLINES,
  RARITIES,
  RESEARCH,
  STAGES,
  bossOf,
  evalLines,
  heroById,
  isJackpot,
  oddsFromResearch,
  rollRarity,
  rollSymbol,
  waveKind,
  type BaseDef,
  type Branch,
  type BugKind,
  type ClassId,
  type CoreDef,
  type ItemDef,
  type Odds,
  type Rarity,
} from "./data";

/* ================================================================
   WORLD — everything the arena canvas draws.
   Positions are game pixels on the 480x270 arena; y is the feet.
================================================================ */

export interface Unit {
  id: number;
  cls: ClassId;
  /** Set for the hero frog; companions have null. */
  heroId: string | null;
  rarity: Rarity;
  stars: number;
  absorb: number;
  branch: Branch | null;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  cd: number;
  cdMax: number;
  x: number;
  y: number;
  flash: number;
  swing: number;
  summon: number;
  alive: boolean;
  moving: boolean;
  kills: number;
  swings: number;
  charged: boolean;
  pinned: boolean;
}

export interface Enemy {
  id: number;
  kind: BugKind;
  name: string;
  sprite: string;
  flying: boolean;
  ranged: boolean;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  speed: number;
  cd: number;
  cdMax: number;
  x: number;
  y: number;
  flash: number;
  swing: number;
  stun: number;
  alive: boolean;
  moving: boolean;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  dmg: number;
  kind: "dart" | "bolt" | "arrow" | "sting";
  /** Hostile shots fly at frogs; friendly shots fly at bugs. */
  hostile: boolean;
  target: number;
  dir: number;
  life: number;
  perk: string | null;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  vy: number;
  big: boolean;
}

export interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export interface World {
  units: Unit[];
  enemies: Enemy[];
  projectiles: Projectile[];
  floaters: Floater[];
  puffs: Puff[];
  shake: number;
  time: number;
  flash: number;
  banner: { text: string; sub: string; life: number; color: string } | null;
}

export function emptyWorld(): World {
  return { units: [], enemies: [], projectiles: [], floaters: [], puffs: [], shake: 0, time: 0, flash: 0, banner: null };
}

/* ================================================================
   AUDIO — tiny square-wave blips, no external assets
================================================================ */

let actx: AudioContext | null = null;
let muted = false;
export function muteAudio(value: boolean) {
  muted = value;
}
export function enableAudio() {
  if (muted) return;
  if (!actx) {
    const C = window.AudioContext;
    if (C) actx = new C();
  }
  if (actx && actx.state === "suspended") void actx.resume().catch(() => {});
}
function tone(freq: number, dur: number, type: OscillatorType, vol = 0.06, slide = 0) {
  if (!actx || muted) return;
  const t = actx.currentTime;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
export const sfx = {
  click: () => tone(220, 0.05, "square", 0.05),
  reel: () => tone(140, 0.05, "square", 0.035),
  stop: () => tone(320, 0.09, "square", 0.07, -140),
  win: () => {
    tone(440, 0.1, "square", 0.07);
    setTimeout(() => tone(660, 0.12, "square", 0.07), 90);
    setTimeout(() => tone(880, 0.18, "square", 0.08), 190);
  },
  jackpot: () => {
    [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.22, "square", 0.09), i * 110));
  },
  hit: () => tone(180, 0.05, "sawtooth", 0.035, -60),
  hurt: () => tone(110, 0.12, "sawtooth", 0.05, -40),
  absorb: () => tone(300, 0.16, "triangle", 0.06, 260),
  coin: () => tone(980, 0.06, "square", 0.05, 320),
  croak: () => tone(150, 0.14, "square", 0.06, 90),
  defeat: () => {
    [330, 294, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.09), i * 200));
  },
};

/* ================================================================
   GAME STATE
================================================================ */

export type Phase = "prepare" | "battle" | "clear" | "defeat";

export interface Quest {
  id: string;
  text: string;
  target: number;
  progress: number;
  claimed: boolean;
  reward: string;
}

export interface GameState {
  /** False until the player starts a run from the title screen. */
  started: boolean;
  phase: Phase;
  stageIdx: number;
  heroId: string;
  hero: Unit;
  wave: number;
  gold: number;
  /** Dew: the shop currency. */
  essence: number;
  /** Bog Gems: saved between runs, spent on research and hero frogs. */
  gems: number;
  unlocked: string[];
  baseHp: number;
  baseMax: number;
  spinMax: number;
  spinsLeft: number;
  spinCost: number;
  totalSpins: number;
  grid: ClassId[];
  spinning: boolean;
  freeSpin: boolean;
  nudgeMax: number;
  nudgesLeft: number;
  blastArmed: boolean;
  blastUsed: boolean;
  usedSupply: boolean;
  usedTonic: boolean;
  paused: boolean;
  speed: 1 | 2 | 3;
  armyMax: number;
  units: Unit[];
  cores: CoreDef[];
  items: ItemDef[];
  itemPool: ItemDef[];
  coreCountdown: number;
  coreOffer: CoreDef[] | null;
  promotion: { unitId: number; options: Branch[] } | null;
  odds: Odds;
  oddsBonus: number;
  atkMul: number;
  hpMul: number;
  goldMul: number;
  rangeAdd: number;
  cdMul: number;
  selected: number | null;
  log: string[];
  world: World;
  bugsTotal: number;
  /** Bugs that reached the pond this wave. */
  leaked: number;
  lastLines: number[];
  quests: Quest[];
  research: Record<string, number>;
  runGems: number;
  result: { won: boolean; wave: number; gems: number; gold: number; final: boolean; leaked: number } | null;
  tick: number;
}

let uid = 1;
export const nextId = () => uid++;

export const defOf = (u: Unit): BaseDef => (u.heroId ? heroById(u.heroId) : CLASSES[u.cls]);
export const unitName = (u: Unit) => (u.branch ? u.branch.name : defOf(u).name);
/** The hero grows with the run: +12% HP and ATK for every wave reached. */
export const heroLevel = (g: GameState) => g.wave;

function blankUnit(cls: ClassId, rarity: Rarity, heroId: string | null): Unit {
  return {
    id: nextId(), cls, heroId, rarity, stars: 1, absorb: 0, branch: null,
    hp: 1, maxHp: 1, atk: 1, range: 1, cd: 0, cdMax: 1, x: 0, y: 0,
    flash: 0, swing: 0, summon: 0, alive: true, moving: false, kills: 0, swings: 0, charged: true, pinned: false,
  };
}

function relicMul(g: GameState) {
  return 1 + (g.cores.some((c) => c.id === "blood-ledger") ? 0.1 * g.cores.length : 0);
}

/** Recompute derived stats, keeping each frog's health percentage. */
export function recomputeStats(g: GameState) {
  for (const u of [g.hero, ...g.units]) {
    const def = defOf(u);
    const ratio = u.hp / u.maxHp;
    const ranged = def.shot !== null;
    if (u.heroId) {
      const level = 1 + (heroLevel(g) - 1) * 0.12;
      u.maxHp = Math.round(def.hp * level * g.hpMul);
      u.atk = def.atk * level * g.atkMul;
      u.range = def.range + (ranged ? g.rangeAdd : 0);
      u.cdMax = def.cooldown * g.cdMul;
    } else {
      const mul = RARITIES[u.rarity].mul * (1 + (u.stars - 1) * 0.45) * (1 + u.absorb * 0.055) * relicMul(g);
      u.maxHp = Math.round(def.hp * mul * g.hpMul * (u.branch?.hp ?? 1));
      u.atk = def.atk * mul * g.atkMul * (u.branch?.atk ?? 1);
      u.range = (u.branch?.range ?? def.range) + (ranged ? g.rangeAdd : 0);
      u.cdMax = def.cooldown * g.cdMul * (u.branch?.id === "gale" ? 0.5 : 1);
    }
    u.hp = Math.max(1, Math.round(u.maxHp * ratio));
  }
}

function newUnit(cls: ClassId, rarity: Rarity): Unit {
  const u = blankUnit(cls, rarity, null);
  u.summon = 0.5;
  return u;
}

function pushLog(g: GameState, msg: string) {
  g.log = [msg, ...g.log].slice(0, 40);
}

function addFloater(w: World, x: number, y: number, text: string, color: string, big = false) {
  w.floaters.push({ x, y, text, color, life: 1, vy: -22, big });
}

function burst(w: World, x: number, y: number, colors: string[], count = 7) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random();
    w.puffs.push({ x, y, vx: Math.cos(a) * (20 + Math.random() * 30), vy: Math.sin(a) * 26 - 30, life: 0.45 + Math.random() * 0.25, color: colors[i % colors.length] });
  }
}

/* ================================================================
   FORMATIONS AND WAVES
================================================================ */

/** Where bugs gather when no frog is left standing: the edge of the pond. */
const POND_X = 26;
/** Fighters stop sliding toward a target once they are this close in depth. */
const LANE = 20;
const HERO_HOME = [134, 212];
const COMPANION_HOMES = [[90, 186], [88, 238], [52, 212], [50, 168], [20, 192], [50, 252], [18, 236], [124, 250], [120, 164], [18, 160], [86, 162]];
const BUG_HOMES = [[336, 200], [352, 228], [350, 174], [334, 250], [384, 190], [400, 216], [392, 242], [380, 166], [428, 200], [446, 226], [436, 176], [424, 250], [460, 204], [462, 182], [458, 246]];
const MINION_HOMES = [[332, 200], [330, 224], [334, 178], [332, 246], [356, 190], [354, 214], [358, 238], [356, 168]];

/** Hero up front, companions in ranks behind. Also refreshes the list the arena draws. */
export function layoutUnits(s: GameState) {
  s.world.units = [s.hero, ...s.units];
  s.hero.x = HERO_HOME[0];
  s.hero.y = HERO_HOME[1];
  s.units.forEach((u, i) => {
    const [x, y] = COMPANION_HOMES[i % COMPANION_HOMES.length];
    u.x = x + Math.floor(i / COMPANION_HOMES.length) * 12;
    u.y = y;
  });
}

export function buildWave(g: GameState): Enemy[] {
  const w = g.wave;
  const kind = waveKind(w);
  const boss = kind === "boss";
  const count = boss ? Math.min(3 + Math.floor(w / 6), MINION_HOMES.length) : Math.min(4 + Math.floor(w * 0.6), 12);
  // Bug stats compound a little every wave. A purely linear swarm falls behind a carry that
  // stacks absorbs, stars, items and relics, and the run would get easier the longer it lasts.
  const depth = 1 + g.stageIdx * 0.14;
  const hpBase = 42 * (1 + w * 0.27) * 1.035 ** w * depth * (kind === "elite" ? 1.35 : 1);
  const atkBase = (7 + w * 2) * 1.02 ** w * (1 + g.stageIdx * 0.1);
  const pool = BUGS.filter((bug) => bug.from <= w);
  const total = pool.reduce((sum, bug) => sum + bug.weight, 0);
  const homes = boss ? MINION_HOMES : BUG_HOMES;
  const out: Enemy[] = [];
  const spawn = (e: Pick<Enemy, "kind" | "name" | "sprite" | "flying" | "ranged" | "atk" | "range" | "speed" | "cdMax" | "x" | "y"> & { hp: number }) =>
    out.push({ ...e, id: nextId(), maxHp: e.hp, cd: 0.4 + Math.random() * 1.2, flash: 0, swing: 0, stun: 0, alive: true, moving: false });
  for (let i = 0; i < count; i++) {
    let roll = Math.random() * total;
    const bug = pool.find((entry) => (roll -= entry.weight) <= 0) ?? pool[0];
    const [x, y] = homes[i % homes.length];
    spawn({
      kind: bug.kind, name: bug.name, sprite: bug.sprite, flying: bug.flying, ranged: bug.ranged,
      hp: Math.round(hpBase * bug.hp), atk: Math.max(1, Math.round(atkBase * bug.atk)),
      range: bug.range, speed: bug.speed, cdMax: bug.cooldown,
      x: x + Math.round(Math.random() * 4), y,
    });
  }
  if (boss) {
    const def = bossOf(STAGES[g.stageIdx], w);
    spawn({
      kind: "boss", name: def.name, sprite: def.sprite, flying: def.flying, ranged: false,
      hp: Math.round(hpBase * 13), atk: Math.round(atkBase * 3.2), range: 66, speed: 11, cdMax: 2.2, x: 416, y: 230,
    });
  }
  return out;
}

/* ================================================================
   SIMULATION
================================================================ */

function advanceEffects(w: World, dt: number) {
  w.time += dt;
  w.shake = Math.max(0, w.shake - dt * 6);
  w.flash = Math.max(0, w.flash - dt * 3);
  if (w.banner) {
    w.banner.life -= dt;
    if (w.banner.life <= 0) w.banner = null;
  }
  for (const u of w.units) {
    u.flash = Math.max(0, u.flash - dt * 5);
    u.swing = Math.max(0, u.swing - dt * 3);
    u.summon = Math.max(0, u.summon - dt * 1.6);
  }
  for (const f of w.floaters) {
    f.life -= dt * 1.15;
    f.y += f.vy * dt;
    f.vy += 30 * dt;
  }
  w.floaters = w.floaters.filter((f) => f.life > 0);
  for (const p of w.puffs) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 140 * dt;
  }
  w.puffs = w.puffs.filter((p) => p.life > 0);
}

function hurtUnit(g: GameState, u: Unit, raw: number) {
  const w = g.world;
  const guarded = u.branch?.id === "warden" && u.hp / u.maxHp > 0.5;
  const dmg = Math.max(1, Math.round(raw * (guarded ? 0.75 : 1)));
  u.hp -= dmg;
  u.flash = 1;
  addFloater(w, u.x + 4, u.y - 22, `${dmg}`, "#f6757a");
  if (Math.random() < 0.35) sfx.hurt();
  if (u.hp > 0) return;
  u.hp = 0;
  u.alive = false;
  burst(w, u.x, u.y - 12, ["#63c74d", "#ffffff", "#3e8948"]);
  if (u.heroId) {
    g.baseHp = Math.max(0, g.baseHp - 1);
    w.shake = 1;
    addFloater(w, u.x, u.y - 34, "HERO DOWN  -1 HEART", "#e43b44", true);
    sfx.defeat();
  } else {
    addFloater(w, u.x, u.y - 30, "KO", "#e43b44");
  }
}

function hitEnemy(g: GameState, e: Enemy, dmg: number, crit: boolean, color = "#ffffff") {
  const w = g.world;
  if (!e.alive) return;
  e.hp -= dmg;
  e.flash = 1;
  const boss = e.kind === "boss";
  addFloater(w, e.x + (Math.random() * 10 - 5), e.y - (boss ? 60 : 30), `${dmg}`, crit ? "#fee761" : color, crit);
  if (Math.random() < 0.3) sfx.hit();
  if (e.hp > 0) return;
  e.alive = false;
  w.shake = Math.min(1, w.shake + (boss ? 1 : 0.28));
  burst(w, e.x, e.y - (boss ? 30 : 14), ["#ffffff", "#e43b44", "#feae34"], boss ? 22 : 7);
  const gold = Math.round((boss ? 220 : 12 + Math.floor(g.wave * 1.4)) * g.goldMul);
  g.gold += gold;
  addFloater(w, e.x, e.y - (boss ? 74 : 40), boss ? "BOSS DOWN" : `+${gold}G`, "#feae34", boss);
  if (boss) g.essence += 4;
}

const otherBug = (w: World, not: Enemy, x: number, reach: number) =>
  w.enemies.find((e) => e.alive && e.id !== not.id && Math.abs(e.x - x) < reach);

function nearest<T extends { alive: boolean; x: number; y: number }>(list: T[], x: number, y: number): [T | null, number] {
  let best: T | null = null;
  let bestD = Infinity;
  for (const item of list) {
    if (!item.alive) continue;
    const d = Math.abs(item.x - x) + Math.abs(item.y - y) * 0.25;
    if (d < bestD) { bestD = d; best = item; }
  }
  return [best, best ? Math.abs(best.x - x) : Infinity];
}

/** Fighters on the same side nudge apart in depth, so a melee forms ranks instead of one stack. */
function separate(list: { x: number; y: number; alive: boolean }[], dt: number) {
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (!b.alive || Math.abs(a.x - b.x) > 22 || Math.abs(a.y - b.y) > 16) continue;
      const push = (a.y >= b.y ? 1 : -1) * 34 * dt;
      a.y = Math.min(252, Math.max(162, a.y + push));
      b.y = Math.min(252, Math.max(162, b.y - push));
    }
  }
}

export function stepWorld(g: GameState, dt: number) {
  const w = g.world;
  advanceEffects(w, dt);

  for (const e of w.enemies) {
    if (!e.alive) continue;
    e.flash = Math.max(0, e.flash - dt * 5);
    e.swing = Math.max(0, e.swing - dt * 3);
    e.stun = Math.max(0, e.stun - dt);
    e.cd -= dt;
    e.moving = false;
    if (e.stun > 0) continue;
    const [target] = nearest(w.units, e.x, e.y);
    if (!target) {
      // Nobody left to fight: the bug marches into the pond, leaves the arena and costs hearts.
      e.x -= Math.max(60, e.speed * 1.5) * dt;
      e.moving = true;
      if (e.x <= POND_X) {
        const loss = e.kind === "boss" ? 3 : 1;
        e.alive = false;
        g.leaked += 1;
        g.baseHp = Math.max(0, g.baseHp - loss);
        w.shake = Math.min(1, w.shake + 0.5);
        addFloater(w, POND_X + 34, e.y - 24, `-${loss} HEART`, "#e43b44", true);
        sfx.hurt();
      }
      continue;
    }
    const dist = Math.abs(target.x - e.x);
    if (dist > e.range) {
      e.x += Math.sign(target.x - e.x) * Math.min(dist - e.range, e.speed * dt);
      // Close most of the gap but keep some depth, so the brawl stays readable instead of one pile.
      if (Math.abs(target.y - e.y) > LANE) e.y += Math.sign(target.y - e.y) * dt * 16;
      e.moving = true;
    } else if (e.cd <= 0) {
      e.cd = e.cdMax;
      e.swing = 1;
      const dmg = e.atk * (0.85 + Math.random() * 0.3);
      if (e.ranged) {
        w.projectiles.push({ id: nextId(), x: e.x - 10, y: e.y - 24, dmg, kind: "sting", hostile: true, target: target.id, dir: -1, life: 1.6, perk: null });
      } else {
        hurtUnit(g, target, dmg);
      }
    }
  }

  for (const u of w.units) {
    if (!u.alive) continue;
    u.cd -= dt;
    u.moving = false;
    const [target, dist] = nearest(w.enemies, u.x, u.y);
    if (!target) continue;
    const def = defOf(u);
    if (dist > u.range) {
      u.x += Math.sign(target.x - u.x) * Math.min(dist - u.range, def.speed * dt);
      if (!def.shot && Math.abs(target.y - u.y) > LANE) u.y += Math.sign(target.y - u.y) * dt * 20;
      u.moving = true;
      continue;
    }
    if (u.cd > 0) continue;
    u.cd = u.cdMax;
    u.swing = 1;
    u.swings += 1;
    const perk = u.branch?.id ?? (u.heroId ? `hero-${u.heroId}` : null);
    const crit = Math.random() < (perk === "deadeye" ? 0.25 : 0.08);
    let dmg = Math.max(1, Math.round(u.atk * (0.85 + Math.random() * 0.3) * (crit ? 3 : 1)));
    if (def.shot) {
      w.projectiles.push({ id: nextId(), x: u.x + 8, y: u.y - 16, dmg, kind: def.shot, hostile: false, target: target.id, dir: 1, life: 1.6, perk });
      continue;
    }
    if (perk === "shade" && target.hp / target.maxHp < 0.15) dmg = Math.ceil(target.hp);
    if (perk === "dread" && u.charged) {
      u.charged = false;
      dmg = Math.round(dmg * 2.2);
      target.stun = Math.max(target.stun, 1);
    }
    if (perk === "hero-bull") target.stun = Math.max(target.stun, 0.6);
    hitEnemy(g, target, dmg, crit);
    if (perk === "veil" && target.alive && target.hp / target.maxHp < 0.5) hitEnemy(g, target, dmg, false);
    if (perk === "angel") hitEnemy(g, target, Math.max(1, Math.round(dmg * 0.4)), false, "#f77622");
    if (perk === "beast") {
      u.hp = Math.min(u.maxHp, u.hp + Math.round(dmg * 0.18));
      const other = otherBug(w, target, u.x, u.range + 24);
      if (other) hitEnemy(g, other, Math.round(dmg * 0.6), false);
    }
    if (perk === "lance") {
      const other = otherBug(w, target, target.x, 70);
      if (other) hitEnemy(g, other, Math.round(dmg * 0.6), false);
    }
    if (perk === "paladin" && u.swings % 3 === 0) {
      const weakest = w.units.filter((ally) => ally.alive && ally.hp < ally.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (weakest) {
        const heal = Math.round(weakest.maxHp * 0.08);
        weakest.hp = Math.min(weakest.maxHp, weakest.hp + heal);
        addFloater(w, weakest.x, weakest.y - 30, `+${heal}`, "#63c74d");
      }
    }
    if (perk === "harlequin" && Math.random() < 0.2) {
      g.gold += 5;
      addFloater(w, target.x, target.y - 44, "+5G", "#feae34");
    }
    if (!target.alive) u.kills += 1;
  }

  separate(w.units, dt);
  separate(w.enemies, dt);

  for (const p of w.projectiles) {
    p.life -= dt;
    const target = p.hostile ? w.units.find((u) => u.id === p.target && u.alive) : w.enemies.find((e) => e.id === p.target && e.alive);
    if (!target) {
      p.x += p.dir * 260 * dt;
      p.life -= dt;
      continue;
    }
    const dx = target.x - p.x;
    const dy = target.y - 16 - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.dir = Math.sign(dx) || p.dir;
    p.x += (dx / d) * 260 * dt;
    p.y += (dy / d) * 260 * dt;
    if (Math.abs(dx) > 8) continue;
    p.life = -1;
    if (p.hostile) {
      hurtUnit(g, target as Unit, p.dmg);
      continue;
    }
    const bug = target as Enemy;
    hitEnemy(g, bug, p.dmg, false);
    const half = Math.max(1, Math.round(p.dmg * 0.5));
    if (p.perk === "gale" || p.perk === "hex") {
      const other = otherBug(w, bug, bug.x, 60);
      if (other) hitEnemy(g, other, half, false, "#2ce8f5");
    } else if (p.perk === "arcanist" || p.perk === "hero-wizard") {
      for (const other of w.enemies) if (other.alive && other.id !== bug.id && Math.abs(other.x - bug.x) < 40) hitEnemy(g, other, half, false, "#2ce8f5");
    }
  }
  w.projectiles = w.projectiles.filter((p) => p.life > 0);
  w.enemies = w.enemies.filter((e) => e.alive);
}

/* ================================================================
   RUN SETUP AND SAVED PROGRESS
================================================================ */

export interface Actions {
  startRun: (stageIdx: number, heroId: string) => void;
  unlockHero: (heroId: string) => void;
  spin: () => void;
  nudge: (col: number) => void;
  armBlast: () => void;
  blast: (cell: number) => void;
  startWave: () => void;
  select: (id: number | null) => void;
  absorb: (carryId: number) => void;
  absorbAll: (carryId: number) => void;
  chooseBranch: (b: Branch) => void;
  chooseCore: (c: CoreDef) => void;
  buyItem: (i: ItemDef) => void;
  rerollShop: () => void;
  claimQuest: (id: string) => void;
  buyResearch: (id: string) => void;
  nextWave: () => void;
  togglePin: (id: number) => void;
  setPaused: (paused: boolean) => void;
  cycleSpeed: () => void;
  useSupply: (kind: "gold" | "essence") => void;
}

const QUESTS = [
  { id: "q-spin", text: "Spin the board 12 times", target: 12, reward: "+120 gold" },
  { id: "q-absorb", text: "Absorb 6 companions", target: 6, reward: "+1 free spin" },
  { id: "q-wave", text: "Clear 3 waves", target: 3, reward: "+200 gold" },
];

interface Saved {
  gems: number;
  research: Record<string, number>;
  unlocked: string[];
  hero: string;
}

const starters = () => HEROES.filter((hero) => hero.cost === 0).map((hero) => hero.id);

function loadSaved(): Saved {
  const saved: Saved = { gems: 0, research: {}, unlocked: starters(), hero: HEROES[0].id };
  try {
    saved.gems = Math.max(0, parseInt(localStorage.getItem("frogue.gems") ?? "0", 10) || 0);
    const research: unknown = JSON.parse(localStorage.getItem("frogue.research") ?? "{}");
    for (const def of RESEARCH) {
      const value = (research as Record<string, unknown> | null)?.[def.id];
      if (typeof value === "number" && Number.isFinite(value)) saved.research[def.id] = Math.max(0, Math.min(def.max, Math.floor(value)));
    }
    const heroes: unknown = JSON.parse(localStorage.getItem("frogue.heroes") ?? "[]");
    if (Array.isArray(heroes)) for (const id of heroes) if (HEROES.some((hero) => hero.id === id) && !saved.unlocked.includes(id)) saved.unlocked.push(id);
    const hero = localStorage.getItem("frogue.hero");
    if (hero && saved.unlocked.includes(hero)) saved.hero = hero;
  } catch {
    /* Storage can be disabled or hold junk; start fresh. */
  }
  return saved;
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(`frogue.${key}`, value);
  } catch {
    /* Storage can be disabled. */
  }
}

function refreshShop(s: GameState) {
  const pool = ITEMS.filter((item) => !s.items.some(({ id }) => id === item.id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  s.itemPool = pool.slice(0, 4);
}

function createRun(stageIdx: number, saved: Saved): GameState {
  const heroDef = saved.unlocked.includes(saved.hero) ? heroById(saved.hero) : HEROES[0];
  const research = saved.research;
  const s: GameState = {
    started: false,
    phase: "prepare",
    stageIdx,
    heroId: heroDef.id,
    hero: blankUnit("warrior", "normal", heroDef.id),
    wave: 1,
    gold: 420 + (research.supply ?? 0) * 120,
    essence: 4,
    gems: saved.gems,
    unlocked: saved.unlocked,
    baseHp: heroDef.hearts,
    baseMax: heroDef.hearts,
    spinMax: 6,
    spinsLeft: 6,
    spinCost: 100,
    totalSpins: 0,
    grid: ["archer", "spearman", "warrior", "cavalry", "archer", "mage", "spearman", "warrior", "cavalry"],
    spinning: false,
    freeSpin: false,
    nudgeMax: 1,
    nudgesLeft: 1,
    blastArmed: false,
    blastUsed: false,
    usedSupply: false,
    usedTonic: false,
    paused: false,
    speed: 1,
    armyMax: 7 + (research.army ?? 0),
    units: [],
    cores: [],
    items: [],
    itemPool: [],
    coreCountdown: 5,
    coreOffer: null,
    promotion: null,
    odds: oddsFromResearch(research),
    oddsBonus: 0,
    atkMul: 1,
    hpMul: 1,
    goldMul: 1,
    rangeAdd: 0,
    cdMul: 1,
    selected: null,
    log: [],
    world: emptyWorld(),
    bugsTotal: 0,
    leaked: 0,
    lastLines: [],
    quests: QUESTS.map((q) => ({ ...q, progress: 0, claimed: false })),
    research,
    runGems: 0,
    result: null,
    tick: 0,
  };
  // Hero perks. The text for each lives in HEROES[].perk.
  if (heroDef.id === "knight") s.hpMul += 0.15;
  if (heroDef.id === "wizard") s.oddsBonus += 6;
  if (heroDef.id === "rogue") { s.nudgeMax = 2; s.freeSpin = true; }
  if (heroDef.id === "ranger") { s.spinMax = 7; s.rangeAdd += 20; }
  if (heroDef.id === "king") { s.gold += 200; s.goldMul = 1.25; s.armyMax += 1; }
  s.spinsLeft = s.spinMax;
  s.nudgesLeft = s.nudgeMax;
  s.units = (["archer", "warrior", "spearman"] as const).map((cls) => blankUnit(cls, "normal", null));
  recomputeStats(s);
  for (const u of [s.hero, ...s.units]) u.hp = u.maxHp;
  s.world.enemies = buildWave(s);
  s.bugsTotal = s.world.enemies.length;
  layoutUnits(s);
  refreshShop(s);
  pushLog(s, `${heroDef.name} enters ${STAGES[stageIdx].name}.`);
  return s;
}

/* ---- spin resolution: every winning line summons a companion ---- */

function resolveSpin(s: GameState) {
  const lines = evalLines(s.grid);
  s.lastLines = lines.map((l) => PAYLINES.indexOf(l.line));
  if (lines.length === 0) {
    pushLog(s, "No line. Nudge a reel or spin again.");
    return;
  }
  const jackpot = isJackpot(s.grid);
  const crossing = new Set<number>();
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[i].cells.some((c) => lines[j].cells.includes(c))) { crossing.add(i); crossing.add(j); }
    }
  }
  const crossed = s.cores.some((c) => c.id === "golden-lever");
  const tiers: Rarity[] = ["normal", "advanced", "rare", "legendary", "prism"];
  const summoned: Unit[] = [];
  lines.forEach((line, i) => {
    if (s.units.length + summoned.length >= s.armyMax) return;
    let rarity = rollRarity(s.odds, s.oddsBonus + (jackpot ? 25 : 0));
    if (crossed && crossing.has(i)) rarity = tiers[Math.min(tiers.indexOf(rarity) + 1, tiers.length - 1)];
    summoned.push(newUnit(line.cls, rarity));
  });
  if (jackpot && summoned.length) summoned[summoned.length - 1].rarity = "prism";
  s.units.push(...summoned);
  recomputeStats(s);
  for (const u of summoned) u.hp = u.maxHp;
  layoutUnits(s);

  const names = summoned.length ? summoned.map((u) => defOf(u).name).join(", ") : "Army full";
  const count = `${lines.length} winning ${lines.length === 1 ? "line" : "lines"}`;
  if (jackpot) {
    s.world.shake = 1;
    s.world.flash = 1;
    s.world.banner = { text: "JACKPOT", sub: "ALL EIGHT LINES PAY", life: 3, color: "#fee761" };
    s.essence += 2;
    s.freeSpin = true;
    s.spinsLeft += 1;
    sfx.jackpot();
  } else if (lines.length >= 5) {
    s.essence += 2;
    s.world.banner = { text: `${lines.length} LINES`, sub: "+2 DEW", life: 2, color: "#2ce8f5" };
    sfx.win();
  } else {
    s.world.shake = 0.35;
    s.world.banner = { text: names.toUpperCase(), sub: summoned.length ? "JOINS THE FIGHT" : "ABSORB A COMPANION TO MAKE ROOM", life: 1.8, color: "#fee761" };
    sfx.win();
  }
  if (summoned.length) sfx.croak();
  pushLog(s, `${count}: ${names}.`);
}

/* ================================================================
   REACT HOOK
================================================================ */

export function useGame() {
  const gref = useRef<GameState>(null!);
  if (!gref.current) gref.current = createRun(0, loadSaved());
  const [, force] = useReducer((x: number) => x + 1, 0);
  const g = gref.current;
  const spinTimer = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      const s = gref.current;
      if (s.phase === "battle" && !s.paused) {
        for (let i = 0; i < s.speed; i++) stepWorld(s, dt);
        if (s.baseHp <= 0) {
          s.phase = "defeat";
          s.result = { won: false, wave: s.wave, gems: s.runGems, gold: 0, final: false, leaked: s.leaked };
          sfx.defeat();
          force();
        } else if (s.world.enemies.length === 0) {
          const stage = STAGES[s.stageIdx];
          const final = s.wave === stage.waves;
          const interest = Math.min(5, Math.floor(s.gold / 100)) * 4 * (s.research.interest ?? 0);
          const saved = s.cores.some((c) => c.id === "coin-sack") ? s.spinsLeft * 45 : 0;
          const gold = 400 + s.wave * 30 + interest + saved;
          const gems = 8 + s.wave + (final ? 60 : 0);
          s.phase = "clear";
          s.gold += gold;
          s.essence += s.wave % 5 === 0 ? 5 : 3;
          s.runGems += gems;
          s.gems += gems;
          store("gems", String(s.gems));
          const q = s.quests.find((x) => x.id === "q-wave");
          if (q && !q.claimed) q.progress = Math.min(q.target, q.progress + 1);
          s.result = { won: true, wave: s.wave, gems, gold, final, leaked: s.leaked };
          pushLog(s, `Wave ${s.wave} cleared: +${gold} gold.`);
          sfx.win();
          refreshShop(s);
          force();
        } else if (t - s.tick >= 100) {
          s.tick = t;
          force();
        }
      } else if (!s.paused) {
        advanceEffects(s.world, dt);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (spinTimer.current) window.clearTimeout(spinTimer.current);
    };
  }, []);

  const actions = useMemo<Actions>(() => {
    const busy = (s: GameState) => s.phase !== "prepare" || s.spinning || s.paused || Boolean(s.coreOffer || s.promotion);
    const quest = (s: GameState, id: string) => {
      const q = s.quests.find((x) => x.id === id);
      if (q && !q.claimed) q.progress = Math.min(q.target, q.progress + 1);
    };
    /** Fold one companion into the carry. Returns true when the carry earns a promotion. */
    const fold = (s: GameState, carry: Unit, fodder: Unit) => {
      carry.absorb += 1;
      s.units = s.units.filter((u) => u.id !== fodder.id);
      quest(s, "q-absorb");
      const stars = carry.absorb >= 12 ? 3 : carry.absorb >= 5 ? 2 : 1;
      if (stars <= carry.stars) return false;
      carry.stars = stars;
      if (!carry.branch) s.promotion = { unitId: carry.id, options: CLASSES[carry.cls].branches };
      return Boolean(s.promotion);
    };
    const fodderFor = (s: GameState, carryId: number) =>
      s.units.filter((u) => u.id !== carryId && !u.pinned).sort((a, b) => RARITIES[a.rarity].mul * (1 + a.absorb) - RARITIES[b.rarity].mul * (1 + b.absorb));

    return {
      startRun: (stageIdx, heroId) => {
        const old = gref.current;
        if (!STAGES[stageIdx] || !old.unlocked.includes(heroId)) return;
        enableAudio();
        if (spinTimer.current) window.clearTimeout(spinTimer.current);
        store("hero", heroId);
        gref.current = { ...createRun(stageIdx, { gems: old.gems, research: old.research, unlocked: old.unlocked, hero: heroId }), speed: old.speed, started: true };
        force();
      },

      unlockHero: (heroId) => {
        const s = gref.current;
        const hero = HEROES.find((entry) => entry.id === heroId);
        if (!hero || s.unlocked.includes(heroId) || s.gems < hero.cost) return;
        s.gems -= hero.cost;
        s.unlocked = [...s.unlocked, heroId];
        store("gems", String(s.gems));
        store("heroes", JSON.stringify(s.unlocked));
        sfx.win();
        force();
      },

      spin: () => {
        const s = gref.current;
        if (busy(s)) return;
        if (s.spinsLeft <= 0) { pushLog(s, "No spins left this wave. Time to fight."); force(); return; }
        if (s.gold < s.spinCost && !s.freeSpin) { pushLog(s, "Not enough gold to spin."); force(); return; }
        enableAudio();
        sfx.reel();
        s.spinning = true;
        s.lastLines = [];
        if (!s.freeSpin) s.gold -= s.spinCost;
        s.freeSpin = false;
        s.spinsLeft -= 1;
        s.totalSpins += 1;
        s.spinCost += 50;
        s.blastArmed = false;
        quest(s, "q-spin");

        // Roll the result now, reveal it once the reels stop.
        const grid: ClassId[] = [];
        for (let i = 0; i < 9; i++) grid.push(rollSymbol());
        if (s.totalSpins === 1) grid[1] = grid[2] = grid[0];
        if (s.cores.some((c) => c.id === "torn-note") && s.totalSpins % 6 === 0) grid[Math.floor(Math.random() * 9)] = "jester";
        s.grid = grid;

        if (spinTimer.current) window.clearTimeout(spinTimer.current);
        spinTimer.current = window.setTimeout(() => {
          const st = gref.current;
          st.spinning = false;
          sfx.stop();
          resolveSpin(st);
          if (st.totalSpins >= st.coreCountdown && st.cores.length < CORES.length && !st.coreOffer) {
            const pool = CORES.filter((c) => !st.cores.some((x) => x.id === c.id));
            st.coreOffer = pool.sort(() => Math.random() - 0.5).slice(0, 3);
            st.coreCountdown = st.totalSpins + 10;
          }
          force();
        }, 820);
        force();
      },

      nudge: (col) => {
        const s = gref.current;
        if (busy(s) || col < 0 || col > 2) return;
        if (s.nudgesLeft <= 0) { pushLog(s, "No nudges left this wave."); force(); return; }
        enableAudio();
        sfx.stop();
        const ids = [col, col + 3, col + 6];
        const last = s.grid[ids[2]];
        s.grid[ids[2]] = s.grid[ids[1]];
        s.grid[ids[1]] = s.grid[ids[0]];
        s.grid[ids[0]] = last;
        s.lastLines = [];
        if (evalLines(s.grid).length > 0) {
          s.nudgesLeft -= 1;
          resolveSpin(s);
          pushLog(s, "Nudge hit a line.");
        } else {
          pushLog(s, "Nudge missed. It stays free.");
        }
        force();
      },

      armBlast: () => {
        const s = gref.current;
        if (s.phase !== "prepare" || s.spinning || s.blastUsed) return;
        s.blastArmed = !s.blastArmed;
        if (s.blastArmed) pushLog(s, "Pick a symbol on the board to reroll.");
        force();
      },

      blast: (cell) => {
        const s = gref.current;
        if (!s.blastArmed || s.blastUsed || s.spinning || s.paused) return;
        const sym = s.grid[cell];
        if (!sym || s.grid.filter((x) => x === sym).length < 2) {
          pushLog(s, "Pick a symbol that appears at least twice.");
          force();
          return;
        }
        for (let i = 0; i < 9; i++) if (s.grid[i] === sym) s.grid[i] = rollSymbol();
        s.blastArmed = false;
        s.blastUsed = true;
        s.lastLines = [];
        sfx.absorb();
        resolveSpin(s);
        force();
      },

      startWave: () => {
        const s = gref.current;
        if (busy(s)) return;
        enableAudio();
        const enemies = s.world.enemies;
        s.world = emptyWorld();
        s.world.enemies = enemies;
        s.bugsTotal = enemies.length;
        s.leaked = 0;
        layoutUnits(s);
        for (const u of s.world.units) {
          u.hp = u.maxHp;
          u.alive = true;
          u.charged = true;
          u.swings = 0;
          u.cd = Math.random() * 0.6;
        }
        const kind = waveKind(s.wave);
        s.world.banner = {
          text: kind === "boss" ? "BOSS BATTLE" : kind === "elite" ? "ELITE BATTLE" : `WAVE ${s.wave}`,
          sub: STAGES[s.stageIdx].name.toUpperCase(),
          life: 2.2,
          color: kind === "normal" ? "#fee761" : "#e43b44",
        };
        s.phase = "battle";
        s.selected = null;
        s.blastArmed = false;
        pushLog(s, `Wave ${s.wave} begins.`);
        force();
      },

      nextWave: () => {
        const s = gref.current;
        if (s.phase !== "clear") return;
        s.wave += 1;
        s.phase = "prepare";
        s.spinsLeft = s.spinMax;
        s.spinCost = 100;
        s.nudgesLeft = s.nudgeMax;
        s.freeSpin = s.freeSpin || s.heroId === "rogue";
        s.blastArmed = false;
        s.blastUsed = false;
        s.lastLines = [];
        s.selected = null;
        s.result = null;
        s.world = emptyWorld();
        // Fallen companions are gone for good; the hero gets back up.
        s.units = s.units.filter((u) => u.alive);
        s.hero.alive = true;
        recomputeStats(s);
        for (const u of [s.hero, ...s.units]) u.hp = u.maxHp;
        s.world.enemies = buildWave(s);
        s.bugsTotal = s.world.enemies.length;
        layoutUnits(s);
        pushLog(s, `Prepare for wave ${s.wave}.`);
        force();
      },

      select: (id) => {
        gref.current.selected = id;
        force();
      },

      absorb: (carryId) => {
        const s = gref.current;
        if (busy(s)) return;
        const carry = s.units.find((u) => u.id === carryId);
        const fodder = fodderFor(s, carryId)[0];
        if (!carry || !fodder) return;
        fold(s, carry, fodder);
        recomputeStats(s);
        layoutUnits(s);
        sfx.absorb();
        addFloater(s.world, carry.x, carry.y - 34, "ABSORB", "#fee761");
        pushLog(s, `${unitName(fodder)} absorbed into ${unitName(carry)}.`);
        force();
      },

      absorbAll: (carryId) => {
        const s = gref.current;
        if (busy(s)) return;
        const carry = s.units.find((u) => u.id === carryId);
        if (!carry) return;
        let count = 0;
        for (const fodder of fodderFor(s, carryId)) {
          count += 1;
          if (fold(s, carry, fodder)) break;
        }
        if (!count) return;
        recomputeStats(s);
        layoutUnits(s);
        sfx.absorb();
        addFloater(s.world, carry.x, carry.y - 34, "ABSORB", "#fee761");
        pushLog(s, `${count} ${count === 1 ? "companion" : "companions"} absorbed into ${unitName(carry)}.`);
        force();
      },

      chooseBranch: (b) => {
        const s = gref.current;
        const u = s.units.find((x) => x.id === s.promotion?.unitId);
        if (u) {
          pushLog(s, `${defOf(u).name} promoted to ${b.name}.`);
          u.branch = b;
          if (b.id === "fool") s.oddsBonus += 5;
        }
        s.promotion = null;
        recomputeStats(s);
        sfx.win();
        force();
      },

      chooseCore: (c) => {
        const s = gref.current;
        if (!s.coreOffer?.includes(c)) return;
        s.cores.push(c);
        s.coreOffer = null;
        if (c.id === "weighted-faces") {
          s.odds.advanced += 4;
          s.odds.rare += 2.2;
          s.odds.legendary += 0.5;
        }
        recomputeStats(s);
        pushLog(s, `Relic claimed: ${c.name}.`);
        sfx.win();
        force();
      },

      buyItem: (item) => {
        const s = gref.current;
        if (s.phase !== "prepare" || s.essence < item.cost || !s.itemPool.includes(item)) return;
        s.essence -= item.cost;
        s.items.push(item);
        s.itemPool = s.itemPool.filter((entry) => entry.id !== item.id);
        if (item.id === "whetstone") s.atkMul += 0.12;
        if (item.id === "ironhide") s.hpMul += 0.15;
        if (item.id === "longscope") s.rangeAdd += 18;
        if (item.id === "banner") { s.armyMax += 1; s.atkMul += 0.08; }
        if (item.id === "loaded-die") s.oddsBonus += 3;
        if (item.id === "heartstone") { s.baseMax += 1; s.baseHp = Math.min(s.baseMax, s.baseHp + 1); }
        if (item.id === "war-drum") s.cdMul *= 0.88;
        if (item.id === "spyglass") s.gold += 60;
        recomputeStats(s);
        pushLog(s, `Bought ${item.name}.`);
        sfx.coin();
        force();
      },

      rerollShop: () => {
        const s = gref.current;
        if (s.phase !== "prepare" || s.gold < 60) return;
        s.gold -= 60;
        refreshShop(s);
        sfx.click();
        force();
      },

      claimQuest: (id) => {
        const s = gref.current;
        const q = s.quests.find((x) => x.id === id);
        if (!q || q.claimed || q.progress < q.target) return;
        q.claimed = true;
        if (id === "q-spin") s.gold += 120;
        if (id === "q-absorb") { s.freeSpin = true; s.spinsLeft += 1; }
        if (id === "q-wave") s.gold += 200;
        sfx.coin();
        force();
      },

      buyResearch: (id) => {
        const s = gref.current;
        const def = RESEARCH.find((entry) => entry.id === id);
        const level = s.research[id] ?? 0;
        if (!def || level >= def.max || s.gems < def.cost) return;
        s.gems -= def.cost;
        s.research = { ...s.research, [id]: level + 1 };
        store("research", JSON.stringify(s.research));
        store("gems", String(s.gems));
        sfx.coin();
        force();
      },

      togglePin: (id) => {
        const unit = gref.current.units.find((u) => u.id === id);
        if (!unit) return;
        unit.pinned = !unit.pinned;
        force();
      },

      setPaused: (paused) => {
        if (gref.current.paused === paused) return;
        gref.current.paused = paused;
        force();
      },

      cycleSpeed: () => {
        const s = gref.current;
        s.speed = s.speed === 3 ? 1 : s.speed === 1 ? 2 : 3;
        force();
      },

      useSupply: (kind) => {
        const s = gref.current;
        if (s.phase !== "prepare" || s.spinning) return;
        if (kind === "gold" && !s.usedSupply) {
          s.usedSupply = true;
          s.gold += 80;
          pushLog(s, "Gold pouch: +80 gold.");
        } else if (kind === "essence" && !s.usedTonic) {
          s.usedTonic = true;
          s.essence += 2;
          pushLog(s, "Dew flask: +2 dew.");
        } else return;
        sfx.coin();
        force();
      },
    };
  }, []);

  return { g, gref, actions };
}
