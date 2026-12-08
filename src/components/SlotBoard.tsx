import { useEffect, useMemo, useState } from "react";
import { CLASS_ORDER, CLASSES, PAYLINES, type ClassId } from "../game/data";
import type { Actions, GameState } from "../game/engine";
import { PixelSprite } from "./PixelArt";

function Cell({ symbol, hit, onBlast }: { symbol: ClassId; hit: boolean; onBlast?: () => void }) {
  const def = CLASSES[symbol];
  const label = symbol === "jester" ? "Lucky Lotus" : def.name;
  const sprite = <PixelSprite name={def.symbol} />;
  if (onBlast) return <button className="reel-cell" onClick={onBlast} aria-label={`Reroll ${label}`}>{sprite}</button>;
  return <div className={`reel-cell${hit ? " cell-hit" : ""}`} role="img" aria-label={label}>{sprite}</div>;
}

/** The 3x3 slot board. It sits over the middle of the arena while preparing and drops away for the fight. */
export function SlotBoard({ g, actions, onOdds, away }: { g: GameState; actions: Actions; onOdds: () => void; away: boolean }) {
  const ready = g.phase === "prepare" && !g.paused && !g.spinning && !g.coreOffer && !g.promotion;
  const canSpin = ready && g.spinsLeft > 0 && (g.freeSpin || g.gold >= g.spinCost);
  const hit = new Set(g.spinning ? [] : g.lastLines.flatMap((i) => PAYLINES[i]));
  const reduced = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const [tick, setTick] = useState(0);

  // Frame-by-frame reel roll: symbols swap every 70ms and the columns stop left to right.
  useEffect(() => {
    if (!g.spinning || reduced) return;
    let n = 0;
    setTick(0);
    const id = window.setInterval(() => setTick(++n), 70);
    return () => window.clearInterval(id);
  }, [g.spinning, reduced]);

  const rolling = g.spinning && !reduced;
  const shown = g.grid.map((symbol, i) =>
    !rolling || tick * 70 > 280 + (i % 3) * 200 ? symbol : CLASS_ORDER[(tick * 5 + i * 3 + (i % 3)) % CLASS_ORDER.length]);
  const spinHint = g.spinning ? "Rolling" : g.spinsLeft <= 0 ? "No spins left" : !g.freeSpin && g.gold < g.spinCost ? "Need more gold" : "Spin the board";
  const note = g.blastArmed ? "Pick a symbol to reroll" : g.log[0];

  return (
    <section
      className={`board${away ? " board-away" : ""}${g.blastArmed ? " blast-armed" : ""}${g.freeSpin ? " free-spin" : ""}`}
      aria-label="Slot board"
      inert={away || undefined}
    >
      <div className="board-plate">
        <header className="board-top">
          <span className="spin-pips" role="img" aria-label={`${g.spinsLeft} of ${Math.max(g.spinMax, g.spinsLeft)} spins left`}>
            {Array.from({ length: Math.max(g.spinMax, g.spinsLeft) }, (_, i) => <i key={i} className={i < g.spinsLeft ? "pip-on" : ""} />)}
          </span>
          <button className="odds-button" onClick={onOdds} aria-label="Board odds">?</button>
        </header>
        <div className="reel-bed" aria-busy={g.spinning}>
          {shown.map((symbol, i) => (
            <Cell key={i} symbol={symbol} hit={hit.has(i)} onBlast={g.blastArmed && !g.spinning ? () => actions.blast(i) : undefined} />
          ))}
          {hit.size > 0 && <span className="paylines sr-only">{g.lastLines.length} winning {g.lastLines.length === 1 ? "line" : "lines"}</span>}
        </div>
        <div className="nudges">
          {[0, 1, 2].map((col) => (
            <button key={col} className="nudge" aria-label={`Nudge reel ${col + 1}`} title={`Nudge reel ${col + 1} down (${g.nudgesLeft} left)`}
              disabled={!ready || g.nudgesLeft <= 0} onClick={() => actions.nudge(col)}><i /></button>
          ))}
        </div>
      </div>
      <div className="board-tray">
        <button className="btn btn-gold spin-button" disabled={!canSpin} onClick={actions.spin} aria-label={`${spinHint}: ${g.freeSpin ? "free" : `${g.spinCost} gold`}`}>
          <strong>Spin</strong>
          <span className="spin-cost">{g.freeSpin ? "Free" : <><PixelSprite name="icon_coin" />{g.spinCost}</>}</span>
        </button>
        <button className="btn btn-red fight-button" disabled={!ready} onClick={actions.startWave} aria-label="Fight the wave">
          <strong>Fight</strong>
          <span className="spin-cost">Wave {g.wave}</span>
        </button>
      </div>
      <p className="board-note hud-text" aria-hidden="true">{note}</p>
    </section>
  );
}
