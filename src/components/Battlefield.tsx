import { useEffect, useRef, type RefObject } from "react";
import { blit, frameOf } from "../game/art";
import { bossName, CLASSES, STAGES } from "../game/data";
import type { Enemy, GameState, Unit } from "../game/engine";
import { drawNumber } from "../game/digits";

const W = 190;
const H = 130;
const screenX = (x: number) => Math.round(x * W / 320);
const footY = (y: number) => Math.round(93 + (y - 142) * 0.85);

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = "#231e283e";
  ctx.fillRect(x - w + 2, y - 2, w * 2 - 4, 4);
  ctx.fillRect(x - w, y - 1, w * 2, 2);
}

function lifeBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, value: number, color: string) {
  ctx.fillStyle = "#302e35";
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, Math.round((w - 2) * value)), 1);
}

function motes(ctx: CanvasRenderingContext2D, clock: number, map: string) {
  if (map === "forest" || map === "canyon") {
    for (let i = 0; i < 12; i++) {
      const xx = Math.floor((194 + i * 37 - (clock * (3 + i % 4)) % 194) % 194);
      const yy = Math.floor(65 + (i * 17) % 55 + Math.sin(clock * 0.7 + i) * 4);
      ctx.fillStyle = map === "forest" ? (i % 3 ? "#e7e2aeaa" : "#fcf1ceaa") : "#e4bc8a9f";
      if (yy > 82 && (i + Math.floor(clock / 2)) % 5 !== 0) ctx.fillRect(xx, yy, i % 5 ? 1 : 2, 1);
    }
  } else {
    for (let i = 0; i < 18; i++) {
      const x = Math.round((i * 67 + Math.sin(clock + i) * 2 + 190) % 190);
      const y = Math.round(87 - ((clock * (3 + i % 4) + i * 13) % 75));
      ctx.fillStyle = map === "cave" ? "#9fc2d06c" : "#ef93698c";
      if ((i + Math.floor(clock * 2)) % 3) ctx.fillRect(x, y, 1, 1);
    }
  }
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, color: string) {
  const w = Math.round(8 + time * 9);
  ctx.fillStyle = color;
  ctx.fillRect(x - w + 5, y - 2, w * 2 - 10, 1);
  ctx.fillRect(x - w + 5, y + 3, w * 2 - 10, 1);
  ctx.fillRect(x - w, y, 3, 2);
  ctx.fillRect(x + w - 3, y, 3, 2);
  ctx.fillRect(x - w + 3, y - 1, 2, 1);
  ctx.fillRect(x + w - 5, y - 1, 2, 1);
  ctx.fillRect(x - w + 3, y + 2, 2, 1);
  ctx.fillRect(x + w - 5, y + 2, 2, 1);
}

