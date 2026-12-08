import { frameOf } from "../game/art";
import { RARITIES, STAGES, fmt, heroById, waveKind } from "../game/data";
import { defOf, heroLevel, unitName, type Actions, type GameState, type Unit } from "../game/engine";
import { PixelSprite } from "./PixelArt";

export type Panel = "odds" | "stats" | "collection" | "quests" | "settings" | "research" | "newrun" | "help";

/** Top left: every relic and item collected this run. */
export function Relics({ g }: { g: GameState }) {
  const owned = [...g.cores, ...g.items];
  if (!owned.length) return null;
  return (
    <ul className="relics" aria-label="Relics and items">
      {owned.map((entry) => (
        <li key={entry.id} title={`${entry.name}: ${entry.desc}`}>
          <PixelSprite name={entry.icon} />
          <span className="sr-only">{entry.name}: {entry.desc}</span>
        </li>
      ))}
    </ul>
  );
}

/** Top right: hearts, dew, gold and the settings gear. */
export function Resources({ g, open }: { g: GameState; open: (panel: Panel) => void }) {
  return (
    <div className="resources">
      <span className="readout readout-heart" title="Hearts. Lose them all and the run ends.">
        <PixelSprite name="icon_heart" /><span className="sr-only">Hearts</span><b>{g.baseHp}</b>
      </span>
      <span className="readout readout-dew" title="Dew. Spend it in the shop.">
        <PixelSprite name="icon_spark" /><span className="sr-only">Dew</span><b>{g.essence}</b>
      </span>
      <span className="readout readout-coin" title="Gold. Spend it on spins.">
        <PixelSprite name="icon_coin" /><span className="sr-only">Gold</span><b>{fmt(g.gold)}</b>
      </span>
      <button className="icon-button" aria-label="Settings" title="Settings (Esc)" onClick={() => open("settings")}>
        <PixelSprite name="icon_gear" />
      </button>
    </div>
  );
}

export function WaveInfo({ g }: { g: GameState }) {
  const stage = STAGES[g.stageIdx];
  const kind = waveKind(g.wave);
  return (
    <div className="wave-info hud-text">
      <strong>Wave {g.wave}{g.wave <= stage.waves && <small>/{stage.waves}</small>}</strong>
      <span className={`kind-${kind}`}>{kind === "boss" ? "Boss Battle" : kind === "elite" ? "Elite Battle" : stage.name}</span>
      <span>Bugs {g.phase === "battle" ? `${g.world.enemies.length}/${g.bugsTotal}` : g.bugsTotal}</span>
      <span>Army {g.units.length}/{g.armyMax}</span>
    </div>
  );
}

/** Invisible buttons over the frogs in the arena, so the arena itself is the roster. */
export function UnitTargets({ g, actions }: { g: GameState; actions: Actions }) {
  return (
    <div className="unit-targets">
      {[g.hero, ...g.units].map((u) => {
        const [, , w, h] = frameOf(defOf(u).sprite);
        const selected = g.selected === u.id;
        return (
          <button
            key={u.id}
            className={`unit-target${selected ? " is-selected" : ""}`}
            style={{ left: Math.round(u.x - w / 2), top: Math.round(u.y - h), width: w, height: h, zIndex: Math.round(u.y) }}
            aria-label={`Inspect ${unitName(u)}`}
            aria-pressed={selected}
            onClick={() => actions.select(selected ? null : u.id)}
          />
        );
      })}
    </div>
  );
}

