import { useEffect, useRef, type RefObject } from "react";
import { GAME_H, GAME_W, blit, frameOf } from "../game/art";
import { RARITIES, STAGES, type ArenaId } from "../game/data";
import { defOf, type Enemy, type GameState, type Projectile, type Unit } from "../game/engine";

const INK = "#181425";
const SMALL = "8px Silk";
const BIG = "18.6667px Jersey";

/** Pixel-font text with a 1px ink outline, snapped to whole pixels so it stays on the art grid. */
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, color: string, font = SMALL) {
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const left = Math.round(x - ctx.measureText(value).width / 2);
  const base = Math.round(y);
  ctx.fillStyle = INK;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2], [-1, 2], [1, 2]]) ctx.fillText(value, left + dx, base + dy);
  ctx.fillStyle = color;
  ctx.fillText(value, left, base);
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = "#18142566";
  ctx.fillRect(x - w + 2, y - 2, w * 2 - 4, 4);
  ctx.fillRect(x - w, y - 1, w * 2, 2);
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, value: number, color: string) {
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = "#3a4466";
  ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, Math.ceil((w - 2) * Math.min(1, value))), 2);
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x - w + 3, y - 3, w * 2 - 6, 1);
  ctx.fillRect(x - w + 3, y + 3, w * 2 - 6, 1);
  ctx.fillRect(x - w, y - 1, 1, 3);
  ctx.fillRect(x + w - 1, y - 1, 1, 3);
  ctx.fillRect(x - w + 1, y - 2, 2, 1);
  ctx.fillRect(x + w - 3, y - 2, 2, 1);
  ctx.fillRect(x - w + 1, y + 2, 2, 1);
  ctx.fillRect(x + w - 3, y + 2, 2, 1);
}

const MOTES: Record<ArenaId, { colors: string[]; rise: number }> = {
  temple: { colors: ["#fee761", "#ffffff"], rise: 0 },
  burrow: { colors: ["#ead4aa", "#e4a672"], rise: -4 },
  hive: { colors: ["#ffffff", "#fee761"], rise: 5 },
  rotwood: { colors: ["#2ce8f5", "#f6757a"], rise: 6 },
};

function motes(ctx: CanvasRenderingContext2D, clock: number, map: ArenaId) {
  const { colors, rise } = MOTES[map];
  for (let i = 0; i < 16; i++) {
    if ((i + Math.floor(clock * 1.5 + i * 0.3)) % 4 === 0) continue;
    const x = Math.round((i * 67 + 23 + Math.sin(clock * 0.5 + i) * 8) % GAME_W);
    const drift = (((i * 41 - clock * rise) % 120) + 120) % 120;
    const y = Math.round(18 + drift + Math.sin(clock * 0.8 + i * 2) * 3);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, 1, 1);
  }
}

function drawUnit(ctx: CanvasRenderingContext2D, u: Unit, g: GameState, clock: number) {
  const def = defOf(u);
  const x = Math.round(u.x);
  const y = Math.round(u.y);
  const [, , fw, fh] = frameOf(def.sprite);
  const battle = g.phase === "battle";
  let frame = Math.floor(clock * 2.2 + u.id * 0.37) % 2 === 1 ? `${def.sprite}_b` : def.sprite;
  let lift = 0;
  if (battle && u.moving) {
    // Frogs hop: squash on the ground, stretch in the air.
    const hop = Math.abs(Math.sin(clock * 9 + u.id));
    lift = Math.round(hop * 4);
    frame = hop < 0.35 ? `${def.sprite}_b` : def.sprite;
  }
  shadow(ctx, x, y, Math.round(fw * 0.3));
  if (g.selected === u.id) ring(ctx, x, y, Math.round(fw * 0.42), "#fee761");
  if (u.summon > 0) {
    const t = u.summon * 2;
    ring(ctx, x, y, Math.round(8 + (1 - t) * 12), t > 0.4 ? "#ffffff" : "#fee761");
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 10 + i * 4, y - 4 - Math.round(16 * Math.abs(Math.sin(i * 5 + t * 3))), 1, 2);
  }
  blit(ctx, frame, x + (u.swing > 0.55 ? 3 : 0), y - lift, u.flash > 0.75);
  const top = y - fh - lift;
  if (u.heroId) {
    // The hero carries a heart badge with a number, like a roguelite health counter.
    blit(ctx, "icon_heart", x - 9, top - 1);
    text(ctx, `${Math.ceil(u.hp)}`, x + 9, top - 5, "#ffffff", BIG);
  } else {
    bar(ctx, x - 8, top - 5, 16, u.hp / u.maxHp, "#63c74d");
    ctx.fillStyle = INK;
    ctx.fillRect(x - 12, top - 5, 4, 4);
    ctx.fillStyle = u.branch ? "#ffffff" : RARITIES[u.rarity].color;
    ctx.fillRect(x - 11, top - 4, 2, 2);
  }
  if (u.swing > 0.55 && !def.shot) slash(ctx, x + Math.round(fw / 2) + 3, y - Math.round(fh / 2), 1, u.swing > 0.78);
}

function slash(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, bright: boolean) {
  ctx.fillStyle = bright ? "#ffffff" : "#fee761";
  ctx.fillRect(x, y - 5, 2, 2);
  ctx.fillRect(x + dir * 2, y - 3, 2, 3);
  ctx.fillRect(x + dir * 3, y, 2, 3);
  ctx.fillRect(x + dir * 2, y + 3, 2, 2);
}

