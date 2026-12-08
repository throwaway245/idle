import { useEffect, useMemo, useReducer, useRef } from "react";
import {
  CLASSES,
  CORES,
  ITEMS,
  PAYLINES,
  RARITIES,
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
export function enableAudio() {
  if (!actx) {
    const C = window.AudioContext || (window as any).webkitAudioContext;
    if (C) actx = new C();
  }
  if (actx && actx.state === "suspended") void actx.resume();
}
function tone(freq: number, dur: number, type: OscillatorType, vol = 0.06, slide = 0) {
  if (!actx) return;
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

export type Phase = "title" | "prepare" | "battle" | "clear" | "defeat" | "research";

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
  const hpBase = 34 * (1 + w * 0.235) * (judgement ? 1.35 : 1);
  const atkBase = 6 + w * 1.55;
  const out: Enemy[] = [];
  for (let i = 0; i < count; i++) {
    let kind: Enemy["kind"] = "slime";
    const r = Math.random();
    if (w >= 8 && r > 0.86) kind = "brute";
    else if (w >= 4 && r > 0.62) kind = "skeleton";
    else if (w >= 2 && r > 0.42) kind = "bat";
    const hpMul = kind === "brute" ? 2.6 : kind === "skeleton" ? 1.5 : kind === "bat" ? 0.7 : 1;
    const hp = Math.round(hpBase * hpMul);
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
      x: 330 + i * 26 + Math.random() * 18,
      y: 142 + (i % 3) * 13,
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
      x: 372,
      y: 150,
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
  for (let i = 0; i < s.units.length; i++) {
    const u = s.units[i];
    u.x = 52 + (i % 4) * 28 + Math.floor(i / 4) * 13;
    u.y = 148 + Math.floor(i / 4) * 15 + (i % 2) * 3;
  }
}

export function stepWorld(g: GameState, dt: number) {
  const w = g.world;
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
      const d = Math.abs(u.x - e.x);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    const targetX = best ? best.x : GROUND_X;
    const dist = Math.abs(targetX - e.x);
    if (e.stun <= 0) {
      if (dist > e.range) {
        e.x -= e.speed * dt;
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
          g.baseHp = Math.max(0, g.baseHp - 1);
          addFloater(w, GROUND_X, 112, "-1", "#B23A2E", 2);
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
    if (bestD > u.range) continue;
    if (u.cd > 0) continue;
    u.cd = u.cdMax;
    u.swing = 1;
    const crit = Math.random() < (u.branch?.name === "Deadeye" ? 0.25 : 0.08);
    let dmg = Math.max(1, Math.round(u.atk * (0.85 + Math.random() * 0.3) * (crit ? 3 : 1)));
    const def = CLASSES[u.cls];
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

  for (const f of w.floaters) {
    f.life -= dt * 1.15;
    f.y += f.vy * dt;
    f.vy += 22 * dt;
  }
  w.floaters = w.floaters.filter((f) => f.life > 0);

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
    g.essence += e.kind === "boss" ? 60 : 3;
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
  buyResearch: (id: string, cost: number) => void;
  goTitle: () => void;
  openResearch: () => void;
  nextWave: () => void;
}

const QUESTS = [
  { id: "q-spin", text: "Spin the reels 12 times", target: 12, reward: "+120 Gold" },
  { id: "q-absorb", text: "Absorb 6 units into a carry", target: 6, reward: "+1 free spin" },
  { id: "q-wave", text: "Clear 3 waves", target: 3, reward: "+200 Gold" },
];

function initialState(): GameState {
  return {
    phase: "title",
    stageIdx: 0,
    wave: 1,
    gold: 0,
    essence: 0,
    originite: 0,
    baseHp: 20,
    baseMax: 20,
    spinsLeft: 6,
    spinCost: 100,
    spinsUsed: 0,
    totalSpins: 0,
    grid: ["warrior", "archer", "spearman", "mage", "cavalry", "duelist", "warrior", "archer", "mage"],
    spinning: false,
    freeSpin: false,
    nudgesLeft: 1,
    blastArmed: false,
    armyMax: 8,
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

export function useGame() {
  const gref = useRef<GameState>(initialState());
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
      if (s.phase === "battle") {
        stepWorld(s, dt);
        if (s.world.enemies.length === 0) {
          s.phase = "clear";
          const bonus = 400 + s.wave * 30;
          s.gold += bonus;
          s.essence += 40 + s.wave * 6;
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
        } else if (Math.random() < dt * 2.5) {
          force();
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (spinTimer.current) window.clearTimeout(spinTimer.current);
    };
  }, []);

  const refreshShop = (s: GameState) => {
    const pool = [...ITEMS].sort(() => Math.random() - 0.5).slice(0, 3);
    s.itemPool = pool;
  };

  const actions = useMemo<Actions>(() => ({
    startRun: (stageIdx) => {
      enableAudio();
      const research = gref.current.research;
      const s = initialState();
      s.research = research;
      s.phase = "prepare";
      s.stageIdx = stageIdx;
      s.gold = 450 + (research.supply ?? 0) * 120;
      s.essence = 120;
      s.armyMax = 8 + (research.army ?? 0);
      s.odds = oddsFromResearch(research);
      s.originite = gref.current.originite;
      s.coreCountdown = 5;
      for (const cls of ["warrior", "archer", "spearman"] as ClassId[]) {
        s.units.push(newUnit(cls, "normal", s));
      }
      s.world.units = s.units;
      layoutUnits(s);
      refreshShop(s);
      gref.current = s;
      pushLog(s, `ENTERED ${STAGES[stageIdx].name}`);
      force();
    },

    spin: () => {
      const s = gref.current;
      if (s.spinning || s.phase !== "prepare") return;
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
      if (s.cores.some((c) => c.id === "torn-note") && s.totalSpins % 6 === 0) {
        grid[Math.floor(Math.random() * 9)] = "jester";
      }
      s.grid = grid;

      if (spinTimer.current) window.clearTimeout(spinTimer.current);
      spinTimer.current = window.setTimeout(() => {
        const st = gref.current;
        st.spinning = false;
        resolveSpin(st);
        force();
      }, 760);
      force();
    },

    nudge: (col) => {
      const s = gref.current;
      if (s.spinning || s.phase !== "prepare") return;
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
      s.blastArmed = !s.blastArmed;
      force();
    },

    blast: (cell) => {
      const s = gref.current;
      if (!s.blastArmed) return;
      const sym = s.grid[cell];
      const count = s.grid.filter((x) => x === sym).length;
      if (count < 2) return;
      for (let i = 0; i < 9; i++) if (s.grid[i] === sym) s.grid[i] = rollSymbol();
      s.blastArmed = false;
      sfx.absorb();
      pushLog(s, "BLAST CLEARED THE BOARD");
      force();
    },

    startWave: () => {
      const s = gref.current;
      if (s.phase !== "prepare") return;
      enableAudio();
      const stage = STAGES[s.stageIdx];
      s.world = emptyWorld();
      s.world.units = s.units;
      s.world.enemies = buildWave(s);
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
      s.wave += 1;
      s.phase = "prepare";
      s.spinsLeft = 6;
      s.spinCost = 100;
      s.spinsUsed = 0;
      s.nudgesLeft = 1;
      s.lastLines = [];
      s.lastSummons = [];
      s.result = null;
      s.world = emptyWorld();
      s.units = s.units.filter((u) => u.alive);
      s.world.units = s.units;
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
      const carry = s.units.find((u) => u.id === carryId);
      const fodder = s.units.find((u) => u.id === fodderId);
      if (!carry || !fodder || carry.id === fodder.id) return;
      const gain = 1 + RARITIES[fodder.rarity].mul;
      carry.absorbXp += gain;
      carry.absorb += 1;
      s.units = s.units.filter((u) => u.id !== fodder.id);
      s.world.units = s.units;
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
      s.coreCountdown = 10;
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
      if (s.essence < item.cost) return;
      s.essence -= item.cost;
      s.items.push(item);
      if (item.id === "whetstone") s.atkMul += 0.12;
      if (item.id === "ironhide") s.hpMul += 0.15;
      if (item.id === "longscope") s.rangeAdd += 18;
      if (item.id === "banner") {
        s.armyMax += 1;
        s.atkMul += 0.08;
      }
      if (item.id === "loaded-die") s.oddsBonus += 3;
      if (item.id === "heartstone") {
        s.baseMax += 20;
        s.baseHp = Math.min(s.baseMax, s.baseHp + 1);
      }
      if (item.id === "war-drum") s.cdMul *= 0.88;
      if (item.id === "spyglass") s.gold += 60;
      recomputeStats(s);
      sfx.coin();
      force();
    },

    rerollShop: () => {
      const s = gref.current;
      if (s.gold < 60) return;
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
      if (id === "q-absorb") s.spinsLeft += 1;
      if (id === "q-wave") s.gold += 200;
      sfx.coin();
      force();
    },

    buyResearch: (id, cost) => {
      const s = gref.current;
      if (s.originite < cost) return;
      s.originite -= cost;
      s.research = { ...s.research, [id]: (s.research[id] ?? 0) + 1 };
      try {
        localStorage.setItem("slotbound.research", JSON.stringify(s.research));
        localStorage.setItem("slotbound.originite", String(s.originite));
      } catch {
        /* storage unavailable */
      }
      sfx.coin();
      force();
    },

    goTitle: () => {
      gref.current.phase = "title";
      gref.current.result = null;
      force();
    },

    openResearch: () => {
      gref.current.phase = "research";
      force();
    },
  }), []);

  // load persisted progression
  useEffect(() => {
    try {
      const r = localStorage.getItem("slotbound.research");
      const o = localStorage.getItem("slotbound.originite");
      if (r) gref.current.research = JSON.parse(r);
      if (o) gref.current.originite = parseInt(o, 10) || 0;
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
    pushLog(s, "NO LINES — THE REELS ARE COLD");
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
  const cellsUsed = new Set<number>();

  lines.forEach((line, i) => {
    if (s.units.length + summoned.length >= s.armyMax) return;
    const upgrade = golden && intersecting.has(i) ? 1 : 0;
    const rarity = rollRarity(s.odds, s.oddsBonus + upgrade * 6 + (jackpot ? 25 : 0));
    const u = newUnit(line.cls, rarity, s);
    summoned.push(u);
    line.cells.forEach((c) => cellsUsed.add(c));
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

  pushLog(
    s,
    `${lines.length} LINE${lines.length > 1 ? "S" : ""} → ${summoned
      .map((u) => `${RARITIES[u.rarity].name} ${CLASSES[u.cls].name}`)
      .join(", ")}`,
  );

  // core offering
  if (s.totalSpins >= s.coreCountdown && s.cores.length < 5 && !s.coreOffer) {
    const pool = CORES.filter((c) => !s.cores.some((x) => x.id === c.id)).sort(() => Math.random() - 0.5);
    s.coreOffer = pool.slice(0, 3);
    s.coreCountdown = s.totalSpins + 10;
  }

  recomputeStats(s);
}
