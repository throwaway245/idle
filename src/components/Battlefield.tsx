import { useEffect, useRef } from "react";
import type { GameState } from "../game/engine";
import { STAGES, type StageDef } from "../game/data";
import { drawBar, drawNumber, drawSprite, getSprite } from "../game/sprites";

const W = 320;
const H = 180;

/* ---------------------------------------------------------------
   procedural pixel background — bricks, arches, torches, fog
---------------------------------------------------------------- */
function drawBackground(ctx: CanvasRenderingContext2D, st: StageDef, t: number) {
  ctx.fillStyle = st.wall;
  ctx.fillRect(0, 0, W, H);

  // brick wall
  for (let y = 0; y < 152; y += 10) {
    const off = (y / 10) % 2 ? 8 : 0;
    for (let x = -16; x < W + 16; x += 16) {
      const v = ((x * 7 + y * 13) % 5) / 5;
      ctx.fillStyle = v > 0.62 ? st.wall2 : st.wall;
      ctx.fillRect(x + off, y, 15, 9);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x + off, y + 9, 15, 1);
      ctx.fillRect(x + off + 15, y, 1, 10);
    }
  }

  // far arches
  for (const ax of [96, 196]) {
    ctx.fillStyle = st.floorDark;
    ctx.fillRect(ax, 62, 34, 90);
    ctx.fillRect(ax + 4, 52, 26, 12);
    ctx.fillRect(ax + 8, 46, 18, 8);
    ctx.fillStyle = st.wall;
    ctx.fillRect(ax + 6, 70, 22, 82);
    ctx.fillStyle = st.fog;
    ctx.globalAlpha = 0.1;
    ctx.fillRect(ax + 6, 70, 22, 82);
    ctx.globalAlpha = 1;
  }

  // stalactites
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 36;
    const h = 8 + ((i * 37) % 18);
    for (let s = 0; s < h; s += 2) {
      ctx.fillStyle = s % 4 === 0 ? st.floorDark : st.wall2;
      ctx.fillRect(x - s / 4, s, 3 + s / 2, 2);
    }
  }

  // floor
  ctx.fillStyle = st.floor;
  ctx.fillRect(0, 152, W, H - 152);
  ctx.fillStyle = st.floorDark;
  for (let y = 152; y < H; y += 6) {
    for (let x = 0; x < W; x += 4) {
      if ((x / 4 + y / 6) % 3 === 0) ctx.fillRect(x, y, 3, 1);
    }
  }
  for (let x = 0; x < W; x += 22) ctx.fillRect(x, 152, 1, H - 152);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(0, 152, W, 2);

  // torches
  for (const tx of [64, 246]) {
    ctx.fillStyle = "#241C19";
    ctx.fillRect(tx, 74, 2, 26);
    ctx.fillRect(tx - 3, 98, 8, 3);
    const fl = Math.floor(t * 8 + tx) % 3;
    ctx.fillStyle = "#8A5F1B";
    ctx.fillRect(tx - 3, 62, 8, 12);
    ctx.fillStyle = "#F2B33D";
    ctx.fillRect(tx - 2, 64 + fl, 6, 10 - fl);
    ctx.fillStyle = "#F2E4C9";
    ctx.fillRect(tx, 68 + fl, 2, 5);
    ctx.fillStyle = "rgba(242,179,61,0.10)";
    ctx.fillRect(tx - 22, 50, 46, 60);
  }

  // gate / base on the far left
  ctx.fillStyle = "#241C19";
  ctx.fillRect(0, 74, 34, 86);
  ctx.fillStyle = st.floorDark;
  ctx.fillRect(4, 86, 26, 74);
  ctx.fillStyle = st.wall2;
  for (let y = 78; y < 96; y += 6) ctx.fillRect(2, y, 30, 5);
  ctx.fillStyle = st.accent;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(8, 100, 18, 50);
  ctx.globalAlpha = 1;

  // fog
  ctx.fillStyle = st.fog;
  ctx.globalAlpha = 0.07;
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
  ctx.globalAlpha = 1;
}

function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.fillRect(Math.round(x - w / 2), Math.round(y + 1), w, 3);
}

