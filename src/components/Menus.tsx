import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import titleArt from "../assets/art/title.png?inline";
import { landscapes } from "../game/art";
import { CLASS_ORDER, CLASSES, RESEARCH, STAGES, oddsLabel, type ClassId } from "../game/data";
import type { Actions, GameState } from "../game/engine";
import type { Panel } from "./Hud";
import { PixelSprite } from "./PixelArt";

const focusable = 'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]';

function Dialog({ title, children, close, variant = "" }: {
  title: string;
  children: ReactNode;
  close?: () => void;
  variant?: string;
}) {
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
    <div className={`dialog-shade${variant === "dialog-collection" ? " book-shade" : ""}`}
      style={variant === "dialog-collection" ? { backgroundImage: `url(${titleArt})` } : undefined}
      onPointerDown={(e) => { if (e.target === e.currentTarget) close?.(); }}>
      <section ref={ref} tabIndex={-1} onKeyDown={trapFocus} className={`hud-dialog ${variant}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        {close && <button className="small-close dialog-close" aria-label={`Close ${title}`} onClick={close}>x</button>}
        <h2 id={id}>{title}</h2>
        {children}
      </section>
    </div>
  );
}

export function Title({ open, resume }: { open: (panel: Panel) => void; resume: () => void }) {
  return (
    <section className="game-title" aria-label="Slotbound title screen">
      <img src={titleArt} alt="" className="title-art" draggable={false} />
      <div className="title-content">
        <h1>SLOTBOUND</h1>
        <span>Spin. Summon. Survive.</span>
        <nav aria-label="Main menu">
          <button className="pixel-button gold-button" onClick={resume}>Resume run</button>
          <button className="pixel-button" onClick={() => open("stages")}>New run</button>
          <button className="pixel-button" onClick={() => open("research")}>Research</button>
          <button className="pixel-button" onClick={() => open("settings")}>Settings</button>
        </nav>
      </div>
    </section>
  );
}

function Collection() {
  const [selected, setSelected] = useState<ClassId>("warrior");
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const def = CLASSES[selected];
  const branch = def.branches.find(({ name }) => name === selectedBranch);
  return (
    <div className="collection-book">
      <div className="book-page left-page">
        <h3>Unit collection</h3>
        <div className="collection-index">
          {[...CLASS_ORDER, "jester" as const].map((id) => (
            <button key={id} aria-label={`View ${CLASSES[id].name}`} aria-pressed={selected === id} className={selected === id ? "active" : ""} onClick={() => { setSelected(id); setSelectedBranch(null); }}>
              <PixelSprite name={CLASSES[id].unit} scale={1.7} />
              <span>{CLASSES[id].name}</span>
            </button>
          ))}
          <span className="empty-page-slot" aria-hidden="true"><PixelSprite name="icon_swords" /></span>
          <span className="empty-page-slot" aria-hidden="true"><PixelSprite name="icon_swords" /></span>
        </div>
      </div>
      <div className="book-page right-page">
        <div className="book-unit">
          <PixelSprite name={def.unit} scale={2.4} />
          <div><h3>{def.name}</h3><p>{def.blurb}</p></div>
        </div>
        <div className="book-stats">
          <span><PixelSprite name="icon_heart" />{def.hp} HP</span>
          <span><PixelSprite name="icon_crossed" />{def.atk} ATK</span>
          <span>{def.ranged ? "Ranged" : "Melee"}</span>
        </div>
        <h4>Promotions</h4>
        {def.branches.map((entry) => <button type="button" className="book-branch" key={entry.name}
          aria-pressed={entry === branch} onClick={() => setSelectedBranch(entry === branch ? null : entry.name)}>
          <strong>{entry.name}</strong> <small>{entry.tag}</small>
        </button>)}
        {branch && <p className="branch-details">{branch.perk}</p>}
      </div>
    </div>
  );
}

const panelNames: Record<Panel, string> = {
  odds: "Reel Odds", stats: "Run Stats", collection: "Collection", quests: "Fate Stones", settings: "Settings",
  research: "Originite Research", stages: "Select Stage", help: "How to Play",
};

export function GameMenu({ panel, g, actions, close, open, start, showTitle, muted, toggleSound, fullscreen, toggleFullscreen, armBlast }: {
  panel: Panel;
  g: GameState;
  actions: Actions;
  close: () => void;
  open: (panel: Panel) => void;
  start: (stage: number) => void;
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
          <button className="pixel-button" onClick={toggleSound}>Sound effects: {muted ? "Off" : "On"}</button>
          <button className="pixel-button" onClick={toggleFullscreen}>{fullscreen ? "Exit fullscreen" : "Fullscreen"}</button>
          <button className="pixel-button" onClick={actions.cycleSpeed}>Battle speed: x{g.speed}</button>
          <button className="pixel-button" onClick={() => open("help")}>How to play</button>
          <button className="pixel-button" onClick={() => open("stages")}>New run</button>
          <button className="pixel-button" onClick={showTitle}>Title screen</button>
          <button className="pixel-button gold-button span-two" onClick={close}>Back</button>
        </div>
      )}
      {panel === "help" && (
        <div className="help-list">
          <p><kbd>Space</kbd> <span>Spin the reels. Any row, column, or diagonal of three matching symbols summons a unit.</span></p>
          <p><kbd>1 2 3</kbd> <span>Nudge the matching reel down one space. A nudge only costs your charge if it wins.</span></p>
          <p><kbd>Enter</kbd> <span>Send your army into battle. Enemy waves fight automatically.</span></p>
          <p><kbd>Q / C</kbd> <span>Open Fate Stones or Collection. Select a unit to absorb allies and unlock promotions.</span></p>
          <button className="pixel-button gold-button" onClick={close}>Back to game</button>
        </div>
      )}
      {panel === "stages" && (
        <>
          <p className="dialog-intro">Selecting a stage starts a new run.</p>
          <div className="stage-choices">
            {STAGES.map((stage, i) => (
              <button className="stage-choice" key={stage.id} onClick={() => start(i)} aria-label={`Start ${stage.name}`}>
                <img src={landscapes[stage.map]} alt="" draggable={false} />
                <span><small>{i + 1}</small> {stage.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {panel === "odds" && (
        <>
          <p className="dialog-intro">Match 3 of a kind in any of the 8 paylines.</p>
          <div className="symbol-odds">
            {CLASS_ORDER.map((id) => <div key={id}><PixelSprite name={CLASSES[id].symbol} scale={1.5} /><span>{CLASSES[id].weight}%</span></div>)}
          </div>
          <dl className="odds-list">
            {oddsLabel(g.odds).map((entry) => {
              const [name, chance] = entry.split(" ");
              return <div key={name}><dt>{name.toLowerCase()}</dt><dd>{chance}</dd></div>;
            })}
          </dl>
          <p className="dialog-intro">A board of nine matching symbols is a jackpot.</p>
        </>
      )}
      {panel === "quests" && (
        <>
          <p className="dialog-intro">Fulfill a Fate Stone to claim its reward.</p>
          <div className="quest-list">
            {g.quests.map((q) => (
              <div className="quest-row" key={q.id}>
                <PixelSprite name="icon_scroll" />
                <div><strong>{q.text}</strong><small>{q.progress}/{q.target} / {q.reward}</small></div>
                <button className="pixel-button" disabled={q.claimed || q.progress < q.target} onClick={() => actions.claimQuest(q.id)}>{q.claimed ? "Claimed" : "Claim"}</button>
              </div>
            ))}
          </div>
          <div className="dialog-footer">
            <button className="pixel-button" disabled={g.phase !== "prepare" || g.spinning || g.blastUsed} onClick={armBlast}>Symbol blast</button>
            <span>{g.cores.length >= 5 ? "All cores found" : `Next Core in ${Math.max(0, g.coreCountdown - g.totalSpins)} spins`}</span>
          </div>
        </>
      )}
      {panel === "collection" && <Collection />}
      {panel === "stats" && (
        <>
          <dl className="run-stats">
            <div><dt>Gold</dt><dd>{g.gold}</dd></div><div><dt>Spins</dt><dd>{g.totalSpins}</dd></div>
            <div><dt>Essence</dt><dd>{g.essence}</dd></div><div><dt>Originite</dt><dd>{g.originite}</dd></div>
          </dl>
          <div className="battle-log" aria-label="Run history" tabIndex={0}>{g.log.map((entry, i) => <p key={`${i}-${entry}`}>{entry}</p>)}</div>
          <div className="dialog-footer"><button className="pixel-button gold-button" onClick={() => open("research")}>Research</button></div>
        </>
      )}
      {panel === "research" && (
        <>
          <p className="dialog-intro research-balance"><PixelSprite name="icon_originite" /> {g.originite} Originite / Applies to new runs</p>
          <div className="research-list">
            {RESEARCH.map((entry) => {
              const level = g.research[entry.id] ?? 0;
              return (
                <div className="quest-row" key={entry.id}>
                  <div><strong>{entry.name} <small>{level}/{entry.max}</small></strong><small>{entry.desc}</small></div>
                  <button className="pixel-button" disabled={level >= entry.max || g.originite < entry.cost} onClick={() => actions.buyResearch(entry.id)} aria-label={`Research ${entry.name}`}>
                    {level >= entry.max ? "Max" : `${entry.cost} OP`}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Dialog>
  );
}

export function ChoiceMenu({ g, actions }: { g: GameState; actions: Actions }) {
  if (g.promotion) {
    return (
      <Dialog title="Choose a Promotion" variant="choice-dialog">
        <div className="choice-row">
          {g.promotion.options.map((branch) => (
            <button className="parchment-option" key={branch.name} onClick={() => actions.chooseBranch(branch)}>
              <strong>{branch.name}</strong><PixelSprite name="icon_swords" scale={2} />
              <em>{branch.tag}</em><span>ATK x{branch.atk} / HP x{branch.hp}</span><small>{branch.perk}</small>
            </button>
          ))}
        </div>
      </Dialog>
    );
  }
  if (g.coreOffer) {
    return (
      <Dialog title="Choose a Core" variant="choice-dialog">
        <div className="choice-row">
          {g.coreOffer.map((core) => (
            <button className="parchment-option" key={core.id} onClick={() => actions.chooseCore(core)}>
              <strong>{core.name}</strong><PixelSprite name={core.icon} scale={2} />
              <em>Core</em><span>{core.desc}</span><small>{core.flavor}</small>
            </button>
          ))}
        </div>
      </Dialog>
    );
  }
  return null;
}

export function ResultMenu({ g, actions, stages }: { g: GameState; actions: Actions; stages: () => void }) {
  const won = g.phase === "clear";
  const stage = STAGES[g.stageIdx];
  const stageClear = won && g.wave === stage.waves;
  const reward = g.result?.originite ?? 0;
  return (
    <Dialog title={!won ? "Defeat" : stageClear ? "Stage Clear" : "Wave Clear"} variant="result-dialog">
      <PixelSprite name={won ? "icon_flag" : "icon_skull"} scale={2.5} />
      <p>{won ? `Wave ${g.wave} survived` : `The gate fell on Wave ${g.wave}`}</p>
      <div className="reward-line"><PixelSprite name="icon_originite" /> {won ? "+" : ""}{reward} Originite</div>
      <div className="result-actions">
        {won ? (
          <>
            <button className="pixel-button gold-button" onClick={actions.nextWave}>{stageClear ? "Play endless" : "Next wave"}</button>
            {stageClear && <button className="pixel-button" onClick={stages}>Select stage</button>}
          </>
        ) : (
          <>
            <button className="pixel-button gold-button" onClick={() => actions.startRun(g.stageIdx)}>Try again</button>
            <button className="pixel-button" onClick={stages}>Select stage</button>
          </>
        )}
      </div>
    </Dialog>
  );
}