import { useState, type CSSProperties } from "react";
import waveArt from "../assets/art/wave_track.png?inline";
import shopArt from "../assets/art/shop.png?inline";
import { CLASSES, RARITIES, STAGES, fmt } from "../game/data";
import type { Actions, GameState, Unit } from "../game/engine";
import { PixelSprite } from "./PixelArt";

export type Panel = "odds" | "stats" | "collection" | "quests" | "settings" | "research" | "stages" | "help";

function Readout({ icon, label, value }: { icon: string; label: string; value: string | number }) {
  return (
    <span className={`readout readout-${icon}`} title={label} aria-label={`${label}: ${value}`}>
      <PixelSprite name={`icon_${icon}`} />
      <span>{value}</span>
    </span>
  );
}

export function TopBar({ g, open }: { g: GameState; open: (panel: Panel) => void }) {
  const nextEvent = g.wave % 5 ? 5 - (g.wave % 5) : 0;
  const live = g.units.filter((u) => u.alive).length;
  const stage = STAGES[g.stageIdx];
  return (
    <>
      <button className="stage-marker" aria-label={`Select stage. Current stage: ${stage.name}`} title={stage.name} onClick={() => open("stages")}>
        <span>{g.stageIdx + 1}</span>
      </button>
      <div className="status-bar" aria-label="Run resources">
        <Readout icon="coin" label="Gold" value={fmt(g.gold)} />
        <Readout icon="heart" label="Gate life" value={Math.ceil(g.baseHp)} />
        <Readout icon="person" label="Army capacity" value={`${live}/${g.armyMax}`} />
        <Readout icon="gem" label="Essence" value={fmt(g.essence)} />
        <Readout icon="skull" label="Wave progress" value={g.wave <= stage.waves ? `${g.wave}/${stage.waves}` : `+${g.wave - stage.waves}`} />
        <Readout icon={(g.wave + nextEvent) % 10 === 0 ? "boss" : "crossed"}
          label={nextEvent ? "Next special wave" : g.wave % 10 === 0 ? "Boss wave" : "Judgement wave"}
          value={nextEvent ? `in ${nextEvent} ${nextEvent === 1 ? "wave" : "waves"}` : g.phase === "battle" ? "In battle" : g.wave % 10 === 0 ? "Boss wave" : "Judgement"} />
      </div>
    </>
  );
}