export function UnitInspect({ g, actions, unit }: { g: GameState; actions: Actions; unit: Unit }) {
  const def = defOf(unit);
  const hero = unit.heroId ? heroById(unit.heroId) : null;
  const fodder = g.units.filter((u) => u.id !== unit.id && !u.pinned).length;
  const ready = g.phase === "prepare" && !g.spinning;
  const next = unit.stars >= 3 ? null : unit.stars === 2 ? 12 : 5;
  return (
    <section className="panel unit-inspect" aria-label="Selected unit">
      <button className="close-button" aria-label="Close unit details" onClick={() => actions.select(null)}>x</button>
      <header>
        <PixelSprite name={def.sprite} />
        <div>
          <h2>{unitName(unit)}</h2>
          {hero
            ? <p>{hero.title} / Lv {heroLevel(g)}</p>
            : <p><span className="rarity-chip" style={{ background: RARITIES[unit.rarity].color }} />{RARITIES[unit.rarity].name} / {unit.stars}-star</p>}
        </div>
      </header>
      <dl className="stat-list">
        <div><dt>HP</dt><dd>{unit.maxHp}</dd></div>
        <div><dt>ATK</dt><dd>{Math.round(unit.atk)}</dd></div>
        <div><dt>Reach</dt><dd>{Math.round(unit.range)}</dd></div>
      </dl>
      {hero ? <p className="perk">{hero.perk}</p> : (
        <>
          <p className="perk">
            {unit.absorb} Absorbed. {unit.branch ? unit.branch.perk : next ? `Promotion at ${next}.` : ""}
          </p>
          <div className="inspect-actions">
            <button className="btn btn-gold" disabled={!ready || !fodder} onClick={() => actions.absorb(unit.id)}>Absorb</button>
            <button className="btn" disabled={!ready || !fodder} onClick={() => actions.absorbAll(unit.id)}>Absorb all</button>
            <button className="btn" aria-pressed={unit.pinned} title="Pinned companions are never absorbed" onClick={() => actions.togglePin(unit.id)}>{unit.pinned ? "Unpin" : "Pin"}</button>
          </div>
        </>
      )}
    </section>
  );
}

/** Bottom right: shop, bounties, frogopedia and battle speed. */
export function SideButtons({ g, actions, open, shop, toggleShop }: {
  g: GameState;
  actions: Actions;
  open: (panel: Panel) => void;
  shop: boolean;
  toggleShop: () => void;
}) {
  const claimable = g.quests.some((q) => !q.claimed && q.progress >= q.target);
  return (
    <nav className="side-buttons" aria-label="Game menus">
      <button className="icon-button" aria-label="Shop" title="Shop (S)" aria-pressed={shop} disabled={g.phase !== "prepare"} onClick={toggleShop}>
        <PixelSprite name="icon_bag" />
      </button>
      <button className="icon-button" aria-label="Bounties" title="Bounties (Q)" onClick={() => open("quests")}>
        <PixelSprite name="icon_flag" />
        {claimable && <i className="badge" aria-label="Reward ready" />}
      </button>
      <button className="icon-button" aria-label="Frogopedia" title="Frogopedia (C)" onClick={() => open("collection")}>
        <PixelSprite name="icon_book" />
      </button>
      <button className="icon-button speed-button" aria-label={`Battle speed x${g.speed}`} title="Battle speed" onClick={actions.cycleSpeed}>
        <b>x{g.speed}</b>
      </button>
    </nav>
  );
}

/** A drawer over the right of the arena; the rest of the arena dims behind it. */
export function Shop({ g, actions, onClose }: { g: GameState; actions: Actions; onClose: () => void }) {
  return (
    <>
      <div className="shop-shade" onPointerDown={onClose} />
      <aside className="panel shop" aria-label="Shop">
        <header>
          <h2>Pond Shop</h2>
          <span className="readout"><PixelSprite name="icon_spark" /><span className="sr-only">Dew</span><b>{g.essence}</b></span>
          <button className="close-button" aria-label="Close shop" onClick={onClose}>x</button>
        </header>
        <ul className="shop-list">
          {g.itemPool.map((item) => (
            <li key={item.id}>
              <PixelSprite name={item.icon} />
              <div><strong>{item.name}</strong><p>{item.desc}</p></div>
              <button className="btn btn-gold" disabled={g.essence < item.cost} aria-label={`Buy ${item.name} for ${item.cost} dew`} onClick={() => actions.buyItem(item)}>{item.cost}</button>
            </li>
          ))}
          {!g.itemPool.length && <li className="shop-empty">Sold out. Reroll or come back after the next wave.</li>}
        </ul>
        <footer>
          <button className="btn" disabled={g.gold < 60} title="Reroll (R)" onClick={actions.rerollShop}>Reroll 60G</button>
          <button className="btn" disabled={g.usedSupply} aria-label="Use gold pouch" title="Once per run" onClick={() => actions.useSupply("gold")}>Pouch +80G</button>
          <button className="btn" disabled={g.usedTonic} aria-label="Use dew flask" title="Once per run" onClick={() => actions.useSupply("essence")}>Flask +2</button>
        </footer>
      </aside>
    </>
  );
}
