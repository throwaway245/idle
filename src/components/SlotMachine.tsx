import { useEffect, useMemo, useRef, useState } from "react";
import { CLASSES, oddsLabel, PAYLINES, type ClassId } from "../game/data";
import type { Actions, GameState } from "../game/engine";
import { PixelSprite } from "./PixelArt";

const POOL: ClassId[] = [
  "warrior",
  "archer",
  "spearman",
  "mage",
  "cavalry",
  "duelist",
  "warrior",
  "archer",
  "spearman",
  "mage",
];

function symOf(cls: ClassId) {
  return CLASSES[cls].symbol;
}

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}

function Reel({
  col,
  final,
  spinning,
  spinStart,
  rolling,
}: {
  col: number;
  final: ClassId[];
  spinning: boolean;
  spinStart: number;
  rolling: ClassId[];
}) {
  const [t, setT] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (!spinning) {
      setT(0);
      return;
    }
    const loop = () => {
      setT(performance.now() - spinStart);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [spinning, spinStart]);

  const delay = col * 130;
  const dur = 540;
  const raw = Math.max(0, Math.min(1, (t - delay) / dur));
  const p = easeOutCubic(raw);
  const landed = spinning && raw >= 1;
  const overshoot = raw > 0.82 ? Math.sin((raw - 0.82) * 22) * (1 - raw) * 6 : 0;

  const strip = [...rolling, ...final];

  if (!spinning) {
    return (
      <div className="flex h-full flex-col">
        {final.map((cls, i) => (
          <div key={i} className="flex flex-1 items-center justify-center">
            <PixelSprite name={symOf(cls)} scale={3} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden" style={{ height: "100%" }}>
      <div
        className="absolute inset-x-0 top-0 flex flex-col"
        style={{
          height: "200%",
          transform: `translateY(${-(p * 50) + overshoot * 0.6}%)`,
          filter: spinning && raw < 1 ? "blur(0.4px)" : "none",
        }}
      >
        {strip.map((cls, i) => (
          <div
            key={i}
            className="flex items-center justify-center"
            style={{ height: "16.6667%" }}
          >
            <PixelSprite
              name={symOf(cls)}
              scale={3}
              style={{
                opacity: i < 3 ? 0.55 : 1,
                transform: landed ? "scale(1.06)" : "scale(1)",
                transition: "transform 120ms steps(2)",
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SlotMachine({ g, actions }: { g: GameState; actions: Actions }) {
  const spinStartRef = useRef(0);
  const [spinCount, setSpinCount] = useState(0);
  const [rolling, setRolling] = useState<ClassId[][]>([]);
  const [showOdds, setShowOdds] = useState(false);

  const startSpin = g.spinning;
  const prevSpin = useRef(false);
  useEffect(() => {
    if (startSpin && !prevSpin.current) {
      spinStartRef.current = performance.now();
      setSpinCount((c) => c + 1);
      void spinCount;
      setRolling(
        [0, 1, 2].map(() => Array.from({ length: 3 }, () => POOL[Math.floor(Math.random() * POOL.length)])),
      );
    }
    prevSpin.current = startSpin;
  }, [startSpin]);

  const lineCells = useMemo(() => {
    const set = new Set<number>();
    g.lastLines.forEach((li) => PAYLINES[li]?.forEach((c) => set.add(c)));
    return set;
  }, [g.lastLines]);

  const odds = useMemo(() => oddsLabel(g.odds), [g.odds]);

  return (
    <div className="flex h-full flex-col gap-2">
      {/* ---- cabinet header ---- */}
      <div className="plate flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <PixelSprite name="icon_scroll" scale={2} />
          <div className="leading-tight">
            <div className="label text-[8px] text-sand">CORE IN</div>
            <div className="font-pixel text-[11px] text-gold t-shadow">
              {Math.max(0, g.coreCountdown - g.totalSpins)} SPINS
            </div>
          </div>
        </div>
        <button
          className="btn px-2 py-1 font-pixel text-[8px]"
          onClick={() => setShowOdds((v) => !v)}
          onMouseEnter={() => setShowOdds(true)}
          onMouseLeave={() => setShowOdds(false)}
        >
          ODDS
        </button>
      </div>

      {/* ---- odds readout ---- */}
      <div
        className="plate-in px-3 py-2 transition-opacity"
        style={{ opacity: showOdds ? 1 : 0.42 }}
      >
        {odds.map((line, i) => (
          <div
            key={line}
            className="label flex justify-between text-[8px]"
            style={{ color: ["#C9B08A", "#4E9E6A", "#6FC7D8", "#F2B33D", "#F2E4C9"][i] }}
          >
            <span>{line.split(" ")[0]}</span>
            <span>{line.split(" ").slice(1).join(" ")}</span>
          </div>
        ))}
      </div>

      {/* ---- reel window ---- */}
      <div
        key={`reel-${g.totalSpins}-${g.lastLines.length}`}
        className={`relative ${g.lastLines.length > 0 && !g.spinning ? "shake" : ""}`}
      >
        <div
          className="plate-in relative grid grid-cols-3 gap-[3px] p-[6px]"
          style={{ boxShadow: "inset 3px 3px 0 0 rgba(0,0,0,0.7), inset -3px -3px 0 0 rgba(242,228,201,0.08)" }}
        >
          {[0, 1, 2].map((col) => (
            <div
              key={col}
              className="relative bg-ink"
              style={{
                aspectRatio: "1 / 3.05",
                border: "2px solid #14100E",
                background:
                  "linear-gradient(180deg,#221b17 0%,#2e2521 22%,#3a2f2a 50%,#2e2521 78%,#221b17 100%)",
              }}
            >
              <Reel
                col={col}
                final={[g.grid[col], g.grid[col + 3], g.grid[col + 6]]}
                spinning={g.spinning}
                spinStart={spinStartRef.current}
                rolling={rolling[col] ?? ["warrior", "archer", "mage"]}
              />
            </div>
          ))}

          {/* winning cell glow */}
          {[...lineCells].map((c) => (
            <div
              key={`glow-${c}-${spinCount}`}
              className="pointer-events-none absolute"
              style={{
                left: `calc(${(c % 3) * 33.333}% + 6px)`,
                top: `calc(${Math.floor(c / 3) * 33.333}% + 6px)`,
                width: "calc(33.333% - 10px)",
                height: "calc(33.333% - 10px)",
                boxShadow: "inset 0 0 0 3px #F2B33D, inset 0 0 14px rgba(242,179,61,0.55)",
              }}
            />
          ))}

          {/* payline overlay */}
          <svg
            key={`lines-${spinCount}`}
            viewBox="0 0 300 300"
            className="pointer-events-none absolute inset-[6px]"
            preserveAspectRatio="none"
          >
            {g.lastLines.map((li) => {
              const line = PAYLINES[li];
              if (!line) return null;
              const pts = line
                .map((c) => {
                  const col = c % 3;
                  const row = Math.floor(c / 3);
                  return `${50 + col * 100},${50 + row * 100}`;
                })
                .join(" ");
              return (
                <g key={li}>
                  <polyline points={pts} fill="none" stroke="#14100E" strokeWidth={11} strokeLinecap="square" />
                  <polyline
                    points={pts}
                    fill="none"
                    stroke="#F2B33D"
                    strokeWidth={5}
                    strokeLinecap="square"
                    className="blink"
                  />
                </g>
              );
            })}
            {/* payline gutters */}
            <rect x="0" y="0" width="300" height="300" fill="url(#glass)" opacity="0.12" />
            <defs>
              <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F2E4C9" />
                <stop offset="45%" stopColor="#000000" />
                <stop offset="100%" stopColor="#F2E4C9" />
              </linearGradient>
            </defs>
          </svg>

          {/* the gold flash when a line lands */}
          {g.lastLines.length > 0 && (
            <div
              className="flash-gold pointer-events-none absolute inset-[6px]"
              style={{
                background:
                  g.jackpotTimer > 0
                    ? "#F2E4C9"
                    : "linear-gradient(180deg,#F2B33D 0%,#F2E4C9 50%,#F2B33D 100%)",
              }}
            />
          )}
        </div>

        {/* nudge row */}
        <div className="mt-2 grid grid-cols-3 gap-[3px]">
          {[0, 1, 2].map((col) => (
            <button
              key={col}
              className="btn py-2 font-pixel text-[9px]"
              onClick={() => actions.nudge(col)}
              disabled={g.spinning || g.nudgesLeft <= 0}
              title={`Nudge reel ${col + 1}`}
            >
              ▼ {col + 1}
            </button>
          ))}
        </div>
      </div>

      {/* ---- controls ---- */}
      <div className="mt-auto flex flex-col gap-2">
        <button
          className="btn btn-gold flex items-center justify-between px-4 py-3"
          onClick={() => actions.spin()}
          disabled={g.spinning || g.spinsLeft <= 0 || (g.gold < g.spinCost && !g.freeSpin)}
        >
          <span className="font-pixel text-[13px]">SPIN</span>
          <span className="font-pixel text-[10px]">
            {g.freeSpin ? "FREE" : `${g.spinCost} G`}
          </span>
        </button>

        <div className="flex gap-2">
          <div className="plate-in flex-1 px-2 py-1">
            <div className="label text-[7px] text-sand">SPINS</div>
            <div className="font-pixel text-[11px] text-parch">
              {g.spinsLeft}
              <span className="text-sand">/6</span>
            </div>
          </div>
          <div className="plate-in flex-1 px-2 py-1">
            <div className="label text-[7px] text-sand">NEXT</div>
            <div className="font-pixel text-[11px] text-parch">{g.freeSpin ? "FREE" : g.spinCost}</div>
          </div>
          <button
            className={`btn px-3 py-1 font-pixel text-[8px] ${g.blastArmed ? "btn-red" : ""}`}
            onClick={() => actions.armBlast()}
            disabled={g.spinning}
          >
            BLAST
          </button>
        </div>

        <button
          className="btn btn-red flex items-center justify-center gap-3 px-4 py-3"
          onClick={() => actions.startWave()}
          disabled={g.phase !== "prepare"}
        >
          <span className="font-pixel text-[12px]">
            {g.wave % 10 === 0 ? "FACE THE BOSS" : g.wave % 5 === 0 ? "FACE JUDGEMENT" : "START WAVE"}
          </span>
        </button>
      </div>
    </div>
  );
}