/* ---------------------------------------------------------------
   main draw
---------------------------------------------------------------- */
function draw(ctx: CanvasRenderingContext2D, g: GameState) {
  const st = STAGE_CACHE[g.stageIdx] ?? STAGE_CACHE[0];
  const w = g.world;
  const t = w.time;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (w.shake > 0.01) {
    const s = w.shake * 5;
    ctx.translate(Math.round((Math.random() - 0.5) * s), Math.round((Math.random() - 0.5) * s));
  }

  drawBackground(ctx, st, t);

  // enemies
  const sorted = [...w.enemies].sort((a, b) => a.y - b.y);
  for (const e of sorted) {
    const name = `enemy_${e.kind}`;
    const img = getSprite(name);
    const px = Math.round(e.x - img.width / 2);
    const py = Math.round(e.y - img.height + 6);
    drawShadow(ctx, e.x, e.y + 2, img.width - 2);
    const bob = Math.sin(t * 4 + e.id) * 1.2;
    drawSprite(ctx, name, px + (e.swing > 0.5 ? -3 : 0), py + bob, {
      flip: true,
      tint: e.flash > 0.05 ? "#FFFFFF" : undefined,
      alpha: e.stun > 0 ? 0.75 : 1,
    });
    const barW = e.kind === "boss" ? 30 : 16;
    drawBar(
      ctx,
      Math.round(e.x - barW / 2),
      py - 5,
      barW,
      3,
      e.hp / e.maxHp,
      e.kind === "boss" ? "#B23A2E" : "#E2705C",
    );
  }

  // units
  for (const u of [...w.units].sort((a, b) => a.y - b.y)) {
    const name = u.branch ? `unit_${u.cls}` : `unit_${u.cls}`;
    const img = getSprite(name);
    const px = Math.round(u.x - img.width / 2 + (u.swing > 0.5 ? 3 : 0));
    const py = Math.round(u.y - img.height + 6 + Math.sin(u.bob) * 1.1 + u.summon * 10);
    drawShadow(ctx, u.x, u.y + 2, img.width - 2);
    if (u.summon > 0.25) {
      ctx.fillStyle = "#F2B33D";
      ctx.globalAlpha = u.summon * 0.5;
      ctx.fillRect(px - 2, py - 2, img.width + 4, img.height + 4);
      ctx.globalAlpha = 1;
    }
    drawSprite(ctx, name, px, py, { tint: u.flash > 0.05 ? "#FFFFFF" : undefined });
    if (u.stars > 1) {
      for (let i = 0; i < u.stars; i++) {
        drawSprite(ctx, "icon_star", px - 2 + i * 5, py - 6, { alpha: 1 });
      }
    }
    const barW = 16;
    drawBar(ctx, Math.round(u.x - barW / 2), py - (u.stars > 1 ? 12 : 5), barW, 3, u.hp / u.maxHp, "#4E9E6A");
  }

  // projectiles
  for (const p of w.projectiles) {
    if (p.kind === "arrow") {
      ctx.fillStyle = "#8A6A4A";
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 7, 1);
      ctx.fillStyle = "#E8E8F0";
      ctx.fillRect(Math.round(p.x) + 6, Math.round(p.y), 2, 1);
    } else if (p.kind === "bolt") {
      ctx.fillStyle = "#7B57C4";
      ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 5, 5);
      ctx.fillStyle = "#6FC7D8";
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3);
    } else {
      ctx.fillStyle = "#C9B08A";
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 9, 2);
    }
  }

  // floaters
  for (const f of w.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    drawNumber(ctx, f.text, f.x, f.y, f.color, f.scale, true);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // full-screen flash
  if (w.flash > 0.01) {
    ctx.fillStyle = "#F2B33D";
    ctx.globalAlpha = Math.min(0.85, w.flash * 0.8);
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}

const STAGE_CACHE: StageDef[] = STAGES;

export function setStages(_s: StageDef[]) {
  /* stages are static; kept for parity with the original clone */
}

export function Battlefield({
  gameRef,
  banner,
}: {
  gameRef: React.RefObject<GameState | null>;
  banner?: React.ReactNode;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const g = gameRef.current;
      const canvas = ref.current;
      if (canvas && g) {
        const ctx = canvas.getContext("2d");
        if (ctx) draw(ctx, g);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [gameRef]);

  return (
    <div className="relative w-full overflow-hidden bg-ink" style={{ aspectRatio: "16 / 9" }}>
      <canvas ref={ref} width={W} height={H} className="absolute inset-0 h-full w-full" />
      {banner}
    </div>
  );
}
