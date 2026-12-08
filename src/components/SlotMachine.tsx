import { useCallback, useEffect, useRef, useState } from "react";
import { SYMBOLS, SYMBOL_COLORS, SYMBOL_NAMES, SYMBOL_TO_CLASS, CLASSES, RARITY_COLORS } from "@/game/data";
import { LINES, pickSymbol, symbolWeights } from "@/game/slot";
import { drawSprite, SYMBOL_SPRITE, spriteSize } from "@/game/sprites";
import type { Action, RunState } from "@/game/run";
import { canNudge, canSpin, isEmergencySpin, overCapacity, reelMods, spinCost } from "@/game/run";
import type { SymbolId } from "@/game/types";
import { sfx } from "@/game/sfx";
import { PixelIcon } from "./ui";
import { cn } from "@/utils/cn";

const CELL = 86;
const GAP = 6;
const PAD = 8;
const WIN_W = CELL * 3 + GAP * 2 + PAD * 2;
const WIN_H = CELL * 3 + GAP * 2 + PAD * 2;

interface Reel {
  strip: SymbolId[];
  pos: number;
  from: number;
  to: number;
  t0: number;
  dur: number;
  animating: boolean;
  lastTick: number;
}

function easeOutBack(t: number) {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function buildStrip(colGrid: SymbolId[], hidden: SymbolId, mods: ReturnType<typeof reelMods>, len: number): SymbolId[] {
  const w = symbolWeights(mods);
  const strip: SymbolId[] = [];
  for (let i = 0; i < len - 3; i++) strip.push(pickSymbol(w));
  // visible: row r = strip[pos + 2 - r] with pos = len-3  →  strip[len-3]=row2, strip[len-2]=row1, strip[len-1]=row0, strip[len]=hidden
  strip.push(colGrid[2], colGrid[1], colGrid[0], hidden);
  return strip;
}

export function SlotMachine({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reelsRef = useRef<Reel[]>([]);
  const stateRef = useRef(s);
  stateRef.current = s;
  const [leverPulled, setLeverPulled] = useState(false);
  const armedRef = useRef(false);

  const syncReels = useCallback((grid: SymbolId[][], hidden: SymbolId[]) => {
    const mods = reelMods(stateRef.current);
    reelsRef.current = [0, 1, 2].map((c) => {
      const len = 20;
      const strip = buildStrip([grid[0][c], grid[1][c], grid[2][c]], hidden[c], mods, len);
      return { strip, pos: len - 3, from: len - 3, to: len - 3, t0: 0, dur: 0, animating: false, lastTick: 0 };
    });
  }, []);

  // Sync when idle grid changes
  useEffect(() => {
    if (s.pendingRoll) return;
    if (reelsRef.current.some((r) => r.animating)) return;
    syncReels(s.grid, s.hidden);
  }, [s.grid, s.hidden, s.pendingRoll, syncReels]);

  // Start animations on pendingRoll
  useEffect(() => {
    const roll = s.pendingRoll;
    if (!roll) {
      armedRef.current = false;
      return;
    }
    const now = performance.now();
    const mods = reelMods(stateRef.current);
    if (roll.kind === "spin") {
      sfx.spin();
      setLeverPulled(true);
      setTimeout(() => setLeverPulled(false), 450);
      const prev = stateRef.current.grid;
      reelsRef.current = [0, 1, 2].map((c) => {
        const len = 26 + c * 8;
        const strip = buildStrip([roll.grid[0][c], roll.grid[1][c], roll.grid[2][c]], roll.hidden[c], mods, len);
        // start seamlessly from the symbols currently showing
        strip[2] = prev[0][c];
        strip[1] = prev[1][c];
        strip[0] = prev[2][c];
        return { strip, pos: 0, from: 0, to: len - 3, t0: now + c * 120, dur: 1100 + c * 380, animating: true, lastTick: 0 };
      });
    } else {
      sfx.nudge();
      const c = roll.col!;
      const r = reelsRef.current[c];
      if (!r) return;
      // make sure the incoming symbol equals the roll's new top
      r.strip[r.strip.length - 1] = roll.grid[0][c];
      r.from = r.pos;
      r.to = r.pos + 1;
      r.t0 = now;
      r.dur = 320;
      r.animating = true;
    }
    armedRef.current = true;
  }, [s.pendingRoll]);

  // Render loop
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const cv = canvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext("2d")!;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== WIN_W * dpr) {
        cv.width = WIN_W * dpr;
        cv.height = WIN_H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const now = performance.now();
      const st = stateRef.current;
      const reels = reelsRef.current;
      let anyAnim = false;
      // advance animations
      reels.forEach((r, c) => {
        if (!r.animating) return;
        const t = Math.min(1, Math.max(0, (now - r.t0) / r.dur));
        const e = st.pendingRoll?.kind === "nudge" ? easeOutBack(t) : t < 1 ? 1 - Math.pow(1 - t, 3) : 1;
        r.pos = r.from + (r.to - r.from) * e;
        if (Math.floor(r.pos) !== r.lastTick && t < 0.85) {
          r.lastTick = Math.floor(r.pos);
          if (c === 0 || st.pendingRoll?.kind === "nudge") sfx.tick();
        }
        if (t >= 1) {
          r.animating = false;
          r.pos = r.to;
          sfx.stop();
        } else anyAnim = true;
      });
      if (!anyAnim && armedRef.current && st.pendingRoll) {
        armedRef.current = false;
        setTimeout(() => dispatch({ type: "ROLL_DONE" }), 120);
      }

      // --- draw window ---
      ctx.clearRect(0, 0, WIN_W, WIN_H);
      const over = overCapacity(st);
      ctx.fillStyle = over ? "#3a0f16" : "#120c14";
      ctx.fillRect(0, 0, WIN_W, WIN_H);
      for (let c = 0; c < 3; c++) {
        const x = PAD + c * (CELL + GAP);
        const y = PAD;
        const h = CELL * 3 + GAP * 2;
        // column face
        const g = ctx.createLinearGradient(x, y, x + CELL, y);
        g.addColorStop(0, over ? "#e9c9c9" : "#e9e2cf");
        g.addColorStop(0.5, over ? "#fff0f0" : "#fbf7ea");
        g.addColorStop(1, over ? "#dcb9b9" : "#d9d1bc");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, CELL, h);
        // row separators
        ctx.fillStyle = "rgba(60,40,30,0.18)";
        ctx.fillRect(x, y + CELL + GAP / 2 - 1, CELL, 2);
        ctx.fillRect(x, y + CELL * 2 + GAP + GAP / 2 - 1, CELL, 2);
        // symbols (clip)
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, CELL, h);
        ctx.clip();
        const r = reels[c];
        if (r) {
          const base = Math.floor(r.pos);
          const frac = r.pos - base;
          const speed = r.animating ? Math.abs(r.to - r.from) / Math.max(1, r.dur) : 0;
          for (let row = -1; row <= 3; row++) {
            const idx = base + 2 - row;
            const sym = r.strip[idx];
            if (!sym) continue;
            const cy = y + row * (CELL + GAP) + frac * (CELL + GAP);
            const key = SYMBOL_SPRITE[sym];
            const sz = spriteSize(key);
            const scale = 4;
            const by = cy + CELL / 2 + (sz.h * scale) / 2;
            if (speed > 0.01) {
              ctx.globalAlpha = 0.35;
              drawSprite(ctx, key, x + CELL / 2, by - 10, scale);
              drawSprite(ctx, key, x + CELL / 2, by + 10, scale);
              ctx.globalAlpha = 0.8;
            }
            drawSprite(ctx, key, x + CELL / 2, by, scale);
            ctx.globalAlpha = 1;
          }
        }
        // glass shading
        const gl = ctx.createLinearGradient(0, y, 0, y + h);
        gl.addColorStop(0, "rgba(0,0,0,0.35)");
        gl.addColorStop(0.12, "rgba(0,0,0,0)");
        gl.addColorStop(0.88, "rgba(0,0,0,0)");
        gl.addColorStop(1, "rgba(0,0,0,0.35)");
        ctx.fillStyle = gl;
        ctx.fillRect(x, y, CELL, h);
        ctx.restore();
      }
      // middle row payline marker
      ctx.fillStyle = "rgba(243,207,90,0.9)";
      ctx.fillRect(0, PAD + CELL + GAP + CELL / 2 - 1, PAD - 2, 2);
      ctx.fillRect(WIN_W - PAD + 2, PAD + CELL + GAP + CELL / 2 - 1, PAD - 2, 2);

      // win lines
      const age = (Date.now() - st.hitStamp) / 1000;
      if (st.hitLines.length && age < 1.8 && !st.pendingRoll) {
        const a = Math.min(1, (1.8 - age) * 1.5) * (0.65 + 0.35 * Math.sin(now / 80));
        for (const hl of st.hitLines) {
          const line = LINES[hl.index];
          const pts = line.cells.map(([r, c]) => [PAD + c * (CELL + GAP) + CELL / 2, PAD + r * (CELL + GAP) + CELL / 2]);
          const col = SYMBOL_COLORS[hl.symbol];
          ctx.save();
          ctx.globalAlpha = a;
          for (const [px, py] of pts) {
            ctx.fillStyle = col;
            ctx.globalAlpha = a * 0.25;
            ctx.fillRect(px - CELL / 2, py - CELL / 2, CELL, CELL);
          }
          ctx.globalAlpha = a;
          ctx.strokeStyle = "#0b0810";
          ctx.lineWidth = 10;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(pts[2][0], pts[2][1]);
          ctx.stroke();
          ctx.strokeStyle = col;
          ctx.lineWidth = 6;
          ctx.shadowColor = col;
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.restore();
        }
      }
      // jackpot flash
      const jAge = (Date.now() - st.jackpotFlash) / 1000;
      if (st.jackpotFlash && jAge < 2.5) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now / 60);
        ctx.fillStyle = `hsl(${(now / 4) % 360} 100% 60%)`;
        ctx.fillRect(0, 0, WIN_W, PAD);
        ctx.fillRect(0, WIN_H - PAD, WIN_W, PAD);
        ctx.fillRect(0, 0, PAD, WIN_H);
        ctx.fillRect(WIN_W - PAD, 0, PAD, WIN_H);
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [dispatch]);

  // line hit sounds
  useEffect(() => {
    if (!s.hitStamp) return;
    if (s.jackpotFlash && Date.now() - s.jackpotFlash < 500) sfx.jackpot();
    else if (s.hitLines.length) {
      sfx.line();
      setTimeout(() => sfx.summon(), 250);
    }
  }, [s.hitStamp, s.hitLines.length, s.jackpotFlash]);

  const cost = spinCost(s);
  const spinOk = canSpin(s);
  const nudgeOk = canNudge(s);
  const over = overCapacity(s);
  const spinsLeft = s.spinsPerWave - s.spinsUsed;
  const toCore = s.coreEvery - (s.totalSpins % s.coreEvery);
  const odds = {
    advanced: s.odds.advanced + (s.cores.includes("clover") ? 0.1 : 0),
    rare: s.odds.rare + (s.cores.includes("prismshard") ? 0.04 : 0),
    prism: s.odds.prism + (s.cores.includes("prismshard") ? 0.015 : 0),
  };
  const normal = Math.max(0, 1 - odds.advanced - odds.rare - odds.prism);
  const busy = !!s.pendingRoll;
  const bulbs = 22;

  let spinHint = "";
  if (s.phase !== "prep") spinHint = "BATTLE IN PROGRESS";
  else if (over) spinHint = "OVER CAPACITY — ABSORB UNITS";
  else if (isEmergencySpin(s)) spinHint = "";
  else if (spinsLeft <= 0) spinHint = "NO SPINS LEFT THIS WAVE";
  else if (s.gold < cost) spinHint = "NOT ENOUGH GOLD";

  return (
    <div className="panel-wood relative flex h-full w-[392px] flex-col overflow-hidden p-3 select-none">
      {/* marquee title */}
      <div className="panel-gold relative mb-2 flex items-center justify-center py-2">
        <div className={cn("font-pixel text-[12px] tracking-wider", s.jackpotFlash && Date.now() - s.jackpotFlash < 3000 ? "jackpot text-[#fff]" : "shimmer")}>SUMMONING REELS</div>
        <div className="absolute -bottom-1 left-2 right-2 flex justify-between">
          {Array.from({ length: bulbs }).map((_, i) => (
            <span key={i} className={cn("bulb", (busy ? Math.floor(Date.now() / 120) + i : i) % 2 === 0 || busy ? "on" : "")} style={busy ? { animation: `blink 0.3s steps(2,start) infinite`, animationDelay: `${(i % 3) * 0.1}s` } : {}} />
          ))}
        </div>
      </div>

      {/* core progress */}
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <PixelIcon icon="gem" size={16} />
          <span className="font-pixel text-[8px] text-[#e9d5ff]">CORE IN {toCore} SPIN{toCore === 1 ? "" : "S"}</span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: s.coreEvery }).map((_, i) => (
            <span key={i} className="h-2.5 w-4" style={{ background: i < s.totalSpins % s.coreEvery ? "#c084fc" : "#2a1a2a", boxShadow: "0 0 0 1px #0b0810" }} />
          ))}
        </div>
      </div>

      {/* reel window + lever */}
      <div className="relative flex items-start justify-center">
        <div className={cn("relative", over && "pulse-red")} style={{ boxShadow: "0 0 0 2px #0b0810, 0 0 0 6px #b8862b, 0 0 0 8px #0b0810, inset 0 0 0 2px #0b0810", background: "#120c14" }}>
          <canvas ref={canvasRef} style={{ width: WIN_W, height: WIN_H, display: "block" }} />
          <div className="reel-glass absolute inset-0" />
          {over && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-[#3a0f16]/85 py-2 text-center">
              <div className="font-pixel text-[9px] text-[#ff8a8a]">OVER CAPACITY</div>
              <div className="font-body text-[13px] text-[#ffd1d4]">Absorb units to keep spinning</div>
            </div>
          )}
        </div>
        {/* lever */}
        <div className="absolute -right-1 top-6 h-[120px] w-6">
          <div className="absolute left-2 top-[86px] h-7 w-3 bg-[#2a1a12]" style={{ boxShadow: "0 0 0 2px #0b0810" }} />
          <div className="absolute left-[11px] origin-bottom transition-transform duration-200" style={{ top: 10, height: 84, width: 4, background: "linear-gradient(90deg,#fff,#9aa,#556)", boxShadow: "0 0 0 1px #0b0810", transform: leverPulled ? "rotate(-150deg)" : "rotate(0deg)", transformOrigin: "50% 100%" }}>
            <div className="absolute -left-[6px] -top-[14px] h-4 w-4 rounded-full" style={{ background: "radial-gradient(circle at 35% 35%, #ff9a9a, #d81e1e 60%, #7a0d0d)", boxShadow: "0 0 0 2px #0b0810" }} />
          </div>
        </div>
      </div>

      {/* nudges */}
      <div className="mt-3 flex items-center justify-center gap-[6px] pl-2">
        {[0, 1, 2].map((c) => (
          <button
            key={c}
            disabled={!nudgeOk}
            onClick={() => {
              sfx.click();
              dispatch({ type: "NUDGE", col: c });
            }}
            className={cn("btn btn-dark h-8 text-[8px]", nudgeOk && "btn-purple")}
            style={{ width: CELL }}
            title="Nudge: reel drops one step (key 1/2/3)"
          >
            ▼ NUDGE
          </button>
        ))}
      </div>
      <div className="mt-1 text-center font-pixel text-[7px] text-[#cbbfae]">
        NUDGES LEFT: <span className={s.nudgesPerWave - s.nudgesUsed > 0 ? "text-[#e9d5ff]" : "text-[#ff8a8a]"}>{s.nudgesPerWave - s.nudgesUsed}/{s.nudgesPerWave}</span>
        {s.banned.length > 0 && <span className="ml-3 text-[#ff8a8a]">BANNED: {s.banned.map((b) => SYMBOL_NAMES[b]).join(", ")}</span>}
      </div>

      {/* spin */}
      <div className="mt-2 flex items-stretch gap-2">
        <button
          disabled={!spinOk}
          onClick={() => {
            if (!spinOk) {
              sfx.error();
              return;
            }
            dispatch({ type: "SPIN" });
          }}
          className={cn("btn btn-gold h-14 flex-1 flex-col gap-1 text-[14px]", spinOk && !busy && "animate-none")}
        >
          <span>{busy ? "SPINNING…" : isEmergencySpin(s) ? "FREE PULL" : "SPIN"}</span>
          <span className="flex items-center gap-1 text-[9px] opacity-90">
            <PixelIcon icon="coin" size={12} /> {isEmergencySpin(s) ? "MERCY PULL — ON THE HOUSE" : `${cost} GOLD`}
          </span>
        </button>
        <div className="inset flex w-[92px] flex-col items-center justify-center">
          <div className="font-pixel text-[7px] text-[#9a8a7a]">SPINS</div>
          <div className={cn("font-pixel text-[16px]", spinsLeft > 0 ? "text-[#fff3d6]" : "text-[#ff8a8a]")}>
            {spinsLeft}
            <span className="text-[9px] text-[#9a8a7a]">/{s.spinsPerWave}</span>
          </div>
        </div>
      </div>
      {spinHint && <div className="mt-1 text-center font-pixel text-[7px] text-[#ff8a8a]">{spinHint}</div>}

      {/* rarity + legend */}
      <div className="mt-auto grid grid-cols-2 gap-2">
        <div className="inset p-2">
          <div className="mb-1 font-pixel text-[7px] text-[#f3cf5a]">RARITY ODDS</div>
          {(
            [
              ["normal", normal],
              ["advanced", odds.advanced],
              ["rare", odds.rare],
              ["prism", odds.prism],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between leading-none" style={{ height: 15 }}>
              <span className="font-pixel text-[7px]" style={{ color: RARITY_COLORS[k] }}>
                {k.toUpperCase()}
              </span>
              <span className="font-body text-[12px] text-[#fff3d6]">{(v * 100).toFixed(v > 0 && v < 0.01 ? 1 : 0)}%</span>
            </div>
          ))}
          <div className="mt-1 font-body text-[11px] leading-tight text-[#9a8a7a]">Jackpot (9 of a kind) always summons a Prism unit.</div>
        </div>
        <div className="inset p-2">
          <div className="mb-1 font-pixel text-[7px] text-[#f3cf5a]">PAYTABLE</div>
          {SYMBOLS.map((sym) => {
            const banned = s.banned.includes(sym);
            return (
              <div key={sym} className={cn("flex items-center gap-1.5 leading-none", banned && "opacity-40 line-through")} style={{ height: 15 }}>
                <PixelIcon icon={SYMBOL_SPRITE[sym]} size={13} />
                <span className="font-body text-[11px] text-[#cbbfae]">x3</span>
                <span className="font-body text-[11px] font-bold" style={{ color: SYMBOL_COLORS[sym] }}>
                  {CLASSES[SYMBOL_TO_CLASS[sym]].name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
