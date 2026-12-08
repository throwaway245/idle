import { CLASSES, DIFFICULTIES, ENEMIES, RARITY_COLORS } from "./data";
import { drawSprite, spriteSize } from "./sprites";
import type { Difficulty, EnemyDef, Rarity, StageDef, UnitInstance, WaveResult } from "./types";
import { computeStats, type FullStats, type StatContext } from "./units";
import { waveKind } from "./run";

export const FIELD_W = 880;
export const FIELD_H = 500;
export const ZONE = { x1: 50, y1: 262, x2: 400, y2: 470 };
export const HOLE = { x: 72, y: 96, r: 26 };
export const UNIT_SCALE = 3;

type Side = "ally" | "enemy";

export interface Entity {
  id: number;
  side: Side;
  name: string;
  sprite: string;
  pal?: Record<string, string>;
  scale: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  st: FullStats;
  role: "melee" | "ranged" | "healer" | "cavalry" | "sniper";
  cd: number;
  target: Entity | null;
  attackT: number;
  hurtT: number;
  deadT: number;
  phase: number;
  dead: boolean;
  shield: number;
  shieldCd: number;
  burnT: number;
  burnDps: number;
  stunT: number;
  slowT: number;
  barrierT: number;
  charged: Set<number>;
  kills: number;
  damage: number;
  uid?: number;
  level?: number;
  rarity?: Rarity;
  classId?: string;
  gold: number;
  boss: boolean;
  elite: boolean;
  enraged: boolean;
  spawnT: number;
  specialCd: number;
  goldMult: number;
}

interface Projectile {
  x: number;
  y: number;
  from: Entity;
  target: Entity;
  speed: number;
  kind: "arrow" | "fire" | "bolt" | "knife" | "heal" | "note" | "spit";
  trail: { x: number; y: number }[];
  heal?: number;
  mult: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
  kind: "square" | "spark" | "ring" | "beam";
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  size: number;
  vy: number;
}

interface PendingHit {
  t: number;
  from: Entity;
  target: Entity;
  mult: number;
}

interface Spawn {
  def: EnemyDef;
  delay: number;
  x: number;
  y: number;
  hpMult: number;
  atkMult: number;
}

export interface SimMods {
  cores: string[];
  items: string[];
}

export function buildWave(stage: StageDef, wave: number, difficulty: Difficulty, total: number): Spawn[] {
  const kind = waveKind(wave, total);
  const diff = DIFFICULTIES[difficulty].mult;
  const hpMult = (1 + 0.14 * (wave - 1)) * diff * stage.waveMult;
  const atkMult = (1 + 0.08 * (wave - 1)) * diff * stage.waveMult;
  let count = 2 + Math.floor(wave * 0.9);
  const types = stage.enemies.slice(0, Math.min(4, Math.ceil(wave / 2)));
  const spawns: Spawn[] = [];
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const pickType = () => {
    // later types slightly rarer
    const weights = types.map((_, i) => 1 / (1 + i * 0.35));
    const tot = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (let i = 0; i < types.length; i++) {
      r -= weights[i];
      if (r <= 0) return types[i];
    }
    return types[0];
  };
  if (kind === "judgment") {
    count = Math.floor(count * 1.05);
    spawns.push({ def: ENEMIES[stage.elite], delay: 1.2, x: 1000, y: 365, hpMult, atkMult });
  }
  if (kind === "boss") {
    count = Math.floor(count * 0.6);
    spawns.push({ def: ENEMIES[stage.boss], delay: 2.0, x: 1040, y: 370, hpMult, atkMult });
  }
  for (let i = 0; i < count; i++) {
    spawns.push({ def: ENEMIES[pickType()], delay: 0.2 + i * (kind === "normal" ? 0.55 : 0.45) + rnd(0, 0.3), x: 930 + rnd(0, 90) + i * 10, y: rnd(275, 455), hpMult, atkMult });
  }
  return spawns;
}

let nextId = 1;

function allyEntity(u: UnitInstance, ctx: StatContext, keepPhase?: number): Entity {
  const cls = CLASSES[u.classId];
  const st = computeStats(u, ctx);
  return {
    id: nextId++,
    side: "ally",
    name: cls.name,
    sprite: cls.sprite,
    pal: cls.palette,
    scale: UNIT_SCALE * (u.rarity === "prism" ? 1.15 : 1),
    x: u.x,
    y: u.y,
    hp: st.hp,
    maxHp: st.hp,
    st,
    role: cls.role,
    cd: Math.random() * 0.4,
    target: null,
    attackT: 0,
    hurtT: 0,
    deadT: 0,
    phase: keepPhase ?? Math.random() * Math.PI * 2,
    dead: false,
    shield: 0,
    shieldCd: 2,
    burnT: 0,
    burnDps: 0,
    stunT: 0,
    slowT: 0,
    barrierT: st.barrier,
    charged: new Set(),
    kills: 0,
    damage: 0,
    uid: u.uid,
    level: u.level,
    rarity: u.rarity,
    classId: u.classId,
    gold: 0,
    boss: false,
    elite: false,
    enraged: false,
    spawnT: 0,
    specialCd: 0,
    goldMult: 1 + (u.imprints.jester ?? 0) * 0.12,
  };
}

