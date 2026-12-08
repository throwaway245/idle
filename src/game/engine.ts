import { useEffect, useMemo, useReducer, useRef } from "react";
import {
  CLASSES,
  CORES,
  ITEMS,
  PAYLINES,
  RARITIES,
  RESEARCH,
  STAGES,
  evalLines,
  isJackpot,
  oddsFromResearch,
  rollRarity,
  rollSymbol,
  type Branch,
  type ClassId,
  type CoreDef,
  type ItemDef,
  type Odds,
  type Rarity,
} from "./data";

/* ================================================================
   WORLD — everything the battlefield canvas draws
================================================================ */

export interface Unit {
  id: number;
  cls: ClassId;
  rarity: Rarity;
  stars: number;
  absorb: number;
  absorbXp: number;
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
  bob: number;
  summon: number;
  alive: boolean;
  kills: number;
  pinned: boolean;
}

export interface Enemy {
  id: number;
  kind: "slime" | "bat" | "skeleton" | "brute" | "boss";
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
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  kind: "arrow" | "bolt" | "spear";
  target: number;
  life: number;
  pierce: number;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  vy: number;
  scale: number;
}

export interface World {
  units: Unit[];
  enemies: Enemy[];
  projectiles: Projectile[];
  floaters: Floater[];
  shake: number;
  time: number;
  flash: number;
  damageDealt: number;
  banner: { text: string; sub: string; life: number; color: string } | null;
}

export function emptyWorld(): World {
  return {
    units: [],
    enemies: [],
    projectiles: [],
    floaters: [],
    shake: 0,
    time: 0,
    flash: 0,
    damageDealt: 0,
    banner: null,
  };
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
  if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t + dur);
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
    [523, 659, 784, 1046, 1318].forEach((f, i) =>
      setTimeout(() => tone(f, 0.22, "square", 0.09), i * 110),
    );
  },
  hit: () => tone(180, 0.05, "sawtooth", 0.035, -60),
  hurt: () => tone(110, 0.12, "sawtooth", 0.05, -40),
  absorb: () => tone(300, 0.16, "triangle", 0.06, 260),
  coin: () => tone(980, 0.06, "square", 0.05, 320),
  defeat: () => {
    [330, 294, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.09), i * 200));
  },
};

/* ================================================================
   GAME STATE
================================================================ */

export type Phase = "prepare" | "battle" | "clear" | "defeat";

export interface GameState {
  phase: Phase;
  stageIdx: number;
  wave: number;
  gold: number;
  essence: number;
  originite: number;
  baseHp: number;
  baseMax: number;
  spinsLeft: number;
  spinCost: number;
  spinsUsed: number;
  totalSpins: number;
  grid: ClassId[];
  spinning: boolean;
  freeSpin: boolean;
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
  speedMul: number;
  rangeAdd: number;
  cdMul: number;
  selected: number | null;
  log: string[];
  world: World;
  lastLines: number[];
  lastSummons: Unit[];
  jackpotTimer: number;
  quests: { id: string; text: string; target: number; progress: number; claimed: boolean; reward: string }[];
  research: Record<string, number>;
  runOriginite: number;
  result: { won: boolean; wave: number; originite: number } | null;
  autoNext: boolean;
  tick: number;
}

let uid = 1;
export const nextId = () => uid++;

export function newUnit(cls: ClassId, rarity: Rarity, g: GameState): Unit {
  const def = CLASSES[cls];
  const rmul = RARITIES[rarity].mul;
  const coreMul = 1 + (g.cores.some((c) => c.id === "blood-ledger") ? 0.1 * g.cores.length : 0);
  const maxHp = Math.round(def.hp * rmul * g.hpMul * coreMul);
  return {
    id: nextId(),
    cls,
    rarity,
    stars: 1,
    absorb: 0,
    absorbXp: 0,
    branch: null,
    hp: maxHp,
    maxHp,
    atk: def.atk * rmul * g.atkMul * coreMul,
    range: def.range + g.rangeAdd,
    cd: 0,
    cdMax: def.cooldown * g.cdMul,
    x: 0,
    y: 0,
    flash: 0,
    swing: 0,
    bob: Math.random() * Math.PI * 2,
    summon: 0.5,
    alive: true,
    kills: 0,
    pinned: false,
  };
}