function character(
  ctx: CanvasRenderingContext2D,
  actor: Unit | Enemy,
  g: GameState,
  motion: number,
) {
  const unit = "cls" in actor;
  const x = screenX(actor.x);
  const y = footY(actor.y);
  const busy = g.phase === "battle";
  const boss = !unit && actor.kind === "boss";
  if (x > W + 20) return;
  const skirmish = busy && actor.swing > 0.48;
  const bounce = Math.floor(motion * (busy ? 8 : 3) + actor.id * 0.62) % (busy ? 3 : 7) === 1;
  const stride = busy && bounce && !boss && !skirmish;
  const stage = STAGES[g.stageIdx];
  const leader = boss ? bossName(stage, g.wave) : null;
  const largeSprite = leader === "Bloodtail" ? "boss_bloodtail" : leader === "Beholder" ? "boss_beholder" : null;
  const wildPack = stage.map === "canyon" && !unit && !boss && actor.kind !== "skeleton";
  const baseSprite = unit ? CLASSES[actor.cls].unit : largeSprite ?? (wildPack ? "enemy_brute" : `enemy_${actor.kind}`);
  const sprite = stride && !wildPack && (unit || (actor.kind !== "brute" && actor.kind !== "boss")) ? `${baseSprite}_walk` : baseSprite;
  const size = largeSprite ? 1.25 : boss ? 1.7 : !unit && actor.kind === "brute" ? 1.2 : 1;
  const head = Math.round(y - frameOf(sprite)[3] * size);
  const selected = unit && g.selected === actor.id;
  const outline = actor.flash > 0.65 ? "#ffead0" : selected ? "#f5dda1" : unit ? actor.branch?.color ?? {
    normal: undefined, advanced: "#679b68", rare: "#6296bd", legendary: "#d9b469", prism: "#d680be",
  }[actor.rarity] : undefined;

  shadow(ctx, x, y, boss ? 17 : unit && actor.cls === "cavalry" ? 11 : 8);
  if (selected) ring(ctx, x, y, 0.12, "#fae5a2");
  if (unit && actor.summon > 0) {
    const remaining = actor.summon * 2;
    ring(ctx, x, y, 1 - remaining, remaining > 0.35 ? "#ffeab2" : "#d7b2689c");
    ctx.fillStyle = "#fcedc5c4";
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 9 + i * 3, y - 3 - Math.round(11 * Math.abs(Math.sin(i * 5 + remaining * 3))), 1, 2);
  }
  const hover = largeSprite === "boss_beholder" ? 8 + Math.round(Math.sin(motion * 3) * 2) : 0;
  blit(ctx, sprite, x + (skirmish ? (unit ? 2 : -2) : 0), y - (bounce ? 1 : 0) - hover, size, outline);
  if (unit || (!boss && actor.hp < actor.maxHp)) {
    lifeBar(ctx, x - 5, head - 4, 11, actor.hp / actor.maxHp, unit ? "#91ce88" : "#d57369");
    if (unit) {
      ctx.fillStyle = "#76aec8";
      ctx.fillRect(x - 4, head - 1, 4, 1);
    }
  }
  if (skirmish && ((unit && !CLASSES[actor.cls].ranged) || !unit)) {
    const dir = unit ? 1 : -1;
    const arc = x + 10 * dir;
    ctx.fillStyle = actor.swing > 0.76 ? "#ffedbb" : "#f5c988aa";
    ctx.fillRect(arc + dir * 2, y - 11, 2, 1);
    ctx.fillRect(arc + dir * 3, y - 9, 3, 1);
    ctx.fillRect(arc + dir, y - 7, 2, 1);
  }
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, color: string, size: number) {
  ctx.font = `${size}px 'Cabinet Text', monospace`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#251d29";
  ctx.fillText(value, x - 1, y);
  ctx.fillText(value, x + 1, y);
  ctx.fillText(value, x, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function Battlefield({ gameRef }: { gameRef: RefObject<GameState> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    ctx.imageSmoothingEnabled = false;
    let id = 0;
    let last = -Infinity;
    const paint = (now: number) => {
      id = requestAnimationFrame(paint);
      if (now - last < 30) return;
      last = now;
      const g = gameRef.current;
      const { world } = g;
      const clock = reduced.matches ? 0 : world.time;
      ctx.clearRect(0, 0, W, H);
      motes(ctx, clock, STAGES[g.stageIdx].map);
      ctx.save();
      if (!reduced.matches && world.shake > 0.2) ctx.translate(Math.round(Math.sin(now) * world.shake * 2), 0);
      const actors = [...world.units, ...world.enemies].filter((actor) => actor.alive).sort((a, b) => a.y - b.y);
      for (const actor of actors) character(ctx, actor, g, clock);
      for (const shot of world.projectiles) {
        const x = screenX(shot.x);
        const y = footY(shot.y);
        ctx.fillStyle = shot.kind === "bolt" ? "#78a5e9" : "#8b5c3e";
        ctx.fillRect(x - 4, y, 5, shot.kind === "bolt" ? 2 : 1);
        ctx.fillStyle = shot.kind === "bolt" ? "#c9f5f2" : "#fff0db";
        ctx.fillRect(x + 1, y, 2, 1);
      }
      for (const f of world.floaters) {
        ctx.globalAlpha = Math.min(1, f.life * 3);
        if (/^[0-9+-]+$/.test(f.text)) drawNumber(ctx, f.text, screenX(f.x), footY(f.y) - 13, f.color);
        else text(ctx, f.text === "+G" ? "+Gold" : f.text, screenX(f.x), footY(f.y) - 6, f.color, 9);
      }
      ctx.restore();
      const boss = g.phase === "battle" && world.enemies.find((enemy) => enemy.kind === "boss");
      if (boss) {
        text(ctx, bossName(STAGES[g.stageIdx], g.wave), 96, 33, "#f3e2d9", 12);
        lifeBar(ctx, 39, 36, 113, boss.hp / boss.maxHp, "#d96260");
      }
      const banner = world.banner;
      if (banner && banner.life > 0 && g.phase !== "clear" && !boss) {
        const width = Math.min(166, Math.max(80, banner.text.length * 5 + 14));
        ctx.fillStyle = "#2c2232d4";
        ctx.fillRect(Math.round(95 - width / 2), 28, width, 22);
        ctx.fillStyle = "#af8864";
        ctx.fillRect(Math.round(95 - width / 2), 28, width, 1);
        ctx.fillRect(Math.round(95 - width / 2), 49, width, 1);
        text(ctx, banner.text, 95, 39, banner.color, 13);
        text(ctx, banner.sub, 95, 47, "#efe0cd", 9);
      }
      if (world.flash > 0 && !reduced.matches) {
        ctx.fillStyle = `rgba(255, 215, 120, ${world.flash * 0.36})`;
        ctx.fillRect(0, 0, W, H);
      }
    };
    id = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(id);
  }, [gameRef]);

  return <canvas className="battle-canvas" ref={ref} width={W} height={H} aria-hidden="true" />;
}