function drawBug(ctx: CanvasRenderingContext2D, e: Enemy, g: GameState, clock: number) {
  const x = Math.round(e.x);
  const y = Math.round(e.y);
  const [, , fw, fh] = frameOf(e.sprite);
  const boss = e.kind === "boss";
  const hover = e.flying ? (boss ? 8 : 12) + Math.round(Math.sin(clock * 5 + e.id) * 2) : 0;
  const beat = Math.floor(clock * (e.flying ? 8 : e.moving ? 6 : 2.2) + e.id * 0.61) % 2 === 1;
  shadow(ctx, x, y, Math.round(fw * (e.flying ? 0.22 : 0.34)));
  // A one-frame white flash on hit; even briefer for bosses, which are hit constantly and fill a fifth of the screen.
  blit(ctx, beat ? `${e.sprite}_b` : e.sprite, x - (e.swing > 0.55 ? 3 : 0), y - hover, e.flash > (boss ? 0.92 : 0.75));
  const top = y - hover - fh;
  if (!boss && e.hp < e.maxHp) bar(ctx, x - 8, top - 5, 16, e.hp / e.maxHp, "#e43b44");
  if (e.stun > 0 && g.phase === "battle") {
    ctx.fillStyle = Math.floor(clock * 8) % 2 ? "#fee761" : "#ffffff";
    ctx.fillRect(x - 6, top - 9, 2, 2);
    ctx.fillRect(x + 4, top - 11, 2, 2);
    ctx.fillRect(x - 1, top - 13, 2, 2);
  }
  if (e.swing > 0.55 && !e.ranged) slash(ctx, x - Math.round(fw / 2) - 5, y - hover - Math.round(fh / 2), -1, e.swing > 0.78);
}

function drawShot(ctx: CanvasRenderingContext2D, p: Projectile) {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const tip = p.dir > 0 ? 4 : -1;
  ctx.fillStyle = INK;
  if (p.kind === "bolt") {
    ctx.fillRect(x - 3, y - 3, 7, 7);
    ctx.fillStyle = "#0099db";
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillStyle = "#2ce8f5";
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, y, 1, 1);
    return;
  }
  ctx.fillRect(x - 2, y - 1, 7, 3);
  ctx.fillStyle = p.kind === "sting" ? "#fee761" : p.kind === "arrow" ? "#ead4aa" : "#e43b44";
  ctx.fillRect(x - 1, y, 5, 1);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - 1 + tip, y, 1, 1);
}

export function Battlefield({ gameRef }: { gameRef: RefObject<GameState> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    ctx.imageSmoothingEnabled = false;
    // Canvas text needs the pixel fonts loaded before the first banner or damage number.
    void document.fonts?.load(SMALL);
    void document.fonts?.load(BIG);
    let id = 0;
    let last = -Infinity;
    const paint = (now: number) => {
      id = requestAnimationFrame(paint);
      if (now - last < 30) return;
      last = now;
      const g = gameRef.current;
      const { world } = g;
      const clock = reduced.matches ? 0 : world.time;
      ctx.clearRect(0, 0, GAME_W, GAME_H);
      motes(ctx, clock, STAGES[g.stageIdx].map);
      ctx.save();
      if (!reduced.matches && world.shake > 0.2) ctx.translate(Math.round(Math.sin(now) * world.shake * 3), 0);
      const actors = [...world.units, ...world.enemies].filter((actor) => actor.alive).sort((a, b) => a.y - b.y);
      for (const actor of actors) {
        if ("cls" in actor) drawUnit(ctx, actor, g, clock);
        else drawBug(ctx, actor, g, clock);
      }
      for (const shot of world.projectiles) drawShot(ctx, shot);
      for (const p of world.puffs) {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.life > 0.2 ? 2 : 1, p.life > 0.2 ? 2 : 1);
      }
      for (const f of world.floaters) {
        // Pixel effects blink out instead of fading.
        if (f.life < 0.2 && Math.floor(now / 50) % 2) continue;
        text(ctx, f.text, f.x, f.y, f.color, f.big ? BIG : SMALL);
      }
      ctx.restore();

      const boss = g.phase === "battle" ? world.enemies.find((enemy) => enemy.kind === "boss") : undefined;
      const banner = world.banner;
      if (boss) {
        text(ctx, boss.name.toUpperCase(), GAME_W / 2, 17, "#ffffff", BIG);
        ctx.fillStyle = INK;
        ctx.fillRect(159, 21, 162, 8);
        ctx.fillStyle = "#3a4466";
        ctx.fillRect(161, 23, 158, 4);
        const fill = Math.max(0, Math.ceil(158 * (boss.hp / boss.maxHp)));
        ctx.fillStyle = "#e43b44";
        ctx.fillRect(161, 23, fill, 4);
        ctx.fillStyle = "#f6757a";
        ctx.fillRect(161, 23, fill, 1);
      } else if (banner && banner.life > 0 && (g.phase === "prepare" || g.phase === "battle")) {
        text(ctx, banner.text, GAME_W / 2, 17, banner.color, BIG);
        text(ctx, banner.sub, GAME_W / 2, 27, "#ffffff");
      }
      if (world.flash > 0 && !reduced.matches && Math.floor(now / 60) % 2) {
        ctx.fillStyle = "#ffffff55";
        ctx.fillRect(0, 0, GAME_W, GAME_H);
      }
    };
    id = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(id);
  }, [gameRef]);

  return <canvas className="battle-canvas" ref={ref} width={GAME_W} height={GAME_H} aria-hidden="true" />;
}