function pushLog(g: GameState, msg: string) {
  g.log = [msg, ...g.log].slice(0, 40);
}

function addFloater(w: World, x: number, y: number, text: string, color: string, scale = 1) {
  w.floaters.push({ x, y, text, color, life: 1, vy: -16, scale });
}

export function recomputeStats(g: GameState) {
  for (const u of g.units) {
    const def = CLASSES[u.cls];
    const rmul = RARITIES[u.rarity].mul;
    const starMul = 1 + (u.stars - 1) * 0.45;
    const absorbMul = 1 + u.absorb * 0.055;
    const branchAtk = u.branch ? u.branch.atk : 1;
    const branchHp = u.branch ? u.branch.hp : 1;
    const coreMul = 1 + (g.cores.some((c) => c.id === "blood-ledger") ? 0.1 * g.cores.length : 0);
    const ratio = u.hp / u.maxHp;
    u.maxHp = Math.round(def.hp * rmul * starMul * absorbMul * g.hpMul * branchHp * coreMul);
    u.hp = Math.max(1, Math.round(u.maxHp * ratio));
    u.atk = def.atk * rmul * starMul * absorbMul * g.atkMul * branchAtk * coreMul;
    u.range = (u.branch ? u.branch.range : def.range) + g.rangeAdd;
    u.cdMax = def.cooldown * g.cdMul;
  }
}

/* ================================================================
   WAVE GENERATION
================================================================ */

export function buildWave(g: GameState): Enemy[] {
  const w = g.wave;
  const boss = w % 10 === 0;
  const judgement = w % 5 === 0;
  const count = boss ? 3 + Math.floor(w / 6) : Math.min(4 + Math.floor(w * 0.75), 15);
  const hpBase = 34 * (1 + w * 0.20) * (1 + g.stageIdx * 0.14) * (judgement ? 1.35 : 1);
  const atkBase = 6 + w * 1.55;
  const out: Enemy[] = [];
  const approach = [[240, 159], [278, 151], [291, 137], [302, 154], [287, 165]];
  for (let i = 0; i < count; i++) {
    let kind: Enemy["kind"] = "slime";
    const r = Math.random();
    if (w >= 8 && r > 0.86) kind = "brute";
    else if (w >= 4 && r > 0.62) kind = "skeleton";
    else if (w >= 2 && r > 0.42) kind = "bat";
    const hpMul = kind === "brute" ? 2.6 : kind === "skeleton" ? 1.5 : kind === "bat" ? 0.7 : 1;
    const hp = Math.round(hpBase * hpMul);
    const [x, y] = approach[i % approach.length];
    out.push({
      id: nextId(),
      kind,
      hp,
      maxHp: hp,
      atk: Math.round(atkBase * (kind === "brute" ? 1.8 : kind === "bat" ? 0.8 : 1)),
      range: kind === "bat" ? 90 : kind === "brute" ? 20 : 18,
      speed: kind === "bat" ? 16 : kind === "brute" ? 7 : 10,
      cd: Math.random() * 1.2,
      cdMax: kind === "bat" ? 1.1 : 1.35,
      x: x + Math.floor(i / 5) * 55 + Math.random() * 5,
      y,
      flash: 0,
      swing: 0,
      stun: 0,
      alive: true,
    });
  }
  if (boss) {
    const hp = Math.round(hpBase * 13);
    out.push({
      id: nextId(),
      kind: "boss",
      hp,
      maxHp: hp,
      atk: Math.round(atkBase * 3.2),
      range: 26,
      speed: 5,
      cd: 2,
      cdMax: 2.2,
      x: 296,
      y: 153,
      flash: 0,
      swing: 0,
      stun: 0,
      alive: true,
    });
  }
  return out;
}

/* ================================================================
   SIMULATION
================================================================ */

const GROUND_X = 34;

/** place the roster in a two-rank formation on the friendly side */
export function layoutUnits(s: GameState) {
  const formation = [[62,142],[107,149],[51,161],[89,168],[130,158],[115,139],[70,153],[135,167]];
  for (let i = 0; i < s.units.length; i++) {
    const u = s.units[i];
    const [x, y] = formation[i % formation.length];
    u.x = x + Math.floor(i / formation.length) * 15;
    u.y = y - Math.floor(i / formation.length) * 7;
  }
}

