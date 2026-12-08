import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BattleSim, FIELD_H, FIELD_W, HOLE, ZONE, buildWave, entityBounds, render, type Entity } from "@/game/battle";
import { CLASSES, DIFFICULTIES, RARITY_COLORS } from "@/game/data";
import type { Action, RunState } from "@/game/run";
import { stageDef, waveKind } from "@/game/run";
import { sfx } from "@/game/sfx";
import { absorbPreview } from "@/game/units";
import { cn } from "@/utils/cn";
import { PixelIcon } from "./ui";
import bgForest from "@/assets/bg_forest.jpg";
import bgCave from "@/assets/bg_cave.jpg";
import bgHell from "@/assets/bg_hell.jpg";

const BG: Record<string, string> = { forest: bgForest, cave: bgCave, hell: bgHell };

interface Drag {
  uid: number;
  x: number;
  y: number;
  ox: number;
  oy: number;
  moved: boolean;
  startX: number;
  startY: number;
}

export function Battlefield({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<BattleSim>(new BattleSim());
  const stateRef = useRef(s);
  stateRef.current = s;
  const [hover, setHover] = useState<{ e: Entity; x: number; y: number } | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const [overHole, setOverHole] = useState(false);
  const startedWave = useRef(0);
  const seenFx = useRef(new Set<string>());
  const [banner, setBanner] = useState<{ text: string; sub: string; color: string; stamp: number } | null>(null);
  const stage = stageDef(s.stageId);
  const bgImg = useMemo(() => {
    const img = new Image();
    img.src = BG[stage.bg];
    return img;
  }, [stage.bg]);

  const ctxFor = useCallback((st: RunState) => ({ items: st.items, cores: st.cores, units: st.units }), []);

  // Prep sync
  useEffect(() => {
    if (s.phase === "battle") return;
    simRef.current.syncPrep(s.units, ctxFor(s));
  }, [s.units, s.items, s.cores, s.phase, ctxFor]);

  // Summon FX
  useEffect(() => {
    for (const fx of s.summonFx) {
      const key = `${fx.uid}:${fx.stamp}`;
      if (seenFx.current.has(key)) continue;
      seenFx.current.add(key);
      const u = s.units.find((x) => x.uid === fx.uid);
      if (u) simRef.current.spawnEffect(u.x, u.y, RARITY_COLORS[u.rarity]);
    }
  }, [s.summonFx, s.units]);

  // Battle start
  useEffect(() => {
    if (s.phase !== "battle" || startedWave.current === s.wave) return;
    startedWave.current = s.wave;
    const sim = simRef.current;
    const spawns = buildWave(stage, s.wave, s.difficulty, s.totalWaves);
    sim.onGold = (n) => dispatch({ type: "ADD_GOLD", amount: n });
    sim.onEnd = (r) => {
      if (r.won) sfx.win();
      else sfx.lose();
      dispatch({ type: "BATTLE_END", result: r });
    };
    sim.start(s.units, ctxFor(s), spawns, { cores: s.cores, items: s.items });
    sfx.battle();
    const kind = waveKind(s.wave, s.totalWaves);
    setBanner({
      text: kind === "boss" ? "BOSS WAVE" : kind === "judgment" ? "JUDGMENT WAVE" : `WAVE ${s.wave}`,
      sub: kind === "boss" ? "Defeat the boss or the run ends!" : kind === "judgment" ? "No lives are spent here — lose and the run ends." : `${spawns.length} enemies approach`,
      color: kind === "boss" ? "#ff5a5a" : kind === "judgment" ? "#c084fc" : "#f3cf5a",
      stamp: Date.now(),
    });
    setHover(null);
  }, [s.phase, s.wave, s.units, s.difficulty, s.totalWaves, s.cores, s.items, stage, dispatch, ctxFor]);

  useEffect(() => {
    if (s.phase !== "battle") startedWave.current = 0;
  }, [s.phase]);

  // Render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let time = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      const st = stateRef.current;
      const sim = simRef.current;
      if (!st.paused) {
        if (sim.mode === "battle") {
          let remaining = dt * st.speed;
          while (remaining > 0) {
            const step = Math.min(1 / 60, remaining);
            sim.step(step);
            remaining -= step;
          }
        } else sim.step(dt);
      }
      const cv = canvasRef.current;
      if (!cv) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== FIELD_W * dpr) {
        cv.width = FIELD_W * dpr;
        cv.height = FIELD_H * dpr;
      }
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const d = dragRef.current;
      render(ctx, sim, {
        bg: bgImg,
        mode: st.phase === "battle" ? "battle" : "prep",
        selectedUid: st.selectedUid,
        hoverUid: hoverRef.current,
        drag: d && d.moved ? { uid: d.uid, x: d.x, y: d.y } : null,
        dropTarget: dropRef.current,
        overHole: holeRef.current,
        time,
        tint: stage.tint,
      });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [bgImg, stage.tint]);

  const hoverRef = useRef<number | null>(null);
  const dropRef = useRef<number | null>(null);
  const holeRef = useRef(false);

  const toField = (ev: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * FIELD_W, y: ((ev.clientY - r.top) / r.height) * FIELD_H };
  };

  const hitTest = (x: number, y: number, excludeUid?: number): Entity | null => {
    const ents = simRef.current.entities.filter((e) => !e.dead && e.uid !== excludeUid);
    let best: Entity | null = null;
    for (const e of ents) {
      const b = entityBounds(e);
      if (x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 10 && y <= e.y + 10) {
        if (!best || e.y > best.y) best = e;
      }
    }
    return best;
  };

  const onDown = (ev: React.PointerEvent) => {
    const { x, y } = toField(ev);
    const e = hitTest(x, y);
    if (s.phase !== "prep") return;
    if (e && e.uid !== undefined) {
      dispatch({ type: "SELECT", uid: e.uid });
      sfx.click();
      const d: Drag = { uid: e.uid, x, y, ox: x - e.x, oy: y - e.y, moved: false, startX: x, startY: y };
      dragRef.current = d;
      setDrag(d);
      (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
    } else {
      dispatch({ type: "SELECT", uid: null });
    }
  };

  const onMove = (ev: React.PointerEvent) => {
    const { x, y } = toField(ev);
    const d = dragRef.current;
    if (d) {
      if (!d.moved && Math.hypot(x - d.startX, y - d.startY) > 4) d.moved = true;
      d.x = x - d.ox;
      d.y = y - d.oy;
      setDrag({ ...d });
      if (d.moved) {
        const t = hitTest(x, y, d.uid);
        const tu = t && t.uid !== undefined ? t.uid : null;
        dropRef.current = tu;
        setDropTarget(tu);
        const oh = Math.hypot(x - HOLE.x, y - HOLE.y) < HOLE.r + 14;
        holeRef.current = oh;
        setOverHole(oh);
      }
      return;
    }
    const e = hitTest(x, y);
    hoverRef.current = e?.uid ?? null;
    setHover(e ? { e, x, y } : null);
  };

  const endDrag = () => {
    const d = dragRef.current;
    if (!d) return;
    const sim = simRef.current;
    if (d.moved) {
      const target = dropRef.current;
      if (target !== null) {
        const src = s.units.find((u) => u.uid === d.uid);
        const tgt = s.units.find((u) => u.uid === target);
        if (src && tgt) {
          sim.absorbEffect(d.x, d.y, tgt.x, tgt.y, RARITY_COLORS[src.rarity]);
          sfx.absorb();
          dispatch({ type: "ABSORB", target, source: d.uid });
        }
      } else if (holeRef.current) {
        sfx.coin();
        dispatch({ type: "DISMISS", uid: d.uid });
      } else {
        const nx = Math.max(ZONE.x1 + 16, Math.min(ZONE.x2 - 16, d.x));
        const ny = Math.max(ZONE.y1 + 8, Math.min(ZONE.y2 - 4, d.y));
        dispatch({ type: "MOVE_UNIT", uid: d.uid, x: nx, y: ny });
      }
    }
    dragRef.current = null;
    dropRef.current = null;
    holeRef.current = false;
    setDrag(null);
    setDropTarget(null);
    setOverHole(false);
  };

  const kind = waveKind(s.wave, s.totalWaves);
  const canStart = s.phase === "prep" && s.units.length > 0 && !s.pendingRoll && !s.coreOffer && !s.promotionQueue.length && !s.pendingBan;
  const over = s.units.length > s.capacity;
  const dragSrc = drag && drag.moved ? s.units.find((u) => u.uid === drag.uid) : undefined;
  const dropUnit = dropTarget !== null ? s.units.find((u) => u.uid === dropTarget) : undefined;
  const preview = dragSrc && dropUnit ? absorbPreview(dropUnit, dragSrc, s.cores.includes("spareparts") ? 1 : 0) : null;

  return (
    <div className="relative select-none" style={{ width: FIELD_W, height: FIELD_H }}>
      <canvas
        ref={canvasRef}
        style={{ width: FIELD_W, height: FIELD_H, display: "block", cursor: drag?.moved ? "grabbing" : hover?.e.uid !== undefined && s.phase === "prep" ? "grab" : "default", boxShadow: "0 0 0 2px #0b0810, inset 0 0 0 2px #5a4a3a" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={() => {
          if (!dragRef.current) {
            setHover(null);
            hoverRef.current = null;
          }
        }}
      />

      {/* top-right: capacity */}
      <div className={cn("panel absolute right-3 top-3 flex items-center gap-2 px-3 py-1.5", over && "pulse-red")}>
        <PixelIcon icon="flag" size={14} />
        <span className="font-pixel text-[9px]" style={{ color: over ? "#ff8a8a" : "#fff3d6" }}>
          UNITS {s.units.length}/{s.capacity}
        </span>
      </div>

      {/* stage label */}
      <div className="absolute left-1/2 top-3 -translate-x-1/2 text-center">
        <div className="font-pixel text-outline text-[10px]" style={{ color: stage.tint }}>
          {stage.name.toUpperCase()}
        </div>
        <div className="font-pixel text-outline mt-1 text-[8px] text-[#fff3d6]">
          WAVE {s.wave}/{s.totalWaves} · {DIFFICULTIES[s.difficulty].name.toUpperCase()}
        </div>
      </div>

      {/* wave banner */}
      {banner && Date.now() - banner.stamp < 2600 && (
        <div key={banner.stamp} className="pointer-events-none absolute inset-x-0 top-[38%] flex flex-col items-center" style={{ animation: "popin 300ms ease-out both" }}>
          <div className="font-pixel text-outline text-[30px]" style={{ color: banner.color }}>
            {banner.text}
          </div>
          <div className="font-body text-outline mt-2 text-[16px] text-[#fff3d6]">{banner.sub}</div>
        </div>
      )}

      {/* absorb preview */}
      {preview && dropUnit && dragSrc && (
        <div className="panel pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 px-3 py-2 text-center">
          <div className="font-pixel text-[8px] text-[#4ec46a]">ABSORB {CLASSES[dragSrc.classId].name.toUpperCase()} → {CLASSES[dropUnit.classId].name.toUpperCase()}</div>
          <div className="font-body mt-1 text-[14px] text-[#fff3d6]">
            LV {dropUnit.level} → <span className="font-bold text-[#ffd166]">LV {dropUnit.level + preview.levels}</span>
            <span className="ml-3 text-[#c084fc]">+ Imprint: {preview.imprint.charAt(0).toUpperCase() + preview.imprint.slice(1)} {["I", "II", "III", "IV", "V"][preview.imprintLevel - 1]}</span>
          </div>
        </div>
      )}
      {overHole && dragSrc && (
        <div className="panel pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 px-3 py-2 text-center">
          <div className="font-pixel text-[8px] text-[#ff8a8a]">DISMISS {CLASSES[dragSrc.classId].name.toUpperCase()}</div>
          <div className="font-body mt-1 text-[14px] text-[#fff3d6]">Refund {20 * dragSrc.level} gold</div>
        </div>
      )}

      {/* hover tooltip */}
      {hover && !drag && (
        <div className="panel pointer-events-none absolute z-10 px-2 py-1" style={{ left: Math.min(FIELD_W - 170, hover.x + 14), top: Math.max(8, hover.y - 70) }}>
          <div className="font-pixel text-[8px]" style={{ color: hover.e.side === "ally" ? (hover.e.rarity ? RARITY_COLORS[hover.e.rarity] : "#fff") : "#ff8a8a" }}>
            {hover.e.name.toUpperCase()}
            {hover.e.level ? ` LV${hover.e.level}` : ""}
          </div>
          <div className="font-body text-[12px] text-[#e8dcc8]">
            HP {Math.max(0, Math.round(hover.e.hp))}/{hover.e.maxHp} · ATK {hover.e.st.atk} · DEF {hover.e.st.def}
          </div>
          {hover.e.side === "ally" && s.phase === "prep" && <div className="font-body text-[11px] text-[#9a8a7a]">Drag to move · drop on a unit to absorb</div>}
        </div>
      )}

      {/* bottom-right controls */}
      <div className="absolute bottom-3 right-3 flex items-end gap-2">
        {s.phase === "battle" ? (
          <div className="panel flex items-center gap-1 p-1.5">
            <span className="mr-1 font-pixel text-[7px] text-[#9a8a7a]">SPEED</span>
            {([1, 2, 3] as const).map((sp) => (
              <button key={sp} disabled={sp > s.maxSpeed} onClick={() => dispatch({ type: "SET_SPEED", speed: sp })} className={cn("btn h-7 w-9 text-[9px]", s.speed === sp ? "btn-gold" : "btn-dark")} title={sp > s.maxSpeed ? "Unlock x3 in Upgrades" : ""}>
                x{sp}
              </button>
            ))}
            <button onClick={() => dispatch({ type: "TOGGLE_PAUSE" })} className="btn btn-dark ml-1 h-7 w-9 text-[9px]">
              {s.paused ? "▶" : "II"}
            </button>
          </div>
        ) : (
          <button
            disabled={!canStart}
            onClick={() => {
              sfx.click();
              dispatch({ type: "START_BATTLE" });
            }}
            className={cn("btn h-14 gap-3 px-5 text-[12px]", kind === "boss" ? "btn-red" : kind === "judgment" ? "btn-purple" : "btn-green")}
            title="Start battle (Enter)"
          >
            <PixelIcon icon="skull" size={26} />
            <span className="flex flex-col items-start gap-1">
              <span>BATTLE</span>
              <span className="text-[7px] opacity-80">{kind === "boss" ? "BOSS WAVE" : kind === "judgment" ? "JUDGMENT" : `WAVE ${s.wave}`}</span>
            </span>
          </button>
        )}
      </div>
      {s.phase === "prep" && s.units.length === 0 && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 text-center">
          <div className="font-pixel text-outline blink text-[9px] text-[#ffd166]">◀ SPIN THE REELS TO SUMMON UNITS</div>
        </div>
      )}
      {s.paused && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="font-pixel text-outline text-[28px] text-[#fff3d6]">PAUSED</div>
        </div>
      )}
    </div>
  );
}
