import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { arenas, frameOf, titleArt } from "../game/art";
import { BOSSES, BUGS, CLASS_ORDER, CLASSES, HEROES, RARITIES, RESEARCH, STAGES, heroById, oddsTable } from "../game/data";
import { defOf, type Actions, type GameState } from "../game/engine";
import type { Panel } from "./Hud";
import { PixelSprite } from "./PixelArt";

const focusable = 'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]';

function Dialog({ title, children, close, variant = "" }: { title: string; children: ReactNode; close?: () => void; variant?: string }) {
  const ref = useRef<HTMLElement>(null);
  const id = useId();
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const handle = requestAnimationFrame(() => ref.current?.focus());
    return () => {
      cancelAnimationFrame(handle);
      if (before?.isConnected) before.focus();
    };
  }, []);

  function trapFocus(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== "Tab" || !ref.current) return;
    const els = [...ref.current.querySelectorAll<HTMLElement>(focusable)];
    if (!els.length) { e.preventDefault(); return; }
    if (e.shiftKey && (document.activeElement === els[0] || document.activeElement === ref.current)) {
      e.preventDefault(); els[els.length - 1].focus();
    } else if (!e.shiftKey && document.activeElement === els[els.length - 1]) {
      e.preventDefault(); els[0].focus();
    }
  }

  return (
    <div className="dialog-shade" onPointerDown={(e) => { if (e.target === e.currentTarget) close?.(); }}>
      <section ref={ref} tabIndex={-1} onKeyDown={trapFocus} className={`panel hud-dialog ${variant}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        {close && <button className="close-button" aria-label={`Close ${title}`} onClick={close}>x</button>}
        <h2 id={id}>{title}</h2>
        {children}
      </section>
    </div>
  );
}

/**
 * Pixel logo lettering built from hard text shadows: a 3px extrusion in a darker shade,
 * a 2px ink outline, and a 1px rim that is lighter above the letters and ink below them.
 */
function logoShadow(extrude: string) {
  const out = [1, 2, 3].map((y) => `0 ${y}px ${extrude}`);
  for (let y = -2; y <= 5; y++) for (let x = -2; x <= 2; x++) out.push(`${x}px ${y}px #181425`);
  for (let y = -3; y <= 6; y++) for (let x = -3; x <= 3; x++) out.push(`${x}px ${y}px ${y < 1 ? "#5a6988" : "#181425"}`);
  return out.join(",");
}

export function Title({ g, open, resume }: { g: GameState; open: (panel: Panel) => void; resume: () => void }) {
  return (
    <section className="game-title" aria-label="Frogue & Fortune title screen">
      <img src={titleArt} alt="A frog knight faces a horde of insects at a dungeon entrance" className="title-art" draggable={false} />
      <h1 className="logo" aria-label="Frogue & Fortune">
        <span className="logo-frogue" aria-hidden="true" style={{ textShadow: logoShadow("#265c42") }}>Frogue</span>
        <span className="logo-amp hud-text" aria-hidden="true">&amp;</span>
        <span className="logo-fortune" aria-hidden="true" style={{ textShadow: logoShadow("#be4a2f") }}>Fortune</span>
        <PixelSprite name="sym_lotus" className="logo-lotus" />
      </h1>
      <p className="tagline"><span>Spin. Summon. Survive the swarm.</span></p>
      <span className="readout gem-count" title="Bog Gems. Earned by clearing waves, kept between runs.">
        <PixelSprite name="icon_originite" /><span className="sr-only">Bog Gems</span><b>{g.gems}</b>
      </span>
      <nav aria-label="Main menu" className="title-menu">
        {g.started && <button className="btn btn-green" onClick={resume}>Resume run</button>}
        <button className="btn btn-gold" onClick={() => open("newrun")}>{g.started ? "New run" : "Play"}</button>
        <button className="btn" onClick={() => open("research")}>Research</button>
        <button className="btn" onClick={() => open("collection")}>Frogopedia</button>
        <button className="btn" onClick={() => open("settings")}>Settings</button>
      </nav>
    </section>
  );
}

/* ---------------- new run: pick a hero frog, then an arena ---------------- */

function NewRun({ g, actions, start }: { g: GameState; actions: Actions; start: (stage: number, heroId: string) => void }) {
  const [heroId, setHeroId] = useState(g.heroId);
  const hero = heroById(heroId);
  const owned = g.unlocked.includes(hero.id);
  return (
    <div className="newrun">
      <div className="hero-row">
        {HEROES.map((entry) => {
          const unlocked = g.unlocked.includes(entry.id);
          return (
            <button key={entry.id} className={`hero-card${entry.id === heroId ? " active" : ""}`} aria-pressed={entry.id === heroId}
              aria-label={`${entry.name}, ${entry.title}${unlocked ? "" : `, locked, ${entry.cost} Bog Gems`}`} onClick={() => setHeroId(entry.id)}>
              <PixelSprite name={entry.sprite} />
              {!unlocked && <span className="lock-tag">{entry.cost}</span>}
            </button>
          );
        })}
      </div>
      <div className="hero-detail">
        <div>
          <h3>{hero.name} <small>{hero.title}</small></h3>
          <p>{hero.blurb}</p>
          <p className="perk">{hero.perk}</p>
        </div>
        <dl className="stat-list">
          <div><dt>HP</dt><dd>{hero.hp}</dd></div>
          <div><dt>ATK</dt><dd>{hero.atk}</dd></div>
          <div><dt>Hits/s</dt><dd>{(1 / hero.cooldown).toFixed(1)}</dd></div>
          <div><dt>Hearts</dt><dd>{hero.hearts}</dd></div>
          <div><dt>Style</dt><dd>{hero.shot ? "Ranged" : "Melee"}</dd></div>
        </dl>
      </div>
      {owned ? (
        <>
          <p className="dialog-intro">Choose an arena to begin.</p>
          <div className="stage-choices">
            {STAGES.map((stage, i) => (
              <button className="stage-choice" key={stage.id} onClick={() => start(i, hero.id)} aria-label={`Start ${stage.name}`}>
                <span className="stage-thumb" style={{ backgroundImage: `url(${arenas[stage.map]})` }} />
                <span>{i + 1}. {stage.name}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="unlock-row">
          <p>{hero.name} is locked. Clear waves to earn Bog Gems. You have {g.gems}.</p>
          <button className="btn btn-gold" disabled={g.gems < hero.cost} onClick={() => actions.unlockHero(hero.id)}>Unlock for {hero.cost} gems</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- frogopedia ---------------- */

interface Entry {
  key: string;
  name: string;
  sprite: string;
  sub: string;
  blurb: string;
  stats: [string, string][];
  notes: string[];
}

const BOOK: Record<"Heroes" | "Companions" | "Bugs", Entry[]> = {
  Heroes: HEROES.map((hero) => ({
    key: hero.id, name: hero.name, sprite: hero.sprite, sub: hero.title, blurb: hero.blurb,
    stats: [["HP", `${hero.hp}`], ["ATK", `${hero.atk}`], ["Hearts", `${hero.hearts}`], ["Style", hero.shot ? "Ranged" : "Melee"]],
    notes: [hero.perk, hero.cost ? `Unlock: ${hero.cost} Bog Gems.` : "Available from the start."],
  })),
  Companions: [...CLASS_ORDER, "jester" as const].map((id) => {
    const def = CLASSES[id];
    return {
      key: id, name: def.name, sprite: def.sprite, sub: def.weight ? `${def.weight}% of board symbols` : "Lotus lines only", blurb: def.blurb,
      stats: [["HP", `${def.hp}`], ["ATK", `${def.atk}`], ["Style", def.shot ? "Ranged" : "Melee"]],
      notes: def.branches.map((branch) => `${branch.name}: ${branch.perk}`),
    };
  }),
  Bugs: [
    ...BUGS.map((bug) => ({
      key: bug.kind, name: bug.name, sprite: bug.sprite, sub: `From wave ${bug.from}`, blurb: bug.blurb,
      stats: [["HP", `x${bug.hp}`], ["ATK", `x${bug.atk}`], ["Style", bug.ranged ? "Ranged" : bug.flying ? "Flying" : "Melee"]] as [string, string][],
      notes: [],
    })),
    ...Object.values(BOSSES).map((boss) => ({
      key: boss.id, name: boss.name, sprite: boss.sprite, sub: "Boss, every 10th wave", blurb: boss.blurb,
      stats: [["HP", "x13"], ["ATK", "x3.2"], ["Style", boss.flying ? "Flying" : "Melee"]] as [string, string][],
      notes: ["Beating a boss pays 220 gold and 4 dew."],
    })),
  ],
};

function Collection() {
  const [tab, setTab] = useState<keyof typeof BOOK>("Heroes");
  const [selected, setSelected] = useState(0);
  const entry = BOOK[tab][selected] ?? BOOK[tab][0];
  return (
    <div className="book">
      <div className="book-index">
        <div className="tabs">
          {(Object.keys(BOOK) as (keyof typeof BOOK)[]).map((name) => (
            <button key={name} className={`btn${name === tab ? " btn-gold" : ""}`} aria-pressed={name === tab} onClick={() => { setTab(name); setSelected(0); }}>{name}</button>
          ))}
        </div>
        <div className="book-grid">
          {BOOK[tab].map((item, i) => (
            <button key={item.key} className={`book-cell${item === entry ? " active" : ""}${frameOf(item.sprite)[2] > 60 ? " book-cell-wide" : ""}`} aria-label={`View ${item.name}`} aria-pressed={item === entry} onClick={() => setSelected(i)}>
              <PixelSprite name={item.sprite} />
            </button>
          ))}
        </div>
      </div>
      <div className="book-page">
        <div className="book-art"><PixelSprite name={entry.sprite} /></div>
        <h3>{entry.name} <small>{entry.sub}</small></h3>
        <p>{entry.blurb}</p>
        <dl className="stat-list">{entry.stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {entry.notes.map((note) => <p className="perk" key={note}>{note}</p>)}
      </div>
    </div>
  );
}

/* ---------------- menus ---------------- */

const panelNames: Record<Panel, string> = {
  odds: "Board Odds", stats: "Run Stats", collection: "Frogopedia", quests: "Bounties", settings: "Settings",
  research: "Pond Research", newrun: "Choose Your Frog", help: "How to Play",
};

export function GameMenu({ panel, g, actions, close, open, start, showTitle, muted, toggleSound, fullscreen, toggleFullscreen, armBlast }: {
  panel: Panel;
  g: GameState;
  actions: Actions;
  close: () => void;
  open: (panel: Panel) => void;
  start: (stage: number, heroId: string) => void;
  showTitle: () => void;
  muted: boolean;
  toggleSound: () => void;
  fullscreen: boolean;
  toggleFullscreen: () => void;
  armBlast: () => void;
}) {
  return (
    <Dialog title={panelNames[panel]} close={close} variant={`dialog-${panel}`}>
      {panel === "settings" && (
        <div className="settings-list">
          <button className="btn" onClick={toggleSound}>Sound: {muted ? "Off" : "On"}</button>
          <button className="btn" onClick={toggleFullscreen}>{fullscreen ? "Exit fullscreen" : "Fullscreen"}</button>
          <button className="btn" onClick={actions.cycleSpeed}>Battle speed: x{g.speed}</button>
          <button className="btn" onClick={() => open("help")}>How to play</button>
          <button className="btn" onClick={() => open("stats")}>Run stats</button>
          <button className="btn" onClick={() => open("research")}>Research</button>
          <button className="btn" onClick={() => open("newrun")}>New run</button>
          <button className="btn" onClick={showTitle}>Title screen</button>
          <button className="btn btn-gold span-two" onClick={close}>Back</button>
        </div>
      )}
      {panel === "help" && (
        <div className="help-list">
          <p><kbd>Space</kbd><span>Spin the board. Three matching frogs in a row, column or diagonal summon that companion. A Lucky Lotus is wild.</span></p>
          <p><kbd>1 2 3</kbd><span>Nudge a reel down one step. A nudge only uses its charge when it makes a line.</span></p>
          <p><kbd>Enter</kbd><span>Fight. Your hero and companions battle the bugs on their own.</span></p>
          <p><kbd>Click</kbd><span>Click a frog in the arena to inspect it. Absorb weaker companions into it to earn a promotion.</span></p>
          <p><kbd>Hearts</kbd><span>You lose a heart when your hero falls, and one for every bug that reaches the pond. Fallen companions are gone for good.</span></p>
          <p><kbd>S Q C</kbd><span>Shop, Bounties, Frogopedia. Esc closes menus.</span></p>
          <button className="btn btn-gold" onClick={close}>Back to game</button>
        </div>
      )}
      {panel === "newrun" && <NewRun g={g} actions={actions} start={start} />}
      {panel === "odds" && (
        <>
          <p className="dialog-intro">Match three of a kind on any of the 8 lines.</p>
          <div className="symbol-odds">
            {CLASS_ORDER.map((id) => <div key={id}><PixelSprite name={CLASSES[id].symbol} /><span>{CLASSES[id].weight}%</span></div>)}
          </div>
          <p className="dialog-intro">Each summon rolls a rarity:</p>
          <dl className="odds-list">
            {oddsTable(g.odds, g.oddsBonus).map(({ rarity, chance }) => (
              <div key={rarity}><dt><span className="rarity-chip" style={{ background: RARITIES[rarity].color }} />{RARITIES[rarity].name}</dt><dd>{chance.toFixed(chance < 1 ? 2 : 1)}%</dd></div>
            ))}
          </dl>
          <p className="dialog-intro">Nine matching symbols is a jackpot.</p>
        </>
      )}
      {panel === "quests" && (
        <>
          <p className="dialog-intro">Complete a bounty to claim its reward.</p>
          <div className="quest-list">
            {g.quests.map((q) => (
              <div className="quest-row" key={q.id}>
                <div><strong>{q.text}</strong><small>{q.progress}/{q.target} - {q.reward}</small></div>
                <button className="btn btn-gold" disabled={q.claimed || q.progress < q.target} onClick={() => actions.claimQuest(q.id)}>{q.claimed ? "Claimed" : "Claim"}</button>
              </div>
            ))}
          </div>
          <div className="dialog-footer">
            <button className="btn" disabled={g.phase !== "prepare" || g.spinning || g.blastUsed} title="Once per wave: reroll every copy of one symbol" onClick={armBlast}>Symbol reroll</button>
            <span>{g.cores.length >= 5 ? "All relics found" : `Next relic in ${Math.max(0, g.coreCountdown - g.totalSpins)} spins`}</span>
          </div>
        </>
      )}
      {panel === "collection" && <Collection />}
      {panel === "stats" && (
        <>
          <dl className="stat-list run-stats">
            <div><dt>Hero</dt><dd>{defOf(g.hero).name}</dd></div>
            <div><dt>Wave</dt><dd>{g.wave}</dd></div>
            <div><dt>Spins</dt><dd>{g.totalSpins}</dd></div>
            <div><dt>Gems earned</dt><dd>{g.runGems}</dd></div>
          </dl>
          <div className="battle-log" aria-label="Run history">{g.log.slice(0, 9).map((entry, i) => <p key={`${i}-${entry}`}>{entry}</p>)}</div>
        </>
      )}
      {panel === "research" && (
        <>
          <p className="dialog-intro">Bog Gems: {g.gems}. Research lasts between runs and applies from your next run.</p>
          <div className="research-list">
            {RESEARCH.map((def) => {
              const level = g.research[def.id] ?? 0;
              return (
                <div className="quest-row" key={def.id}>
                  <div><strong>{def.name} {level}/{def.max}</strong><small>{def.desc}</small></div>
                  <button className="btn btn-gold" disabled={level >= def.max || g.gems < def.cost} aria-label={`Research ${def.name} for ${def.cost} Bog Gems`} onClick={() => actions.buyResearch(def.id)}>{level >= def.max ? "Max" : def.cost}</button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Dialog>
  );
}

/** Relic offers and promotions: the player must pick one, so there is no close button. */
export function ChoiceMenu({ g, actions }: { g: GameState; actions: Actions }) {
  if (g.coreOffer) {
    return (
      <Dialog title="Choose a relic" variant="dialog-choice">
        <div className="choice-cards">
          {g.coreOffer.map((core) => (
            <button className="choice-card" key={core.id} onClick={() => actions.chooseCore(core)}>
              <PixelSprite name={core.icon} />
              <strong>{core.name}</strong>
              <span>{core.desc}</span>
              <small>{core.flavor}</small>
            </button>
          ))}
        </div>
      </Dialog>
    );
  }
  const unit = g.units.find((u) => u.id === g.promotion?.unitId);
  if (!g.promotion || !unit) return null;
  return (
    <Dialog title={`Promote your ${defOf(unit).name}`} variant="dialog-choice">
      <div className="choice-cards">
        {g.promotion.options.map((branch) => (
          <button className="choice-card" key={branch.id} onClick={() => actions.chooseBranch(branch)}>
            <PixelSprite name={defOf(unit).sprite} />
            <strong>{branch.name}</strong>
            <span>{branch.perk}</span>
            <small>{branch.tag}</small>
          </button>
        ))}
      </div>
    </Dialog>
  );
}

export function ResultMenu({ g, actions, newRun, showTitle }: { g: GameState; actions: Actions; newRun: () => void; showTitle: () => void }) {
  const result = g.result;
  if (!result) return null;
  if (!result.won) {
    return (
      <Dialog title="The pond has fallen" variant="dialog-result">
        <p className="dialog-intro">{defOf(g.hero).name} held out until wave {result.wave}.</p>
        <p className="reward-row"><PixelSprite name="icon_originite" /><b>+{result.gems}</b> Bog Gems this run</p>
        <div className="dialog-actions">
          <button className="btn btn-gold" onClick={newRun}>Try again</button>
          <button className="btn" onClick={showTitle}>Title screen</button>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog title={result.final ? `${STAGES[g.stageIdx].name} conquered` : `Wave ${result.wave} ${result.leaked ? "survived" : "cleared"}`} variant="dialog-result">
      {result.leaked > 0 && <p className="dialog-intro">{result.leaked} {result.leaked === 1 ? "bug" : "bugs"} slipped into the pond. {g.baseHp} {g.baseHp === 1 ? "heart" : "hearts"} left.</p>}
      {result.final && <p className="dialog-intro">The last boss is down. Keep going for an endless swarm, or start a new run.</p>}
      <p className="reward-row"><PixelSprite name="icon_coin" /><b>+{result.gold}</b> Gold</p>
      <p className="reward-row"><PixelSprite name="icon_spark" /><b>+{result.wave % 5 === 0 ? 5 : 3}</b> Dew</p>
      <p className="reward-row"><PixelSprite name="icon_originite" /><b>+{result.gems}</b> Bog Gems</p>
      <div className="dialog-actions">
        <button className="btn btn-gold" onClick={actions.nextWave}>{result.final ? "Keep going" : "Next wave"}</button>
        {result.final && <button className="btn" onClick={newRun}>New run</button>}
      </div>
    </Dialog>
  );
}