function enemyEntity(sp: Spawn): Entity {
  const d = sp.def;
  const s = d.stats;
  const st: FullStats = {
    hp: Math.round(s.hp * sp.hpMult),
    atk: Math.round(s.atk * sp.atkMult),
    def: Math.round(s.def * (1 + (sp.hpMult - 1) * 0.3)),
    aspd: s.aspd,
    range: s.range,
    speed: s.speed,
    crit: s.crit,
    critDmg: 1.5,
    lifesteal: 0,
    thorns: 0,
    regen: 0,
    pierce: d.boss ? 0.2 : 0,
    splash: d.boss ? 60 : 0,
    multishot: 1,
    stunChance: 0,
    burn: 0,
    frenzy: false,
    chaosMax: 0,
    shieldwall: false,
    charge: 0,
    slow: false,
    barrier: 0,
  };
  return {
    id: nextId++,
    side: "enemy",
    name: d.name,
    sprite: d.sprite,
    pal: d.palette,
    scale: UNIT_SCALE * d.scale,
    x: sp.x,
    y: sp.y,
    hp: st.hp,
    maxHp: st.hp,
    st,
    role: d.role,
    cd: 0.3,
    target: null,
    attackT: 0,
    hurtT: 0,
    deadT: 0,
    phase: Math.random() * Math.PI * 2,
    dead: false,
    shield: 0,
    shieldCd: 0,
    burnT: 0,
    burnDps: 0,
    stunT: 0,
    slowT: 0,
    barrierT: 0,
    charged: new Set(),
    kills: 0,
    damage: 0,
    gold: d.gold,
    boss: !!d.boss,
    elite: !!d.elite,
    enraged: false,
    spawnT: 0.4,
    specialCd: 5,
    goldMult: 1,
  };
}

export class BattleSim {
  entities: Entity[] = [];
  projectiles: Projectile[] = [];
  particles: Particle[] = [];
  floats: FloatText[] = [];
  pending: Spawn[] = [];
  hits: PendingHit[] = [];
  t = 0;
  mode: "prep" | "battle" | "done" = "prep";
  result: WaveResult | null = null;
  endT = -1;
  shake = 0;
  killCount = 0;
  goldEarned = 0;
  unitStats: Record<number, { kills: number; damage: number }> = {};
  mods: SimMods = { cores: [], items: [] };
  onGold: ((n: number) => void) | null = null;
  onEnd: ((r: WaveResult) => void) | null = null;
  private phases = new Map<number, number>();

  /** Prep mode: mirror the roster for display, keep anim phases stable. */
  syncPrep(units: UnitInstance[], ctx: StatContext) {
    if (this.mode === "battle") return;
    this.mode = "prep";
    const existing = new Map(this.entities.filter((e) => e.uid !== undefined).map((e) => [e.uid!, e]));
    const next: Entity[] = [];
    for (const u of units) {
      const prev = existing.get(u.uid);
      const e = allyEntity(u, ctx, prev?.phase ?? this.phases.get(u.uid));
      if (prev) e.spawnT = prev.spawnT;
      this.phases.set(u.uid, e.phase);
      next.push(e);
    }
    this.entities = next;
  }