export function WaveTrack({ wave }: { wave: number }) {
  return (
    <div className="wave-track" aria-label={`Wave ${wave}`} role="img">
      <img src={waveArt} alt="" draggable={false} />
      <div className="wave-numbers" aria-hidden="true">
        {[-2, -1, 0, 1, 2].map((offset) => {
          const n = wave + offset;
          return (
            <span key={offset} className={offset === 0 ? "current-wave" : "future-wave"}>
              {n > 0 && n % 5 === 0 ? <PixelSprite name={n % 10 === 0 ? "icon_boss" : "icon_crossed"} scale={offset === 0 ? 1.6 : 1} /> : n > 0 ? n : <i />}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function BattleButton({ g, actions }: { g: GameState; actions: Actions }) {
  const isBattle = g.phase === "battle";
  return (
    <button className={`battle-button ${isBattle ? "battle-active" : ""}`} title={isBattle ? "Change battle speed" : "Start wave [Enter]"}
      aria-label={isBattle ? `Battle speed x${g.speed}` : "Start wave"} disabled={g.spinning || g.phase === "clear" || g.phase === "defeat"}
      onClick={isBattle ? actions.cycleSpeed : actions.startWave}>
      <PixelSprite name={isBattle ? "icon_fast" : "icon_battle"} scale={1} />
      <span>{isBattle ? `x${g.speed}` : "Battle"}</span>
    </button>
  );
}

function SideButton({ icon, label, onClick, paper, active }: {
  icon: string;
  label: string;
  onClick: () => void;
  paper?: boolean;
  active?: boolean;
}) {
  return (
    <button className={`side-button${paper ? " paper-tab" : ""}${active ? " tab-active" : ""}`} onClick={onClick}
      aria-label={label} aria-pressed={active} data-note={label} title={label}>
      <PixelSprite name={icon} scale={paper ? 1.5 : 1.6} />
    </button>
  );
}

export function SideTabs({ open, shop, toggleShop, speed, cycleSpeed }: {
  open: (panel: Panel) => void;
  shop: boolean;
  toggleShop: () => void;
  speed: number;
  cycleSpeed: () => void;
}) {
  return (
    <nav className="side-tabs" aria-label="Game menus">
      <div className="tabs-primary">
        <SideButton icon="icon_chart" label="Run stats" onClick={() => open("stats")} />
        <SideButton icon="icon_flag" label="Fate Stones" onClick={() => open("quests")} />
      </div>
      <div className="tabs-secondary">
        <SideButton icon="icon_reroll" label={`Battle speed x${speed}`} onClick={cycleSpeed} paper />
        <SideButton icon="icon_money" label="Shop" onClick={toggleShop} paper active={shop} />
        <SideButton icon="icon_swords" label="Collection" onClick={() => open("collection")} paper />
      </div>
      <button className="settings-toggle" title="Settings [Esc]" aria-label="Settings" onClick={() => open("settings")}>
        <PixelSprite name="icon_gear" scale={1.1} />
      </button>
    </nav>
  );
}

export function Supplies({ g, actions, open }: { g: GameState; actions: Actions; open: (panel: Panel) => void }) {
  const canUse = g.phase === "prepare" && !g.spinning;
  const questCount = g.quests.filter((q) => !q.claimed).length;
  return (
    <section className="supply-tray" aria-label="Items and Fate Stones">
      <div className="supply-items">
        <button className="supply-icon" onClick={() => open("quests")} title="Fate Stones [Q]" aria-label="Open Fate Stones">
          <PixelSprite name="icon_scroll" scale={2} /><small>{questCount}</small>
        </button>
        <button className="supply-icon" onClick={() => actions.useSupply("gold")} disabled={g.usedSupply || !canUse}
          title={g.usedSupply ? "Gold pouch used" : "Gold pouch: gain 80 Gold"} aria-label="Use Gold pouch">
          <PixelSprite name="icon_bag" scale={2} />{!g.usedSupply && <small className="pouch-value">80</small>}
        </button>
        <button className="supply-icon" onClick={() => actions.useSupply("essence")} disabled={g.usedTonic || !canUse}
          title={g.usedTonic ? "Essence tonic used" : "Essence tonic: gain 2 Essence"} aria-label="Use Essence tonic">
          <PixelSprite name="icon_potion" scale={2} />
        </button>
      </div>
      {(g.items.length > 0 || g.cores.length > 0) && (
        <div className="inventory-rows" aria-label="Equipped relics">
          {[...g.cores, ...g.items].map((item) => <span key={item.id} title={`${item.name}: ${item.desc}`}><PixelSprite name={item.icon} /></span>)}
        </div>
      )}
      <div className="supply-count" title="Relics and supplies">
        {Number(!g.usedSupply) + Number(!g.usedTonic) + 1 + g.items.length + g.cores.length}/{Math.max(8, 3 + g.items.length + g.cores.length)}
      </div>
    </section>
  );
}

const slotColors = { normal: "slate", advanced: "moss", rare: "blue", legendary: "amber", prism: "rose" };

export function ArmyRoster({ g, actions }: { g: GameState; actions: Actions }) {
  const units = g.units.filter((u) => u.alive);
  return (
    <section className="army-roster" aria-label="Army roster" style={{ "--slot-width": `${Math.min(44, Math.floor(316 / g.armyMax) - 2)}px` } as CSSProperties}>
      {Array.from({ length: g.armyMax }, (_, i) => {
        const u = units[i];
        if (!u) return <span className="army-slot empty" key={`empty-${i}`} aria-hidden="true"><i /></span>;
        const def = CLASSES[u.cls];
        const name = u.branch?.name ?? def.name;
        return (
          <button key={u.id} className={`army-slot ${slotColors[u.rarity]}${g.selected === u.id ? " selected" : ""}`}
            onClick={() => actions.select(g.selected === u.id ? null : u.id)} aria-label={`Inspect ${name}`} aria-pressed={g.selected === u.id}
            title={`${name} / ${RARITIES[u.rarity].name} / ${Math.ceil(Math.max(0, u.hp))} HP`}>
            <PixelSprite name={def.unit} scale={1.3} />
            <span className="slot-stars">{Array.from({ length: u.stars }, (_, k) => <PixelSprite name="icon_star" scale={0.5} key={k} />)}</span>
            {u.pinned && <span className="unit-pin" aria-label="Protected" />}
          </button>
        );
      })}
    </section>
  );
}

export function UnitInspect({ g, unit, actions }: { g: GameState; unit: Unit; actions: Actions }) {
  const def = CLASSES[unit.cls];
  const next = g.units.filter((u) => u.id !== unit.id && u.alive && !u.pinned)
    .sort((a, b) => RARITIES[a.rarity].mul - RARITIES[b.rarity].mul)[0];
  return (
    <section className="unit-inspect" aria-label="Selected unit">
      <PixelSprite name={def.unit} scale={1.5} />
      <div className="unit-info">
        <strong>{unit.branch?.name ?? def.name}</strong>
        <span>{RARITIES[unit.rarity].name} / {Math.max(0, Math.ceil(unit.hp))} HP / {Math.round(unit.atk)} ATK / {unit.absorb} Absorbed</span>
      </div>
      <button className="small-close" aria-label="Close unit details" onClick={() => actions.select(null)}>x</button>
      <div className="unit-actions">
        <button className="pixel-button" onClick={() => next && actions.absorb(unit.id, next.id)} disabled={!next || g.phase !== "prepare" || g.spinning}>
          Absorb
        </button>
        <button className="pixel-button" onClick={() => actions.absorbAll(unit.id)} disabled={!next || g.phase !== "prepare" || g.spinning}>
          Absorb all
        </button>
        <button className="pixel-button" onClick={() => actions.togglePin(unit.id)} aria-pressed={unit.pinned}>
          {unit.pinned ? "Unprotect" : "Protect"}
        </button>
      </div>
    </section>
  );
}

export function StageCaption({ g }: { g: GameState }) {
  const stage = STAGES[g.stageIdx];
  return (
    <div className="stage-caption" aria-label={`${stage.name}, ${g.phase}`}>
      <div className="stage-seal"><PixelSprite name="icon_swords" /></div>
      <span>{stage.name}</span>
      <small>{g.phase === "prepare" ? "Preparation" : g.phase === "battle" ? "In battle" : g.phase === "clear" ? "Wave clear" : "Defeat"}</small>
    </div>
  );
}

export function Shop({ g, actions, onClose }: { g: GameState; actions: Actions; onClose: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const item = g.itemPool.find(({ id }) => id === picked) ?? g.itemPool[0];
  return (
    <section className="shop-stage" aria-label="Shop">
      <img className="shop-scene" src={shopArt} alt="" draggable={false} />
      <h2 className="shop-sign">SHOP</h2>
      <button className="small-close shop-close" onClick={onClose} aria-label="Close shop">x</button>
      <div className="merchant-note">
        <h3>{item?.name ?? "Sold out"}</h3>
        <p>{item?.desc ?? "The merchant has no more relics for this run."}</p>
        {item && <button className="pixel-button gold-button" onClick={() => actions.buyItem(item)} disabled={g.phase !== "prepare" || g.essence < item.cost}>
          Buy <PixelSprite name="icon_gem" scale={0.75} /> {item.cost}
        </button>}
      </div>
      <div className="merchant-shelf">
        {g.itemPool.map((entry) => (
          <button key={entry.id} className={`shop-item ${item?.id === entry.id ? "active" : ""}`} aria-pressed={item?.id === entry.id}
            aria-label={`${entry.name}, ${entry.cost} Essence`} onClick={() => setPicked(entry.id)} title={entry.name}>
            <PixelSprite name={entry.icon} scale={1.35} />
            <span><PixelSprite name="icon_gem" scale={0.65} /> {entry.cost}</span>
          </button>
        ))}
        {g.itemPool.length === 0 && <span className="muted">No relics in stock.</span>}
        <button className="pixel-button shop-reroll" onClick={actions.rerollShop} disabled={g.phase !== "prepare" || g.gold < 60} title="Refresh stock [R]">
          Reroll <small>60 Gold</small>
        </button>
      </div>
    </section>
  );
}