function advanceEffects(w: World, dt: number) {
  w.time += dt;
  w.shake = Math.max(0, w.shake - dt * 6);
  w.flash = Math.max(0, w.flash - dt * 3);
  if (w.banner) {
    w.banner.life -= dt;
    if (w.banner.life <= 0) w.banner = null;
  }

  for (const u of w.units) {
    if (!u.alive) continue;
    u.flash = Math.max(0, u.flash - dt * 5);
    u.swing = Math.max(0, u.swing - dt * 3);
    u.summon = Math.max(0, u.summon - dt * 1.6);
    u.bob += dt * 2.2;
  }
  for (const f of w.floaters) {
    f.life -= dt * 1.15;
    f.y += f.vy * dt;
    f.vy += 22 * dt;
  }
  w.floaters = w.floaters.filter((f) => f.life > 0);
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

    // find nearest living ally
    let best: Unit | null = null;
    let bestD = Infinity;
    for (const u of w.units) {
      if (!u.alive) continue;
      const d = Math.abs(u.x - e.x) + Math.abs(u.y - e.y) * 0.25;
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    const targetX = best ? best.x : GROUND_X;
    const dist = Math.abs(targetX - e.x);
    if (e.stun <= 0) {
      if (dist > e.range) {
        e.x += Math.sign(targetX - e.x) * e.speed * 2.1 * dt;
        if (best && e.kind !== "bat") e.y += Math.sign(best.y - e.y) * Math.min(Math.abs(best.y - e.y), dt * 4);
      } else if (e.cd <= 0) {
        e.cd = e.cdMax;
        e.swing = 1;
        if (best) {
          const dmg = Math.max(1, Math.round(e.atk * (0.85 + Math.random() * 0.3)));
          best.hp -= dmg;
          best.flash = 1;
          addFloater(w, best.x + 4, best.y - 6, `${dmg}`, "#E2705C", 1);
          if (Math.random() < 0.35) sfx.hurt();
          if (best.hp <= 0) {
            best.alive = false;
            addFloater(w, best.x, best.y - 14, "DOWN", "#B23A2E", 1);
          }
        } else {
          // battering the gate
          g.baseHp = g.wave % 5 === 0 ? 0 : Math.max(0, g.baseHp - 1);
          addFloater(w, GROUND_X, 140, "-1", "#B23A2E", 2);
          sfx.hurt();
        }
      }
    }
    if (e.x < GROUND_X - 2) e.x = GROUND_X - 2;
  }

  // units attack
  for (const u of w.units) {
    if (!u.alive) continue;
    u.cd -= dt;
    let best: Enemy | null = null;
    let bestD = Infinity;
    for (const e of w.enemies) {
      if (!e.alive) continue;
      const d = Math.abs(e.x - u.x);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (!best) continue;
    if (bestD > u.range) {
      u.x += Math.sign(best.x - u.x) * Math.min(bestD - u.range, CLASSES[u.cls].speed * g.speedMul * 1.6 * dt);
      if (!CLASSES[u.cls].ranged) u.y += Math.sign(best.y - u.y) * Math.min(Math.abs(best.y - u.y), dt * 7);
      continue;
    }
    if (u.cd > 0) continue;
    u.cd = u.cdMax;
    u.swing = 1;
    const crit = Math.random() < (u.branch?.name === "Deadeye" ? 0.25 : 0.08);
    let dmg = Math.max(1, Math.round(u.atk * (0.85 + Math.random() * 0.3) * (crit ? 3 : 1)));
    const def = CLASSES[u.cls];
    if (u.branch?.name === "Shade" && best.hp / best.maxHp < 0.15) dmg = Math.ceil(best.hp);
    if (def.ranged) {
      w.projectiles.push({
        id: nextId(),
        x: u.x + 6,
        y: u.y - 8,
        vx: u.cls === "mage" ? 150 : 210,
        vy: 0,
        dmg,
        kind: u.cls === "mage" ? "bolt" : "arrow",
        target: best.id,
        life: 1.4,
        pierce: u.branch?.name === "Gale" ? 1 : 0,
      });
    } else {
      hitEnemy(g, best, dmg, crit);
      if (u.branch?.name === "Beast Cavalry") {
        u.hp = Math.min(u.maxHp, u.hp + dmg * 0.18);
        const other = w.enemies.find((e) => e.alive && e.id !== best!.id && Math.abs(e.x - u.x) < u.range);
        if (other) hitEnemy(g, other, Math.round(dmg * 0.6), false);
      }
      if (u.branch?.name === "Lance Master") {
        const other = w.enemies.find((e) => e.alive && e.id !== best!.id);
        if (other) hitEnemy(g, other, Math.round(dmg * 0.6), false);
      }
    }
  }

  // projectiles
  for (const p of w.projectiles) {
    p.life -= dt;
    const target = w.enemies.find((e) => e.id === p.target && e.alive);
    if (target) {
      const dx = target.x - p.x;
      const dy = target.y - 8 - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 220;
      p.x += (dx / d) * sp * dt;
      p.y += (dy / d) * sp * dt;
      if (Math.abs(dx) < 7) {
        hitEnemy(g, target, p.dmg, false);
        p.life = -1;
        if (p.pierce > 0) {
          const other = w.enemies.find((e) => e.alive && e.id !== target.id && Math.abs(e.x - target.x) < 22);
          if (other) hitEnemy(g, other, Math.round(p.dmg * 0.5), false);
        }
      }
    } else {
      p.x += p.vx * dt;
      p.life -= dt;
    }
  }
  w.projectiles = w.projectiles.filter((p) => p.life > 0);

  w.enemies = w.enemies.filter((e) => e.alive);
}

function hitEnemy(g: GameState, e: Enemy, dmg: number, crit: boolean) {
  const w = g.world;
  e.hp -= dmg;
  e.flash = 1;
  w.damageDealt += dmg;
  addFloater(w, e.x, e.y - (e.kind === "boss" ? 22 : 12), `${dmg}`, crit ? "#F2B33D" : "#F2E4C9", crit ? 2 : 1);
  if (Math.random() < 0.3) sfx.hit();
  if (e.hp <= 0) {
    e.alive = false;
    w.shake = Math.min(1, w.shake + (e.kind === "boss" ? 1 : 0.28));
    addFloater(w, e.x, e.y - 18, e.kind === "boss" ? "BOSS DOWN" : "+G", "#F2B33D", e.kind === "boss" ? 2 : 1);
    g.gold += e.kind === "boss" ? 220 : 12 + Math.floor(g.wave * 1.4);
    if (e.kind === "boss") g.essence += 4;
  }
}

/* ================================================================
   REACT HOOK
================================================================ */

export interface Actions {
  startRun: (stageIdx: number) => void;
  spin: () => void;
  nudge: (col: number) => void;
  armBlast: () => void;
  blast: (cell: number) => void;
  startWave: () => void;
  select: (id: number | null) => void;
  absorb: (carryId: number, fodderId: number) => void;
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
  { id: "q-spin", text: "Spin the reels 12 times", target: 12, reward: "+120 Gold" },
  { id: "q-absorb", text: "Absorb 6 units into a carry", target: 6, reward: "+1 free spin" },
  { id: "q-wave", text: "Clear 3 waves", target: 3, reward: "+200 Gold" },
];

function initialState(): GameState {
  return {
    phase: "prepare",
    stageIdx: 0,
    wave: 1,
    gold: 0,
    essence: 0,
    originite: 0,
    baseHp: 6,
    baseMax: 6,
    spinsLeft: 6,
    spinCost: 100,
    spinsUsed: 0,
    totalSpins: 0,
    grid: ["archer", "spearman", "warrior", "cavalry", "archer", "mage", "spearman", "warrior", "cavalry"],
    spinning: false,
    freeSpin: false,
    nudgesLeft: 1,
    blastArmed: false,
    blastUsed: false,
    paused: false,
    speed: 1,
    usedSupply: false,
    usedTonic: false,
    armyMax: 7,
    units: [],
    cores: [],
    items: [],
    itemPool: [],
    coreCountdown: 5,
    coreOffer: null,
    promotion: null,
    odds: { advanced: 15, rare: 3, legendary: 0.1, prism: 0.02 },
    oddsBonus: 0,
    atkMul: 1,
    hpMul: 1,
    speedMul: 1,
    rangeAdd: 0,
    cdMul: 1,
    selected: null,
    log: [],
    world: emptyWorld(),
    lastLines: [],
    lastSummons: [],
    jackpotTimer: 0,
    quests: QUESTS.map((q) => ({ ...q, progress: 0, claimed: false })),
    research: {},
    runOriginite: 0,
    result: null,
    autoNext: false,
    tick: 0,
  };
}

function refreshShop(s: GameState) {
  const pool = ITEMS.filter((item) => !s.items.some(({ id }) => id === item.id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  s.itemPool = pool.slice(0, 5);
}

function createRun(stageIdx = 0, research: Record<string, number> = {}, originite = 0) {
  const s = initialState();
  s.stageIdx = stageIdx;
  s.research = research;
  s.originite = originite;
  s.gold = 420 + (research.supply ?? 0) * 120;
  s.essence = 4;
  s.armyMax += research.army ?? 0;
  s.odds = oddsFromResearch(research);
  s.units = (["archer", "warrior", "mage", "spearman", "cavalry"] as const).map((cls) => {
    const u = newUnit(cls, cls === "cavalry" ? "advanced" : "normal", s);
    u.summon = 0;
    return u;
  });
  s.world.units = s.units;
  s.world.enemies = buildWave(s);
  layoutUnits(s);
  refreshShop(s);
  pushLog(s, `Entered ${STAGES[stageIdx].name}.`);
  return s;
}

export function useGame() {
  const gref = useRef<GameState>(null!);
  if (!gref.current) gref.current = createRun();
  const [, force] = useReducer((x: number) => x + 1, 0);
  const g = gref.current;
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);
  const spinTimer = useRef<number | null>(null);

  // main loop
  useEffect(() => {
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - (lastRef.current || t)) / 1000);
      lastRef.current = t;
      const s = gref.current;
      if (s.phase === "battle" && !s.paused) {
        for (let i = 0; i < s.speed; i++) stepWorld(s, dt);
        if (s.world.enemies.length === 0) {
          s.phase = "clear";
          const bonus = 400 + s.wave * 30 + Math.min(5, Math.floor(s.gold / 100)) * 4 * (s.research.interest ?? 0);
          s.gold += bonus;
          s.essence += s.wave % 5 === 0 ? 5 : 3;
          if (s.cores.some((c) => c.id === "coin-sack")) s.gold += s.spinsLeft * 45;
          s.runOriginite += 8 + s.wave;
          s.originite += 8 + s.wave;
          try {
            localStorage.setItem("slotbound.originite", String(s.originite));
          } catch {
            /* storage unavailable */
          }
          const q = s.quests.find((x) => x.id === "q-wave");
          if (q && !q.claimed) q.progress = Math.min(q.target, q.progress + 1);
          s.result = { won: true, wave: s.wave, originite: 8 + s.wave };
          s.world.banner = { text: "WAVE CLEAR", sub: `+${bonus} GOLD`, life: 2.2, color: "#F2B33D" };
          sfx.win();
          refreshShop(s);
          force();
        } else if (s.baseHp <= 0) {
          s.phase = "defeat";
          s.result = { won: false, wave: s.wave, originite: s.runOriginite };
          sfx.defeat();
          force();
        } else if (t - s.tick >= 100) {
          s.tick = t;
          force();
        }
      } else if (!s.paused) {
        advanceEffects(s.world, dt);
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (spinTimer.current) window.clearTimeout(spinTimer.current);
    };
  }, []);

  const actions = useMemo<Actions>(() => ({
    startRun: (stageIdx) => {
      if (!STAGES[stageIdx]) return;
      enableAudio();
      if (spinTimer.current) window.clearTimeout(spinTimer.current);
      const { research, originite, speed } = gref.current;
      gref.current = { ...createRun(stageIdx, research, originite), speed };
      force();
    },

    spin: () => {
      const s = gref.current;
      if (s.spinning || s.phase !== "prepare" || s.paused || s.coreOffer || s.promotion) return;
      if (s.spinsLeft <= 0) {
        pushLog(s, "NO SPINS LEFT THIS WAVE");
        force();
        return;
      }
      if (s.gold < s.spinCost && !s.freeSpin) {
        pushLog(s, "NOT ENOUGH GOLD");
        force();
        return;
      }
      enableAudio();
      sfx.reel();
      s.spinning = true;
      s.lastLines = [];
      s.lastSummons = [];
      if (!s.freeSpin) s.gold -= s.spinCost;
      s.freeSpin = false;
      s.spinsLeft -= 1;
      s.spinsUsed += 1;
      s.totalSpins += 1;
      s.spinCost += 50;
      s.blastArmed = false;

      const q = s.quests.find((x) => x.id === "q-spin");
      if (q && !q.claimed) q.progress = Math.min(q.target, q.progress + 1);

      // roll the result now, reveal after the reel animation
      const grid: ClassId[] = [];
      for (let i = 0; i < 9; i++) grid.push(rollSymbol());
      if (s.totalSpins === 1) grid[1] = grid[2] = grid[0];
      if (s.cores.some((c) => c.id === "torn-note") && s.totalSpins % 6 === 0) {
        grid[Math.floor(Math.random() * 9)] = "jester";
      }
      s.grid = grid;

      if (spinTimer.current) window.clearTimeout(spinTimer.current);
      spinTimer.current = window.setTimeout(() => {
        const st = gref.current;
        st.spinning = false;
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
      if (s.spinning || s.phase !== "prepare" || s.paused || s.coreOffer || s.promotion || col < 0 || col > 2) return;
      if (s.nudgesLeft <= 0) {
        pushLog(s, "NO NUDGES LEFT THIS WAVE");
        force();
        return;
      }
      enableAudio();
      sfx.stop();
      const ids = [col, col + 3, col + 6];
      const last = s.grid[ids[2]];
      s.grid[ids[2]] = s.grid[ids[1]];
      s.grid[ids[1]] = s.grid[ids[0]];
      s.grid[ids[0]] = last;
      s.lastLines = [];
      s.lastSummons = [];
      const lines = evalLines(s.grid);
      if (lines.length > 0) {
        s.nudgesLeft -= 1;
        resolveSpin(s);
        pushLog(s, "NUDGE HIT A LINE");
      } else {
        pushLog(s, "NUDGE MISSED — FREE");
      }
      force();
    },

    armBlast: () => {
      const s = gref.current;
      if (s.phase !== "prepare" || s.spinning || s.blastUsed) return;
      s.blastArmed = !s.blastArmed;
      force();
    },

    blast: (cell) => {
      const s = gref.current;
      if (!s.blastArmed || s.blastUsed || s.spinning || s.paused) return;
      const sym = s.grid[cell];
      const count = s.grid.filter((x) => x === sym).length;
      if (!sym || count < 2) {
        pushLog(s, "Choose a symbol with at least one matching face.");
        force();
        return;
      }
      for (let i = 0; i < 9; i++) if (s.grid[i] === sym) s.grid[i] = rollSymbol();
      s.blastArmed = false;
      s.blastUsed = true;
      sfx.absorb();
      resolveSpin(s);
      pushLog(s, "BLAST CLEARED THE BOARD");
      force();
    },

    startWave: () => {
      const s = gref.current;
      if (s.phase !== "prepare" || s.spinning || s.paused || s.coreOffer || s.promotion) return;
      enableAudio();
      const stage = STAGES[s.stageIdx];
      const enemies = s.world.enemies;
      s.world = emptyWorld();
      s.world.units = s.units;
      s.world.enemies = enemies;
      layoutUnits(s);
      for (let i = 0; i < s.units.length; i++) {
        const u = s.units[i];
        u.hp = u.maxHp;
        u.alive = true;
        u.cd = Math.random() * 0.6;
      }
      const wl = s.wave % 10 === 0 ? "BOSS WAVE" : s.wave % 5 === 0 ? "JUDGEMENT WAVE" : `WAVE ${s.wave}`;
      s.world.banner = {
        text: wl,
        sub: stage.name,
        life: 2.4,
        color: s.wave % 5 === 0 ? "#B23A2E" : "#F2B33D",
      };
      s.phase = "battle";
      pushLog(s, `${wl} BEGINS`);
      force();
    },

    nextWave: () => {
      const s = gref.current;
      if (s.phase !== "clear") return;
      s.wave += 1;
      s.phase = "prepare";
      s.spinsLeft = 6;
      s.spinCost = 100;
      s.spinsUsed = 0;
      s.nudgesLeft = 1;
      s.blastArmed = false;
      s.blastUsed = false;
      s.lastLines = [];
      s.lastSummons = [];
      s.selected = null;
      s.result = null;
      s.world = emptyWorld();
      s.units = s.units.filter((u) => u.alive);
      s.world.units = s.units;
      s.world.enemies = buildWave(s);
      layoutUnits(s);
      for (const u of s.units) u.hp = u.maxHp;
      const stage = STAGES[Math.min(s.stageIdx, STAGES.length - 1)];
      pushLog(s, `PREPARE FOR WAVE ${s.wave} — ${stage.name}`);
      force();
    },

    select: (id) => {
      gref.current.selected = id;
      force();
    },

    absorb: (carryId, fodderId) => {
      const s = gref.current;
      if (s.phase !== "prepare" || s.promotion || s.spinning || s.paused) return;
      const carry = s.units.find((u) => u.id === carryId);
      const fodder = s.units.find((u) => u.id === fodderId);
      if (!carry || !fodder || fodder.pinned || carry.id === fodder.id) return;
      const gain = 1 + RARITIES[fodder.rarity].mul;
      carry.absorbXp += gain;
      carry.absorb += 1;
      s.units = s.units.filter((u) => u.id !== fodder.id);
      s.world.units = s.units;
      layoutUnits(s);
      sfx.absorb();
      addFloater(s.world, carry.x, carry.y - 18, "ABSORB", "#F2B33D", 1);
      pushLog(s, `${RARITIES[fodder.rarity].name} ${CLASSES[fodder.cls].name} absorbed into ${CLASSES[carry.cls].name}`);
      const q = s.quests.find((x) => x.id === "q-absorb");
      if (q && !q.claimed) q.progress = Math.min(q.target, q.progress + 1);

      if (carry.absorb >= 5 && carry.stars < 2) {
        carry.stars = 2;
        s.promotion = { unitId: carry.id, options: CLASSES[carry.cls].branches };
      } else if (carry.absorb >= 12 && carry.stars < 3) {
        carry.stars = 3;
        s.promotion = { unitId: carry.id, options: CLASSES[carry.cls].branches };
      }
      recomputeStats(s);
      force();
    },

    absorbAll: (carryId) => {
      const s = gref.current;
      if (s.phase !== "prepare" || s.promotion || s.spinning || s.paused) return;
      const fodder = s.units
        .filter((u) => u.id !== carryId && !u.pinned)
        .sort((a, b) => RARITIES[a.rarity].mul - RARITIES[b.rarity].mul);
      for (const f of fodder) {
        if (s.units.length <= 1) break;
        const carry = s.units.find((u) => u.id === carryId);
        if (!carry) break;
        const gain = 1 + RARITIES[f.rarity].mul;
        carry.absorbXp += gain;
        carry.absorb += 1;
        s.units = s.units.filter((u) => u.id !== f.id);
        s.world.units = s.units;
        const q = s.quests.find((x) => x.id === "q-absorb");
        if (q && !q.claimed) q.progress = Math.min(q.target, q.progress + 1);
        if (carry.absorb >= 5 && carry.stars < 2) {
          carry.stars = 2;
          s.promotion = { unitId: carry.id, options: CLASSES[carry.cls].branches };
          break;
        }
        if (carry.absorb >= 12 && carry.stars < 3) {
          carry.stars = 3;
          s.promotion = { unitId: carry.id, options: CLASSES[carry.cls].branches };
          break;
        }
      }
      sfx.absorb();
      layoutUnits(s);
      recomputeStats(s);
      force();
    },

    chooseBranch: (b) => {
      const s = gref.current;
      const u = s.units.find((x) => x.id === s.promotion?.unitId);
      if (u) {
        u.branch = b;
        pushLog(s, `${CLASSES[u.cls].name} promoted to ${b.name}`);
      }
      s.promotion = null;
      recomputeStats(s);
      sfx.win();
      force();
    },

    chooseCore: (c) => {
      const s = gref.current;
      s.cores.push(c);
      s.coreOffer = null;
      if (c.id === "weighted-faces") {
        s.odds.advanced += 4;
        s.odds.rare += 2.2;
        s.odds.legendary += 0.5;
      }
      if (c.id === "blood-ledger") recomputeStats(s);
      pushLog(s, `CORE INSTALLED: ${c.name.toUpperCase()}`);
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
      if (item.id === "banner") {
        s.armyMax += 1;
        s.atkMul += 0.08;
      }
      if (item.id === "loaded-die") s.oddsBonus += 3;
      if (item.id === "heartstone") {
        s.baseMax += 1;
        s.baseHp = Math.min(s.baseMax, s.baseHp + 1);
      }
      if (item.id === "war-drum") s.cdMul *= 0.88;
      if (item.id === "spyglass") s.gold += 60;
      recomputeStats(s);
      pushLog(s, `Purchased ${item.name}.`);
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
      if (!def || level >= def.max || s.originite < def.cost) return;
      s.originite -= def.cost;
      s.research = { ...s.research, [id]: level + 1 };
      try {
        localStorage.setItem("slotbound.research", JSON.stringify(s.research));
        localStorage.setItem("slotbound.originite", String(s.originite));
      } catch {
        /* storage unavailable */
      }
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
        pushLog(s, "Supply pouch: +80 Gold.");
      } else if (kind === "essence" && !s.usedTonic) {
        s.usedTonic = true;
        s.essence += 2;
        pushLog(s, "Essence tonic: +2 Essence.");
      } else return;
      sfx.coin();
      force();
    },
  }), []);

  // load persisted progression
  useEffect(() => {
    try {
      const r = localStorage.getItem("slotbound.research");
      const o = localStorage.getItem("slotbound.originite");
      if (r || o) {
        const saved: Record<string, unknown> = r ? JSON.parse(r) : {};
        const research: Record<string, number> = {};
        for (const def of RESEARCH) {
          const value = saved?.[def.id];
          if (typeof value === "number" && Number.isFinite(value)) research[def.id] = Math.max(0, Math.min(def.max, Math.floor(value)));
        }
        gref.current = createRun(0, research, Math.max(0, parseInt(o ?? "0", 10) || 0));
      }
    } catch {
      /* ignore */
    }
    force();
  }, []);

  return { g, gref, actions, force };
}

/* ---- spin resolution (summon units from winning lines) ---- */

function resolveSpin(s: GameState) {
  const lines = evalLines(s.grid);
  s.lastLines = lines.map((l) => PAYLINES.indexOf(l.line));
  if (lines.length === 0) {
    pushLog(s, "No matching line. Nudge a reel or spin again.");
    return;
  }

  const jackpot = isJackpot(s.grid);
  const intersecting = new Set<number>();
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      if (lines[i].cells.some((c) => lines[j].cells.includes(c))) {
        intersecting.add(i);
        intersecting.add(j);
      }
    }
  }

  const golden = s.cores.some((c) => c.id === "golden-lever");
  const summoned: Unit[] = [];
  lines.forEach((line, i) => {
    if (s.units.length + summoned.length >= s.armyMax) return;
    let rarity = rollRarity(s.odds, s.oddsBonus + (jackpot ? 25 : 0));
    if (golden && intersecting.has(i)) {
      const tiers: Rarity[] = ["normal", "advanced", "rare", "legendary", "prism"];
      rarity = tiers[Math.min(tiers.indexOf(rarity) + 1, tiers.length - 1)];
    }
    const u = newUnit(line.cls, rarity, s);
    summoned.push(u);
  });

  for (const u of summoned) s.units.push(u);
  s.world.units = s.units;
  layoutUnits(s);
  s.lastSummons = summoned;

  if (jackpot) {
    s.world.shake = 1;
    s.world.flash = 1;
    s.world.banner = { text: "JACKPOT", sub: "ALL EIGHT LINES PAY", life: 3, color: "#F2B33D" };
    s.essence += 2;
    s.freeSpin = true;
    s.spinsLeft += 1;
    sfx.jackpot();
    pushLog(s, "!!! JACKPOT !!! PRISM SUMMON");
    const prism = summoned[summoned.length - 1];
    if (prism) {
      prism.rarity = "prism";
      recomputeStats(s);
    }
  } else if (lines.length >= 5) {
    s.essence += 2;
    s.world.banner = { text: `${lines.length} LINES`, sub: "+2 ESSENCE", life: 2, color: "#6FC7D8" };
    sfx.win();
  } else {
    s.world.shake = 0.35;
    sfx.win();
  }

  const result = summoned.length ? summoned.map((u) => CLASSES[u.cls].name).join(", ") : "Army full";
  const linesText = `${lines.length} winning ${lines.length === 1 ? "line" : "lines"}`;
  if (!jackpot && lines.length < 5) {
    s.world.banner = { text: result, sub: linesText, life: 1.8, color: "#f4dc9d" };
  }
  pushLog(s, `${linesText}: ${result}.`);

  recomputeStats(s);
}
