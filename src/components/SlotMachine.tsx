import type { CSSProperties } from "react";
import shellArt from "../assets/art/cabinet.png?inline";
import goldShell from "../assets/art/cabinet_gold.png?inline";
import bossShell from "../assets/art/cabinet_boss.png?inline";
import { CLASS_ORDER, CLASSES, PAYLINES, type ClassId } from "../game/data";
import type { Actions, GameState } from "../game/engine";
import { PixelSprite } from "./PixelArt";

function Cell({ symbol, hit, onBlast }: { symbol: ClassId; hit?: boolean; onBlast?: () => void }) {
  const def = CLASSES[symbol];
  const sprite = <PixelSprite name={def.symbol} scale={2} />;
  if (onBlast) return <button className="reel-cell" onClick={onBlast} aria-label={`Blast ${def.name}`}>{sprite}</button>;
  return <div className={`reel-cell${hit ? " cell-hit" : ""}`} role="img" aria-label={def.name}>{sprite}</div>;
}

export function SlotMachine({ g, actions, onOdds }: { g: GameState; actions: Actions; onOdds: () => void }) {
  const ready = g.phase === "prepare" && !g.paused && !g.spinning && !g.coreOffer && !g.promotion;
  const canSpin = ready && g.spinsLeft > 0 && (g.freeSpin || g.gold >= g.spinCost);
  const hit = new Set(g.lastLines.flatMap((i) => PAYLINES[i]));
  const shell = g.freeSpin ? goldShell : g.wave % 10 === 0 ? bossShell : shellArt;
  const spinLabel = g.spinning ? "Rolling" : g.spinsLeft <= 0 ? "No spins left" : !g.freeSpin && g.gold < g.spinCost ? "Need more gold" : "Pull to spin";

  return (
    <section className={`slot-machine${g.spinning ? " is-spinning" : ""}${g.blastArmed ? " blast-armed" : ""}${g.freeSpin ? " free-reel" : ""}`} aria-label="Slot machine">
      <img className="cabinet-art" src={shell} alt="" draggable={false} />
      <div className="spin-meter" title={`${g.spinsLeft} spins remaining`} aria-label={`${g.spinsLeft} spins remaining`}>
        <span className="spin-pip" aria-hidden="true" />
        <span>{g.spinsLeft}</span>
      </div>
      <div className="coin-slot" aria-label={`Spin cost: ${g.freeSpin ? "free" : `${g.spinCost} gold`}`}>
        {g.freeSpin ? "FREE" : g.spinCost}
      </div>
      <button className="odds-toggle" onClick={onOdds} aria-label="Reel odds" title="Reel odds">
        <PixelSprite name="icon_book" scale={2} />
      </button>

      <div className="reel-bed" aria-label="Three by three reel grid" aria-busy={g.spinning}>
        {[0, 1, 2].map((col) => {
          const cells = [col, col + 3, col + 6];
          const rolling = Array.from({ length: 12 }, (_, n) => CLASS_ORDER[(n * 5 + col * 3 + g.totalSpins) % CLASS_ORDER.length]);
          return (
            <div className="reel" key={col}>
              <div
                key={g.spinning ? g.totalSpins : "stopped"}
                className={g.spinning ? "reel-track rolling-track" : "reel-track"}
                style={{ "--roll-time": `${540 + 119 * col}ms` } as CSSProperties}
              >
                {g.spinning && rolling.map((symbol, n) => <Cell key={`rolling-${n}`} symbol={symbol} />)}
                {cells.map((i) => <Cell key={i} symbol={g.grid[i]} hit={!g.spinning && hit.has(i)} onBlast={g.blastArmed && ready ? () => actions.blast(i) : undefined} />)}
              </div>
            </div>
          );
        })}
        {!g.spinning && g.lastLines.length > 0 && (
          <svg className="paylines" viewBox="0 0 130 126" shapeRendering="crispEdges" aria-hidden="true" key={`${g.totalSpins}:${g.lastLines.join()}`}>
            {g.lastLines.map((i) => {
              const points = PAYLINES[i].map((cell) => `${21 + (cell % 3) * 44},${21 + Math.floor(cell / 3) * 42}`).join(" ");
              return <g key={i}>
                <polyline points={points} fill="none" stroke="#543747" strokeWidth="4" />
                <polyline points={points} fill="none" stroke="#ffe5a2" strokeWidth="2" />
              </g>;
            })}
          </svg>
        )}
      </div>

      <div className="nudges" aria-label="Shift a reel down one space">
        {[0, 1, 2].map((col) => (
          <button className="nudge" key={col} disabled={!ready || g.nudgesLeft <= 0}
            onClick={() => actions.nudge(col)} aria-label={`Nudge reel ${col + 1}`} title={`Nudge reel ${col + 1} [${col + 1}]`}>
            <i aria-hidden="true" />
          </button>
        ))}
      </div>

      <button className="pull-lever" onClick={actions.spin} disabled={!canSpin}
        aria-label="Pull lever to spin" title={`${spinLabel} [Space]`}>
        <PixelSprite name="prop_lever" scale={2} />
      </button>
      <button className="spin-label" onClick={actions.spin} disabled={!canSpin} aria-label="Spin reels">
        {g.spinning ? "Rolling..." : g.blastArmed ? "Pick a symbol" : "Spin"}
        {!g.spinning && !g.blastArmed && <kbd>Space</kbd>}
      </button>
    </section>
  );
}