  spawnEffect(x: number, y: number, color: string) {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 120;
      this.particles.push({ x, y: y - 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.7 + Math.random() * 0.4, maxLife: 1, color, size: 3 + Math.random() * 3, gravity: 120, kind: "square" });
    }
    this.particles.push({ x, y, vx: 0, vy: 0, life: 0.55, maxLife: 0.55, color, size: 60, gravity: 0, kind: "beam" });
    this.particles.push({ x, y: y - 4, vx: 0, vy: 0, life: 0.5, maxLife: 0.5, color, size: 10, gravity: 0, kind: "ring" });
  }

  absorbEffect(x: number, y: number, tx: number, ty: number, color: string) {
    for (let i = 0; i < 18; i++) {
      const dx = tx - x, dy = ty - y;
      const k = 0.8 + Math.random() * 0.6;
      this.particles.push({ x: x + (Math.random() - 0.5) * 20, y: y - 20 + (Math.random() - 0.5) * 20, vx: dx * k, vy: (dy - 20) * k, life: 0.6, maxLife: 0.6, color, size: 3 + Math.random() * 3, gravity: 0, kind: "spark" });
    }
    this.particles.push({ x: tx, y: ty - 4, vx: 0, vy: 0, life: 0.5, maxLife: 0.5, color, size: 8, gravity: 0, kind: "ring" });
    this.floats.push({ x: tx, y: ty - 70, text: "LEVEL UP!", color: "#ffd166", life: 1.1, size: 12, vy: -30 });
  }

  start(units: UnitInstance[], ctx: StatContext, spawns: Spawn[], mods: SimMods) {
    this.mods = mods;
    this.entities = units.map((u) => allyEntity(u, ctx, this.phases.get(u.uid)));
    this.pending = [...spawns];
    this.projectiles = [];
    this.hits = [];
    this.floats = [];
    this.t = 0;
    this.endT = -1;
    this.result = null;
    this.killCount = 0;
    this.goldEarned = 0;
    this.unitStats = {};
    this.mode = "battle";
    for (const e of this.entities) if (e.barrierT > 0) this.floats.push({ x: e.x, y: e.y - 70, text: "BARRIER", color: "#7cf5ff", life: 1, size: 10, vy: -20 });
  }

  private alive(side: Side) {
    return this.entities.filter((e) => e.side === side && !e.dead);
  }

  private pickTarget(e: Entity): Entity | null {
    const foes = this.alive(e.side === "ally" ? "enemy" : "ally");
    const friends = this.alive(e.side);
    if (e.role === "healer") {
      const wounded = friends.filter((f) => f.hp < f.maxHp * 0.95).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      if (wounded.length) return wounded[0];
    }
    if (!foes.length) return null;
    if (e.role === "sniper") {
      // backline first: ally with the smallest x
      return foes.reduce((a, b) => (a.x < b.x ? a : b));
    }
    let best: Entity | null = null;
    let bd = Infinity;
    for (const f of foes) {
      const d = Math.hypot(f.x - e.x, (f.y - e.y) * 1.4);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    return best;
  }

  private addFloat(x: number, y: number, text: string, color: string, size = 13) {
    this.floats.push({ x: x + (Math.random() - 0.5) * 16, y, text, color, life: 0.9, size, vy: -46 });
  }

  private burst(x: number, y: number, color: string, n = 8, speed = 90) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random());
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.35 + Math.random() * 0.3, maxLife: 0.6, color, size: 2 + Math.random() * 3, gravity: 200, kind: "square" });
    }
  }

  private kill(target: Entity, killer: Entity | null) {
    target.dead = true;
    target.deadT = 0.6;
    target.hp = 0;
    this.burst(target.x, target.y - 20, target.side === "enemy" ? "#ff6b6b" : "#9fb3c8", 14, 120);
    if (target.side === "enemy") {
      this.killCount++;
      let gold = target.gold;
      let mult = 1;
      if (this.mods.cores.includes("coffers")) mult += 0.4;
      if (this.mods.items.includes("luckycoin")) mult += 0.2;
      if (killer) mult *= killer.goldMult;
      gold = Math.round(gold * mult);
      if (this.mods.cores.includes("bounty") && this.killCount % 5 === 0) {
        gold += 60;
        this.addFloat(target.x, target.y - 80, "BOUNTY +60", "#ffd166", 11);
      }
      this.goldEarned += gold;
      this.onGold?.(gold);
      this.addFloat(target.x, target.y - 60, `+${gold}`, "#ffd166", 12);
      for (let i = 0; i < 5; i++) this.particles.push({ x: target.x, y: target.y - 30, vx: (Math.random() - 0.5) * 80, vy: -120 - Math.random() * 80, life: 0.8, maxLife: 0.8, color: "#f3cf5a", size: 4, gravity: 260, kind: "square" });
      if (killer?.uid !== undefined) {
        killer.kills++;
        const s = (this.unitStats[killer.uid] ??= { kills: 0, damage: 0 });
        s.kills++;
      }
      if (target.boss) this.shake = 0.8;
    }
  }

  private applyHit(from: Entity, target: Entity, mult: number, melee: boolean) {
    if (target.dead || from.dead) return;
    if (target.barrierT > 0) {
      this.addFloat(target.x, target.y - 60, "IMMUNE", "#7cf5ff", 10);
      return;
    }
    const st = from.st;
    let dmg = st.atk * (100 / (100 + Math.max(0, target.st.def) * (1 - st.pierce)));
    dmg *= 0.9 + Math.random() * 0.2;
    dmg *= mult;
    if (st.charge && !from.charged.has(target.id)) {
      dmg *= st.charge;
      from.charged.add(target.id);
      this.addFloat(from.x, from.y - 70, "CHARGE!", "#f0a24a", 10);
    }
    if (st.chaosMax) dmg *= 0.5 + Math.random() * (st.chaosMax - 0.5);
    const crit = Math.random() < st.crit;
    if (crit) dmg *= st.critDmg;
    if (from.enraged) dmg *= 1.3;
    dmg = Math.max(1, Math.round(dmg));
    if (target.shield > 0) {
      const ab = Math.min(target.shield, dmg);
      target.shield -= ab;
      dmg -= ab;
      if (ab > 0) this.addFloat(target.x, target.y - 60, `-${ab}`, "#9fd3ff", 11);
    }
    target.hp -= dmg;
    target.hurtT = 0.16;
    from.damage += dmg;
    if (from.uid !== undefined) {
      const s = (this.unitStats[from.uid] ??= { kills: 0, damage: 0 });
      s.damage += dmg;
    }
    if (dmg > 0) this.addFloat(target.x, target.y - 58, `${dmg}`, crit ? "#ffd166" : target.side === "enemy" ? "#ffffff" : "#ff6b6b", crit ? 16 : 13);
    this.burst(target.x, target.y - 24, crit ? "#ffd166" : "#ffffff", crit ? 8 : 4, 70);
    if (st.lifesteal > 0 && from.hp > 0) {
      from.hp = Math.min(from.maxHp, from.hp + dmg * st.lifesteal);
    }
    if (melee && target.st.thorns > 0 && !target.dead) {
      const ref = Math.max(1, Math.round(dmg * target.st.thorns));
      from.hp -= ref;
      from.hurtT = 0.1;
      this.addFloat(from.x, from.y - 58, `${ref}`, "#4ec46a", 11);
      if (from.hp <= 0) this.kill(from, target);
    }
    if (st.stunChance && Math.random() < st.stunChance) {
      target.stunT = Math.max(target.stunT, target.boss ? 0.4 : 0.9);
    }
    if (st.burn) {
      target.burnDps = st.atk * st.burn;
      target.burnT = 3;
    }
    if (st.slow) target.slowT = 1;
    if (target.hp <= 0 && !target.dead) this.kill(target, from);
  }

  private dealDamage(from: Entity, target: Entity, mult: number, melee: boolean) {
    this.applyHit(from, target, mult, melee);
    if (from.st.splash > 0) {
      const foes = this.alive(target.side).filter((f) => f !== target && Math.hypot(f.x - target.x, f.y - target.y) <= from.st.splash);
      for (const f of foes) this.applyHit(from, f, mult * 0.6, false);
      if (foes.length || from.st.splash >= 40) {
        this.particles.push({ x: target.x, y: target.y - 16, vx: 0, vy: 0, life: 0.35, maxLife: 0.35, color: from.sprite === "mage" ? "#ff8c42" : "#ffffff", size: from.st.splash, gravity: 0, kind: "ring" });
      }
    }
  }

  private attack(e: Entity) {
    const t = e.target!;
    e.attackT = 0.3;
    const aspd = e.st.aspd * (e.st.frenzy ? 1 + 0.9 * (1 - e.hp / e.maxHp) : 1) * (e.enraged ? 1.5 : 1);
    e.cd = 1 / Math.max(0.2, aspd);
    if (e.role === "healer" && t.side === e.side) {
      const heal = Math.round(e.st.atk * 2.2 + t.maxHp * 0.03);
      this.projectiles.push({ x: e.x, y: e.y - 40, from: e, target: t, speed: 520, kind: "heal", trail: [], heal, mult: 1 });
      return;
    }
    const ranged = e.role === "ranged" || e.role === "sniper" || e.role === "healer";
    if (!ranged) {
      this.hits.push({ t: 0.13, from: e, target: t, mult: 1 });
      return;
    }
    const kind: Projectile["kind"] = e.sprite === "mage" ? (e.classId === "oracle" || e.classId === "muse" ? "bolt" : "fire") : e.sprite === "jester" ? "note" : e.sprite === "archer" ? "arrow" : e.side === "enemy" ? "spit" : "knife";
    const targets: Entity[] = [t];
    if (e.st.multishot > 1) {
      const others = this.alive(t.side)
        .filter((f) => f !== t)
        .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
        .slice(0, e.st.multishot - 1);
      targets.push(...others);
    }
    for (const tg of targets) {
      this.projectiles.push({ x: e.x + (e.side === "ally" ? 14 : -14), y: e.y - 40, from: e, target: tg, speed: kind === "fire" ? 300 : 460, kind, trail: [], mult: 1 });
    }
  }

  private bossSpecial(e: Entity) {
    e.specialCd = e.boss ? 7 : 9;
    const victims = this.alive("ally").filter((a) => Math.hypot(a.x - e.x, a.y - e.y) < 130);
    this.shake = 0.5;
    this.particles.push({ x: e.x, y: e.y - 10, vx: 0, vy: 0, life: 0.5, maxLife: 0.5, color: "#ff6a00", size: 130, gravity: 0, kind: "ring" });
    this.addFloat(e.x, e.y - 120, e.boss ? "STOMP!" : "ROAR!", "#ff6a00", 14);
    for (const v of victims) this.applyHit(e, v, 1.4, true);
  }

  step(dt: number) {
    this.t += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2);
    // particles / floats always animate
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floats) {
      f.life -= dt;
      f.y += f.vy * dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
    for (const e of this.entities) {
      if (e.hurtT > 0) e.hurtT -= dt;
      if (e.attackT > 0) e.attackT -= dt;
      if (e.spawnT > 0) e.spawnT -= dt;
      if (e.dead && e.deadT > 0) e.deadT -= dt;
    }
    if (this.mode !== "battle") return;

    // sudden death: no battle drags on forever
    if (this.t > 90) {
      for (const e of this.entities) if (e.side === "enemy" && !e.dead) e.hp -= e.maxHp * 0.05 * dt;
      if (this.t - dt <= 90) this.floats.push({ x: FIELD_W / 2, y: 140, text: "SUDDEN DEATH", color: "#ff6b6b", life: 2.5, size: 16, vy: -6 });
    }
    // spawns
    for (const sp of this.pending) sp.delay -= dt;
    const ready = this.pending.filter((s) => s.delay <= 0);
    if (ready.length) {
      this.pending = this.pending.filter((s) => s.delay > 0);
      for (const sp of ready) {
        const e = enemyEntity(sp);
        this.entities.push(e);
        if (e.boss) {
          this.shake = 0.6;
          this.floats.push({ x: FIELD_W / 2, y: 120, text: `${e.name.toUpperCase()} APPROACHES`, color: "#ff6b6b", life: 2.2, size: 16, vy: -8 });
        } else if (e.elite) {
          this.floats.push({ x: FIELD_W / 2, y: 120, text: `ELITE: ${e.name.toUpperCase()}`, color: "#c084fc", life: 2, size: 14, vy: -8 });
        }
      }
    }

    // pending melee hits
    for (const h of this.hits) h.t -= dt;
    const due = this.hits.filter((h) => h.t <= 0);
    this.hits = this.hits.filter((h) => h.t > 0);
    for (const h of due) {
      if (h.from.dead || h.target.dead) continue;
      const d = Math.hypot(h.target.x - h.from.x, h.target.y - h.from.y);
      if (d <= h.from.st.range + 30) this.dealDamage(h.from, h.target, h.mult, true);
    }

    // entities
    for (const e of this.entities) {
      if (e.dead) continue;
      if (e.barrierT > 0) e.barrierT -= dt;
      if (e.stunT > 0) e.stunT -= dt;
      if (e.slowT > 0) e.slowT -= dt;
      if (e.burnT > 0) {
        e.burnT -= dt;
        e.hp -= e.burnDps * dt;
        if (Math.random() < dt * 6) this.particles.push({ x: e.x + (Math.random() - 0.5) * 20, y: e.y - 20 - Math.random() * 20, vx: 0, vy: -40, life: 0.4, maxLife: 0.4, color: "#ff8c42", size: 3, gravity: 0, kind: "square" });
        if (e.hp <= 0) {
          this.kill(e, null);
          continue;
        }
      }
      if (e.st.regen > 0 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.st.regen * dt);
      if (e.st.shieldwall) {
        e.shieldCd -= dt;
        if (e.shieldCd <= 0) {
          e.shieldCd = 6;
          e.shield = Math.round(e.maxHp * 0.2);
          this.particles.push({ x: e.x, y: e.y - 30, vx: 0, vy: 0, life: 0.4, maxLife: 0.4, color: "#9fd3ff", size: 30, gravity: 0, kind: "ring" });
        }
      }
      if ((e.boss || e.elite) && !e.enraged && e.hp < e.maxHp * 0.5) {
        e.enraged = true;
        this.addFloat(e.x, e.y - 100, "ENRAGED!", "#ff3b3b", 14);
      }
      if (e.boss || e.elite) {
        e.specialCd -= dt;
        if (e.specialCd <= 0 && this.alive("ally").some((a) => Math.hypot(a.x - e.x, a.y - e.y) < 130)) this.bossSpecial(e);
      }
      if (e.stunT > 0) {
        if (Math.random() < dt * 8) this.particles.push({ x: e.x + (Math.random() - 0.5) * 24, y: e.y - e.scale * 7 - 10, vx: 0, vy: -20, life: 0.4, maxLife: 0.4, color: "#ffd166", size: 3, gravity: 0, kind: "spark" });
        continue;
      }
      e.cd -= dt;
      if (!e.target || e.target.dead || (e.role === "healer" && e.target.side === e.side && e.target.hp >= e.target.maxHp * 0.98)) e.target = this.pickTarget(e);
      if (Math.random() < dt * 0.8) e.target = this.pickTarget(e) ?? e.target;
      const t = e.target;
      if (!t) continue;
      const dx = t.x - e.x, dy = t.y - e.y;
      const dist = Math.hypot(dx, dy);
      const stopDist = e.role === "healer" && t.side === e.side ? e.st.range * 0.8 : e.st.range;
      // allies hold formation until the enemy actually steps onto the field
      if (e.side === "ally" && t.side === "enemy" && t.x > FIELD_W - 40 && dist > stopDist) continue;
      if (dist > stopDist) {
        const sp = e.st.speed * (e.slowT > 0 ? 0.75 : 1) * (e.enraged ? 1.2 : 1);
        const step = Math.min(dist - stopDist + 1, sp * dt);
        e.x += (dx / dist) * step;
        e.y += (dy / dist) * step;
      } else if (e.cd <= 0) {
        this.attack(e);
      }
    }

    // separation
    const living = this.entities.filter((e) => !e.dead);
    for (let i = 0; i < living.length; i++) {
      for (let j = i + 1; j < living.length; j++) {
        const a = living[i], b = living[j];
        const minD = 14 + (a.scale + b.scale) * 1.6;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < minD) {
          const push = ((minD - d) / 2) * Math.min(1, dt * 10);
          const nx = dx / d, ny = dy / d;
          if (!a.boss) {
            a.x -= nx * push;
            a.y -= ny * push;
          }
          if (!b.boss) {
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
    }
    for (const e of living) {
      e.x = Math.max(16, Math.min(FIELD_W + 160, e.x));
      e.y = Math.max(250, Math.min(FIELD_H - 24, e.y));
    }

    // projectiles
    for (const p of this.projectiles) {
      const tx = p.target.x, ty = p.target.y - 28;
      const dx = tx - p.x, dy = ty - p.y;
      const d = Math.hypot(dx, dy);
      const step = p.speed * dt;
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();
      if (d <= step || p.target.dead) {
        p.x = tx;
        p.y = ty;
        if (!p.target.dead) {
          if (p.kind === "heal") {
            p.target.hp = Math.min(p.target.maxHp, p.target.hp + (p.heal ?? 0));
            this.addFloat(p.target.x, p.target.y - 60, `+${p.heal}`, "#4ec46a", 12);
            this.burst(p.target.x, p.target.y - 30, "#9ff0c8", 8, 50);
          } else {
            this.dealDamage(p.from, p.target, p.mult, false);
          }
        }
        p.speed = -1; // mark done
      } else {
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.speed > 0);

    // cleanup dead after fade
    this.entities = this.entities.filter((e) => !e.dead || e.deadT > 0 || e.side === "ally");

    // end conditions
    if (this.endT < 0) {
      const allies = this.alive("ally").length;
      const enemies = this.alive("enemy").length;
      if (allies === 0) {
        this.endT = 1.0;
        this.result = { won: false, kills: this.killCount, gold: this.goldEarned, unitStats: this.unitStats };
      } else if (enemies === 0 && this.pending.length === 0) {
        this.endT = 0.9;
        this.result = { won: true, kills: this.killCount, gold: this.goldEarned, unitStats: this.unitStats };
      }
    } else {
      this.endT -= dt;
      if (this.endT <= 0) {
        this.mode = "done";
        this.onEnd?.(this.result!);
      }
    }
  }
}

// ---------------- RENDERING ----------------
export interface RenderOpts {
  bg: HTMLImageElement | null;
  mode: "prep" | "battle" | "done";
  selectedUid: number | null;
  hoverUid: number | null;
  drag: { uid: number; x: number; y: number } | null;
  dropTarget: number | null;
  overHole: boolean;
  time: number;
  tint: string;
}

function hpColor(r: number) {
  return r > 0.5 ? "#4ec46a" : r > 0.25 ? "#ffd166" : "#ff5a5a";
}

export function entityBounds(e: Entity) {
  const { w, h } = spriteSize(e.sprite);
  return { x: e.x - (w * e.scale) / 2, y: e.y - h * e.scale, w: w * e.scale, h: h * e.scale };
}

export function render(ctx: CanvasRenderingContext2D, sim: BattleSim, o: RenderOpts) {
  const W = FIELD_W, H = FIELD_H;
  ctx.save();
  if (sim.shake > 0) {
    const s = sim.shake * 6;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  ctx.imageSmoothingEnabled = false;
  // background
  if (o.bg && o.bg.complete && o.bg.naturalWidth > 0) {
    const iw = o.bg.naturalWidth, ih = o.bg.naturalHeight;
    const sc = Math.max(W / iw, H / ih);
    const dw = iw * sc, dh = ih * sc;
    ctx.drawImage(o.bg, (W - dw) / 2, H - dh, dw, dh);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1b2a3a");
    g.addColorStop(1, "#2f4a2a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // ground shading
  const gg = ctx.createLinearGradient(0, 230, 0, H);
  gg.addColorStop(0, "rgba(0,0,0,0)");
  gg.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = gg;
  ctx.fillRect(0, 230, W, H - 230);

  // formation zone (prep)
  if (o.mode === "prep") {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -o.time * 20;
    ctx.strokeStyle = "rgba(255,230,150,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(ZONE.x1, ZONE.y1, ZONE.x2 - ZONE.x1, ZONE.y2 - ZONE.y1);
    ctx.fillStyle = "rgba(255,230,150,0.06)";
    ctx.fillRect(ZONE.x1, ZONE.y1, ZONE.x2 - ZONE.x1, ZONE.y2 - ZONE.y1);
    ctx.restore();
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.fillStyle = "rgba(255,230,150,0.8)";
    ctx.textAlign = "left";
    ctx.fillText("FORMATION", ZONE.x1 + 6, ZONE.y1 - 6);
    // enemy direction
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,120,120,0.85)";
    const ax = W - 20 + Math.sin(o.time * 4) * 4;
    ctx.fillText("ENEMIES  >>>", ax, ZONE.y1 - 6);
    // dismiss hole
    drawHole(ctx, o.time, o.overHole);
  }

  // entities sorted by y
  const ents = [...sim.entities].sort((a, b) => a.y - b.y);
  for (const e of ents) {
    if (e.dead && e.deadT <= 0) continue;
    const isDragged = o.drag && o.drag.uid === e.uid;
    const b = entityBounds(e);
    const bob = e.dead ? 0 : Math.sin(o.time * 3 + e.phase) * 1.5;
    const lunge = e.attackT > 0 ? Math.sin((e.attackT / 0.3) * Math.PI) * 10 * (e.side === "ally" ? 1 : -1) : 0;
    const x = isDragged ? o.drag!.x : e.x + lunge;
    const y = (isDragged ? o.drag!.y : e.y) + bob;
    const alpha = e.dead ? Math.max(0, e.deadT / 0.6) : isDragged ? 0.6 : 1;
    // shadow
    ctx.fillStyle = `rgba(0,0,0,${0.35 * alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, (isDragged ? o.drag!.y : e.y) + 2, b.w * 0.42, 6 + e.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    // selection / drop rings
    if (o.mode === "prep" && e.uid !== undefined) {
      if (o.dropTarget === e.uid) {
        ctx.strokeStyle = "#4ec46a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 2, b.w * 0.55 + Math.sin(o.time * 8) * 2, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (o.selectedUid === e.uid) {
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -o.time * 30;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 2, b.w * 0.55, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (o.hoverUid === e.uid) {
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 2, b.w * 0.55, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // outline color
    let outline: string | undefined;
    if (e.side === "ally" && e.rarity && e.rarity !== "normal") {
      outline = e.rarity === "prism" ? `hsl(${(o.time * 120) % 360} 100% 65%)` : RARITY_COLORS[e.rarity];
    }
    if (e.enraged) outline = "#ff3b3b";
    if (e.dead) {
      ctx.save();
      ctx.translate(x, e.y);
      ctx.rotate(((1 - alpha) * Math.PI) / 2.5 * (e.side === "ally" ? -1 : 1));
      drawSprite(ctx, e.sprite, 0, 0, e.scale, { pal: e.pal, flip: e.side === "enemy", alpha, outline });
      ctx.restore();
      continue;
    }
    // spawn in
    if (e.spawnT > 0) {
      ctx.globalAlpha = 1 - e.spawnT / 0.4;
    }
    drawSprite(ctx, e.sprite, x, y, e.scale, { pal: e.pal, flip: e.side === "enemy", alpha, outline });
    if (e.hurtT > 0) {
      drawSprite(ctx, e.sprite, x, y, e.scale, { pal: e.pal, flip: e.side === "enemy", tint: "#ffffff", alpha: Math.min(1, e.hurtT / 0.16) * 0.9 });
    }
    if (e.barrierT > 0 || e.shield > 0) {
      ctx.strokeStyle = e.barrierT > 0 ? "rgba(124,245,255,0.8)" : "rgba(159,211,255,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y - b.h / 2, b.w * 0.6 + 4, b.h * 0.55 + 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // HP bar
    if (!isDragged && (e.side === "ally" || e.hp < e.maxHp || e.boss || e.elite || o.mode === "battle")) {
      const bw = e.boss ? 90 : e.elite ? 60 : 40;
      const bx = Math.round(e.x - bw / 2);
      const by = Math.round(b.y - 12);
      ctx.fillStyle = "#0b0810";
      ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
      ctx.fillStyle = "#3a2a3a";
      ctx.fillRect(bx, by, bw, 5);
      const r = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = e.side === "ally" ? hpColor(r) : "#ff5a5a";
      ctx.fillRect(bx, by, Math.round(bw * r), 5);
      if (e.shield > 0) {
        ctx.fillStyle = "#9fd3ff";
        ctx.fillRect(bx, by, Math.round(bw * Math.min(1, e.shield / e.maxHp)), 2);
      }
      if (e.side === "ally" && e.level !== undefined) {
        ctx.fillStyle = "#0b0810";
        ctx.fillRect(bx - 22, by - 3, 20, 12);
        ctx.fillStyle = e.rarity === "normal" ? "#ffd166" : RARITY_COLORS[e.rarity!];
        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${e.level}`, bx - 12, by + 6);
      }
      if (e.boss || e.elite) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillText(e.name.toUpperCase(), e.x, by - 5);
      }
    }
  }

  // projectiles
  for (const p of sim.projectiles) {
    ctx.save();
    if (p.kind === "arrow" || p.kind === "knife") {
      const prev = p.trail[p.trail.length - 1] ?? { x: p.x - 1, y: p.y };
      const a = Math.atan2(p.y - prev.y, p.x - prev.x);
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      ctx.fillStyle = "#e8ecf2";
      ctx.fillRect(-10, -1, 14, 2);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(2, -2, 4, 4);
    } else if (p.kind === "fire" || p.kind === "spit") {
      const col = p.kind === "fire" ? "#ff8c42" : "#9bff5a";
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        ctx.globalAlpha = (i / p.trail.length) * 0.6;
        ctx.fillStyle = col;
        ctx.fillRect(t.x - 3, t.y - 3, 6, 6);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff3b0";
      ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
      ctx.fillStyle = col;
      ctx.fillRect(p.x - 6, p.y - 2, 12, 4);
      ctx.fillRect(p.x - 2, p.y - 6, 4, 12);
    } else if (p.kind === "bolt" || p.kind === "note") {
      const col = p.kind === "bolt" ? "#7cf5ff" : "#f0abfc";
      ctx.fillStyle = col;
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        ctx.globalAlpha = (i / p.trail.length) * 0.7;
        ctx.fillRect(t.x - 2, t.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;
      ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    } else if (p.kind === "heal") {
      ctx.fillStyle = "#9ff0c8";
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        ctx.globalAlpha = (i / p.trail.length) * 0.7;
        ctx.fillRect(t.x - 2, t.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#4ec46a";
      ctx.fillRect(p.x - 5, p.y - 2, 10, 4);
      ctx.fillRect(p.x - 2, p.y - 5, 4, 10);
    }
    ctx.restore();
  }

  // particles
  for (const p of sim.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    if (p.kind === "square") {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    } else if (p.kind === "spark") {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y) + 1, 1, 1);
    } else if (p.kind === "ring") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * (1.4 - a * 0.9), p.size * 0.45 * (1.4 - a * 0.9), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === "beam") {
      const g = ctx.createLinearGradient(0, p.y - 160, 0, p.y);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(1, p.color);
      ctx.fillStyle = g;
      ctx.fillRect(p.x - p.size / 2 + (1 - a) * p.size * 0.4, p.y - 160, p.size * a + 2, 160);
    }
  }
  ctx.globalAlpha = 1;

  // floating texts
  for (const f of sim.floats) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.font = `${f.size}px 'Press Start 2P', monospace`;
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawHole(ctx: CanvasRenderingContext2D, time: number, hot: boolean) {
  const { x, y, r } = HOLE;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 2, x, y, r + 8);
  g.addColorStop(0, "#000000");
  g.addColorStop(0.6, hot ? "#5a1030" : "#1a0a2a");
  g.addColorStop(1, "rgba(30,10,50,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r + 8, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = hot ? `rgba(255,90,120,${0.6 - i * 0.15})` : `rgba(180,120,255,${0.5 - i * 0.12})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, r - i * 7, (r - i * 7) * 0.55, time * (1 + i * 0.5), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.font = "7px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = hot ? "#ff8aa0" : "rgba(220,200,255,0.85)";
  ctx.fillText("DISMISS", x, y + r + 16);
  ctx.fillText("(drop here)", x, y + r + 27);
  ctx.restore();
}
