import { useEffect, useRef, useState } from "react";
import titleSplash from "../assets/title-splash.png";
import {
  CLASSES,
  RESEARCH,
  RARITIES,
  STAGES,
  waveLabel,
  type Branch,
  type CoreDef,
  type ItemDef,
} from "../game/data";
import type { Actions, GameState, Unit } from "../game/engine";
import { PixelSprite } from "./PixelArt";

/* ============================ TOP BAR ============================ */

export function TopBar({ g, actions }: { g: GameState; actions: Actions }) {
  const wl = waveLabel(g.wave);
  return (
    <div className="flex flex-wrap items-stretch gap-2">
      <div className="plate flex min-w-[210px] flex-1 items-center gap-3 px-3 py-2">
        <div>
          <div className="font-pixel text-[15px] leading-none text-gold t-shadow-lg">SLOTBOUND</div>
          <div className="label mt-1 text-[7px] text-sand">SPIN · SUMMON · SURVIVE</div>
        </div>
      </div>

      <div className="plate flex items-center gap-3 px-3 py-2">
        <div>
          <div className="label text-[7px] text-sand">{STAGES[g.stageIdx].sub}</div>
          <div className="font-pixel text-[10px] text-parch t-shadow">{STAGES[g.stageIdx].name}</div>
        </div>
        <div
          className="border-2 border-ink px-2 py-1"
          style={{
            background: wl.kind === "normal" ? "#4A3B33" : "#B23A2E",
          }}
        >
          <div className="font-pixel text-[10px] text-parch t-shadow">
            {wl.kind === "normal" ? `WAVE ${g.wave}` : wl.text}
          </div>
        </div>
      </div>

      <div className="plate flex items-center gap-4 px-3 py-2">
        <Res icon="icon_coin" label="GOLD" value={g.gold} color="#F2B33D" />
        <Res icon="icon_gem" label="ESSENCE" value={g.essence} color="#6FC7D8" />
        <Res icon="icon_star" label="ORIGINITE" value={g.originite} color="#F2E4C9" />
      </div>

      <div className="plate flex min-w-[190px] flex-col justify-center px-3 py-2">
        <div className="label flex justify-between text-[7px] text-sand">
          <span>GATE</span>
          <span>
            {Math.ceil(g.baseHp)} / {g.baseMax}
          </span>
        </div>
        <div className="mt-1 h-[10px] w-full border-2 border-ink bg-ink">
          <div
            className="h-full"
            style={{
              width: `${Math.max(0, (g.baseHp / g.baseMax) * 100)}%`,
              background: g.baseHp / g.baseMax > 0.35 ? "#B23A2E" : "#E2705C",
              transition: "width 180ms steps(6)",
            }}
          />
        </div>
      </div>

      <button className="btn px-3 py-2 font-pixel text-[8px]" onClick={actions.openResearch}>
        RESEARCH
      </button>
    </div>
  );
}

function Res({ icon, label, value, color }: { icon: string; label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <PixelSprite name={icon} scale={2} />
      <div>
        <div className="label text-[7px] text-sand">{label}</div>
        <div className="font-pixel text-[11px] t-shadow" style={{ color }}>
          {Math.floor(value).toLocaleString()}
        </div>
      </div>
    </div>
  );
}

/* ============================ ARMY ============================ */

export function ArmyPanel({ g, actions }: { g: GameState; actions: Actions }) {
  const [holding, setHolding] = useState(false);
  const holdRef = useRef<number | null>(null);
  const selected = g.units.find((u) => u.id === g.selected) ?? null;

  useEffect(() => {
    if (!holding) {
      if (holdRef.current) window.clearInterval(holdRef.current);
      holdRef.current = null;
      return;
    }
    holdRef.current = window.setInterval(() => {
      const s = g.units.find((u) => u.id === g.selected);
      if (!s) return;
      const fodder = g.units
        .filter((u) => u.id !== s.id && !u.pinned)
        .sort((a, b) => RARITIES[a.rarity].mul - RARITIES[b.rarity].mul)[0];
      if (!fodder) {
        setHolding(false);
        return;
      }
      actions.absorb(s.id, fodder.id);
    }, 220);
    return () => {
      if (holdRef.current) window.clearInterval(holdRef.current);
    };
  }, [holding, g, actions]);

  return (
    <div className="plate flex flex-col gap-2 p-2">
      <div className="flex items-center justify-between">
        <div className="label text-[8px] text-sand">
          ARMY <span className="text-parch">{g.units.length}</span>
          <span className="text-sand"> / {g.armyMax}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="label text-[7px] text-sand">
            {selected ? `CARRY: ${CLASSES[selected.cls].name.toUpperCase()} · ABSORB LV ${selected.absorb}` : "SELECT A UNIT TO CARRY"}
          </div>
          <button
            className="btn btn-red px-3 py-1 font-pixel text-[8px]"
            disabled={!selected || g.units.length < 2}
            onPointerDown={() => setHolding(true)}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            onContextMenu={(e) => {
              e.preventDefault();
              if (selected) actions.absorbAll(selected.id);
            }}
          >
            HOLD TO ABSORB
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {g.units.filter((u) => u.alive).length === 0 && (
          <div className="flex w-full items-center gap-3 px-2 py-3">
            <PixelSprite name="icon_scroll" scale={2} style={{ opacity: 0.5 }} />
            <div>
              <div className="font-pixel text-[9px] text-sand">NO UNITS ON THE FIELD</div>
              <div className="label mt-1 text-[9px] text-stone-lt">
                Match three symbols on any of the 8 paylines to summon a unit.
              </div>
            </div>
          </div>
        )}
        {g.units
          .filter((u) => u.alive)
          .map((u) => (
            <UnitCard key={u.id} u={u} g={g} actions={actions} selected={u.id === g.selected} />
          ))}
      </div>
    </div>
  );
}

function UnitCard({ u, g, actions, selected }: { u: Unit; g: GameState; actions: Actions; selected: boolean }) {
  const def = CLASSES[u.cls];
  const rar = RARITIES[u.rarity];
  const canFeed = selected && g.units.length > 1;
  return (
    <div
      className="relative flex w-[132px] cursor-pointer flex-col gap-1 border-2 p-2"
      style={{
        borderColor: selected ? "#F2B33D" : "#14100E",
        background: selected ? "#3A2F2A" : "#2B2320",
        boxShadow: selected
          ? "inset 0 0 0 2px rgba(242,179,61,0.35)"
          : "inset 2px 2px 0 0 rgba(242,228,201,0.1), inset -2px -2px 0 0 rgba(0,0,0,0.42)",
      }}
      onClick={() => actions.select(selected ? null : u.id)}
    >
      <div className="flex items-start gap-2">
        <div
          className="flex h-[34px] w-[28px] items-end justify-center border-2 border-ink"
          style={{ background: "#221B17" }}
        >
          <PixelSprite name={def.unit} scale={1.4} style={{ marginBottom: -2 }} />
        </div>
        <div className="min-w-0">
          <div className="truncate font-pixel text-[8px]" style={{ color: rar.color }}>
            {u.branch ? u.branch.name.toUpperCase() : def.name.toUpperCase()}
          </div>
          <div className="label text-[7px] text-sand">{rar.name}</div>
          <div className="mt-1 flex gap-[2px]">
            {Array.from({ length: u.stars }).map((_, i) => (
              <PixelSprite key={i} name="icon_star" scale={0.9} />
            ))}
          </div>
        </div>
      </div>

      <div className="h-[7px] w-full border-2 border-ink bg-ink">
        <div
          className="h-full"
          style={{ width: `${(u.hp / u.maxHp) * 100}%`, background: "#4E9E6A", transition: "width 160ms steps(5)" }}
        />
      </div>
      <div className="h-[5px] w-full border-2 border-ink bg-ink">
        <div
          className="h-full"
          style={{ width: `${Math.min(100, ((u.absorb % 5) / 5) * 100)}%`, background: "#F2B33D" }}
        />
      </div>
      <div className="label flex justify-between text-[7px] text-stone-lt">
        <span>ATK {Math.round(u.atk)}</span>
        <span>ABS {u.absorb}</span>
      </div>

      {canFeed && (
        <button
          className="btn mt-1 py-1 font-pixel text-[7px]"
          onClick={(e) => {
            e.stopPropagation();
            const fodder = g.units
              .filter((x) => x.id !== u.id && !x.pinned)
              .sort((a, b) => RARITIES[a.rarity].mul - RARITIES[b.rarity].mul)[0];
            if (fodder) actions.absorb(u.id, fodder.id);
          }}
        >
          FEED LOWEST
        </button>
      )}
    </div>
  );
}

/* ============================ LOG ============================ */

export function LogBar({ g }: { g: GameState }) {
  return (
    <div className="plate-in flex items-center gap-3 px-3 py-2">
      <div className="label shrink-0 text-[7px] text-gold">RUN LOG</div>
      <div className="flex min-w-0 flex-1 gap-4 overflow-hidden">
        {g.log.slice(0, 3).map((l, i) => (
          <div
            key={`${l}-${i}`}
            className="label truncate text-[8px]"
            style={{ color: i === 0 ? "#F2E4C9" : "#6B5546" }}
          >
            {l}
          </div>
        ))}
        {g.log.length === 0 && <div className="label text-[8px] text-stone-lt">The reels are quiet.</div>}
      </div>
    </div>
  );
}

/* ============================ MODAL SHELL ============================ */

function Modal({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/72 p-4">
      <div
        className={`plate pop max-h-full w-full overflow-auto p-5 ${wide ? "max-w-[860px]" : "max-w-[560px]"}`}
        style={{ background: "#2B2320" }}
      >
        {children}
      </div>
    </div>
  );
}

function ModalTitle({ children, color = "#F2B33D" }: { children: React.ReactNode; color?: string }) {
  return (
    <div className="mb-4 border-b-2 border-ink pb-3">
      <div className="font-pixel text-[16px] t-shadow-lg" style={{ color }}>
        {children}
      </div>
    </div>
  );
}

/* ============================ TITLE ============================ */

export function TitleScreen({ g, actions }: { g: GameState; actions: Actions }) {
  const [stage, setStage] = useState(0);
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ink">
      <img
        src={titleSplash}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{ imageRendering: "pixelated", opacity: 0.62, filter: "saturate(0.85) contrast(1.1)" }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(12,10,9,0.92) 0%, rgba(12,10,9,0.25) 34%, rgba(12,10,9,0.86) 76%, #0c0a09 100%)",
        }}
      />
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <div className="label text-[9px] tracking-[0.5em] text-crimson-lt">OPTIMA ARCH PRESENTS</div>
        <h1
          className="mt-3 font-pixel leading-[1.1]"
          style={{
            fontSize: "clamp(28px, 7vw, 74px)",
            color: "#F2B33D",
            textShadow: "4px 4px 0 #7A241C, 8px 8px 0 #14100E",
          }}
        >
          SLOTBOUND
        </h1>
        <div className="label mt-3 text-[10px] tracking-[0.32em] text-parch">
          A ROGUELITE WHERE THE REELS RAISE YOUR ARMY
        </div>

        <div className="mt-8 flex w-full max-w-[720px] flex-wrap justify-center gap-2">
          {STAGES.map((s, i) => (
            <button
              key={s.id}
              className="btn flex-1 px-3 py-3 text-left"
              style={{
                background: stage === i ? "#B23A2E" : "#2B2320",
                minWidth: 150,
              }}
              onClick={() => setStage(i)}
            >
              <div className="font-pixel text-[9px] text-parch">{s.name}</div>
              <div className="label mt-1 text-[7px]" style={{ color: stage === i ? "#F2E4C9" : "#6B5546" }}>
                {s.sub}
              </div>
            </button>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            className="btn btn-gold px-8 py-4 font-pixel text-[15px]"
            onClick={() => actions.startRun(stage)}
          >
            PULL THE LEVER
          </button>
          <button className="btn px-5 py-4 font-pixel text-[10px]" onClick={actions.openResearch}>
            RESEARCH · {g.originite} ◆
          </button>
        </div>

        <div className="mt-10 max-w-[680px] border-2 border-ink bg-black/55 px-5 py-4 text-left">
          <div className="label text-[10px] leading-[2.1] text-sand">
            <span className="text-gold">8 PAYLINES</span> · THREE MATCHING SYMBOLS SUMMON THAT CLASS.
            <br />
            <span className="text-gold">6 SPINS A WAVE</span> · 100 GOLD, +50 EACH. UNUSED SPINS ARE LOST.
            <br />
            <span className="text-gold">JUDGEMENT</span> EVERY 5TH WAVE · <span className="text-gold">BOSS</span>{" "}
            EVERY 10TH. LOSING EITHER ENDS THE RUN.
            <br />
            <span className="text-gold">ABSORB</span> FEEDS WEAK UNITS INTO A CARRY. ABSORB LV 5 PROMOTES.
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================ RESEARCH ============================ */

export function ResearchScreen({ g, actions }: { g: GameState; actions: Actions }) {
  return (
    <Modal wide>
      <ModalTitle>RESEARCH</ModalTitle>
      <div className="label mb-4 text-[9px] text-sand">
        ORIGINITE <span className="text-ice">{g.originite}</span> · EARNED FROM EVERY WAVE CLEARED
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {RESEARCH.map((r) => {
          const lvl = g.research[r.id] ?? 0;
          const maxed = lvl >= r.max;
          const cost = r.cost * (lvl + 1);
          return (
            <div key={r.id} className="plate-in flex items-center gap-3 p-3">
              <div className="flex-1">
                <div className="font-pixel text-[9px] text-parch">{r.name.toUpperCase()}</div>
                <div className="label mt-1 text-[9px] text-stone-lt">{r.desc}</div>
                <div className="mt-2 flex gap-1">
                  {Array.from({ length: r.max }).map((_, i) => (
                    <div
                      key={i}
                      className="h-[8px] w-[22px] border-2 border-ink"
                      style={{ background: i < lvl ? "#F2B33D" : "#241C19" }}
                    />
                  ))}
                </div>
              </div>
              <button
                className="btn px-3 py-2 font-pixel text-[8px]"
                disabled={maxed || g.originite < cost}
                onClick={() => actions.buyResearch(r.id, cost)}
              >
                {maxed ? "MAX" : `${cost} ◆`}
              </button>
            </div>
          );
        })}
      </div>
      <button className="btn mt-5 w-full py-3 font-pixel text-[10px]" onClick={actions.goTitle}>
        BACK
      </button>
    </Modal>
  );
}

/* ============================ CORE OFFER ============================ */

export function CoreOffer({ g, actions }: { g: GameState; actions: Actions }) {
  if (!g.coreOffer) return null;
  return (
    <Modal wide>
      <ModalTitle>CHOOSE A CORE</ModalTitle>
      <div className="label mb-4 text-[9px] text-sand">
        CORES BEND THE RULES OF THE MACHINE ITSELF. YOU MAY HOLD FIVE.
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {g.coreOffer.map((c: CoreDef) => (
          <button
            key={c.id}
            className="plate flex flex-col items-center gap-3 p-4 text-center"
            style={{ cursor: "pointer" }}
            onClick={() => actions.chooseCore(c)}
          >
            <PixelSprite name={c.icon} scale={3} />
            <div className="font-pixel text-[10px] text-gold">{c.name.toUpperCase()}</div>
            <div className="label text-[9px] leading-[1.9] text-parch">{c.desc}</div>
            <div className="label mt-auto text-[9px] italic text-stone-lt">{c.flavor}</div>
          </button>
        ))}
      </div>
    </Modal>
  );
}

/* ============================ PROMOTION ============================ */

export function Promotion({ g, actions }: { g: GameState; actions: Actions }) {
  if (!g.promotion) return null;
  const u = g.units.find((x) => x.id === g.promotion!.unitId);
  const def = u ? CLASSES[u.cls] : null;
  return (
    <Modal wide>
      <ModalTitle color="#E2705C">PROMOTION</ModalTitle>
      <div className="label mb-4 text-[9px] text-sand">
        {def ? `${def.name.toUpperCase()} REACHED ABSORB LV ${u!.absorb}. CHOOSE A PATH.` : ""}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {g.promotion.options.map((b: Branch) => (
          <button
            key={b.name}
            className="plate flex flex-col items-start gap-3 p-5 text-left"
            style={{ cursor: "pointer", borderColor: b.color }}
            onClick={() => actions.chooseBranch(b)}
          >
            <div className="flex w-full items-center gap-3">
              {def && <PixelSprite name={def.unit} scale={2.2} />}
              <div>
                <div className="font-pixel text-[12px]" style={{ color: b.color }}>
                  {b.name.toUpperCase()}
                </div>
                <div className="label text-[8px] text-sand">{b.tag}</div>
              </div>
            </div>
            <div className="label text-[8px] leading-[2] text-parch">{b.perk}</div>
            <div className="label flex gap-4 text-[8px] text-gold">
              <span>ATK ×{b.atk.toFixed(2)}</span>
              <span>HP ×{b.hp.toFixed(2)}</span>
              <span>RNG {b.range}</span>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
}

/* ============================ WAVE CLEAR ============================ */

export function WaveClear({ g, actions }: { g: GameState; actions: Actions }) {
  return (
    <Modal wide>
      <ModalTitle>WAVE {g.wave} CLEARED</ModalTitle>
      <div className="label mb-4 flex flex-wrap gap-4 text-[9px] text-sand">
        <span className="text-gold">+{400 + g.wave * 30} GOLD</span>
        <span className="text-ice">+{40 + g.wave * 6} ESSENCE</span>
        <span className="text-parch">+{8 + g.wave} ORIGINITE</span>
      </div>

      <div className="label mb-2 text-[9px] text-gold">FIELD SHOP · SPEND ESSENCE</div>
      <div className="grid gap-2 sm:grid-cols-3">
        {g.itemPool.map((it: ItemDef) => (
          <div key={it.id} className="plate-in flex flex-col gap-2 p-3">
            <div className="flex items-center gap-2">
              <PixelSprite name={it.icon} scale={2} />
              <div className="font-pixel text-[9px] text-parch">{it.name.toUpperCase()}</div>
            </div>
            <div className="label text-[9px] leading-[1.9] text-stone-lt">{it.desc}</div>
            <button
              className="btn btn-gold mt-auto py-2 font-pixel text-[8px]"
              disabled={g.essence < it.cost}
              onClick={() => actions.buyItem(it)}
            >
              {it.cost} ◆
            </button>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn px-4 py-2 font-pixel text-[9px]" onClick={actions.rerollShop} disabled={g.gold < 60}>
          REROLL · 60 G
        </button>
        <div className="label text-[8px] text-sand">KEY R</div>
        <div className="flex-1" />
        <button className="btn btn-red px-6 py-3 font-pixel text-[11px]" onClick={actions.nextWave}>
          NEXT WAVE →
        </button>
      </div>

      {g.cores.length > 0 && (
        <div className="mt-5">
          <div className="label mb-2 text-[9px] text-gold">INSTALLED CORES</div>
          <div className="flex flex-wrap gap-2">
            {g.cores.map((c) => (
              <div key={c.id} className="plate-in flex items-center gap-2 px-3 py-2">
                <PixelSprite name={c.icon} scale={1.6} />
                <div className="label text-[8px] text-parch">{c.name.toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ============================ DEFEAT ============================ */

export function Defeat({ g, actions }: { g: GameState; actions: Actions }) {
  return (
    <Modal>
      <ModalTitle color="#E2705C">{g.baseHp <= 0 ? "THE GATE HAS FALLEN" : "RUN ENDED"}</ModalTitle>
      <div className="label space-y-2 text-[9px] text-sand">
        <div>
          REACHED <span className="text-parch">WAVE {g.wave}</span> OF {STAGES[g.stageIdx].name}
        </div>
        <div>
          TOTAL SPINS <span className="text-parch">{g.totalSpins}</span> · UNITS SUMMONED{" "}
          <span className="text-parch">{g.units.length}</span>
        </div>
        <div>
          ORIGINITE EARNED <span className="text-ice">{g.runOriginite}</span>
        </div>
      </div>
      <div className="mt-5 flex gap-2">
        <button className="btn btn-gold flex-1 py-3 font-pixel text-[10px]" onClick={() => actions.startRun(g.stageIdx)}>
          RETRY STAGE
        </button>
        <button className="btn flex-1 py-3 font-pixel text-[10px]" onClick={actions.goTitle}>
          TITLE
        </button>
      </div>
    </Modal>
  );
}

/* ============================ QUESTS (FATE STONES) ============================ */

export function FateStones({ g, actions }: { g: GameState; actions: Actions }) {
  return (
    <div className="plate flex flex-col gap-2 p-3">
      <div className="flex items-center gap-2">
        <PixelSprite name="icon_scroll" scale={1.8} />
        <div className="label text-[8px] text-gold">FATE STONES</div>
      </div>
      {g.quests.map((q) => {
        const done = q.progress >= q.target;
        return (
          <div key={q.id} className="plate-in flex items-center gap-3 px-2 py-2">
            <div className="flex-1">
              <div className="label text-[8px]" style={{ color: q.claimed ? "#6B5546" : "#F2E4C9" }}>
                {q.text}
              </div>
              <div className="mt-1 h-[6px] w-full border-2 border-ink bg-ink">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.min(100, (q.progress / q.target) * 100)}%`,
                    background: done ? "#F2B33D" : "#4E9E6A",
                  }}
                />
              </div>
            </div>
            <button
              className="btn px-2 py-1 font-pixel text-[7px]"
              disabled={!done || q.claimed}
              onClick={() => actions.claimQuest(q.id)}
            >
              {q.claimed ? "DONE" : q.reward}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ============================ LOADOUT STRIP ============================ */

export function LoadoutStrip({ g }: { g: GameState }) {
  return (
    <div className="plate flex flex-wrap items-center gap-2 p-2">
      <div className="label px-1 text-[8px] text-gold">LOADOUT</div>
      {g.items.length === 0 && g.cores.length === 0 && (
        <div className="label text-[9px] text-stone-lt">
          Nothing equipped — the field shop opens after every wave, and a core is offered every ten spins.
        </div>
      )}
      {g.items.map((it, i) => (
        <div
          key={`${it.id}-${i}`}
          className="plate-in flex items-center gap-2 px-2 py-1"
          title={it.desc}
          style={{ cursor: "help" }}
        >
          <PixelSprite name={it.icon} scale={1.5} />
          <div className="label text-[8px] text-parch">{it.name.toUpperCase()}</div>
        </div>
      ))}
      {g.cores.map((c) => (
        <div
          key={c.id}
          className="flex items-center gap-2 border-2 px-2 py-1"
          style={{ borderColor: "#8A5F1B", background: "#241C19", cursor: "help" }}
          title={c.desc}
        >
          <PixelSprite name={c.icon} scale={1.5} />
          <div className="label text-[8px] text-gold">{c.name.toUpperCase()}</div>
        </div>
      ))}
    </div>
  );
}

/* ============================ BATTLE BANNER ============================ */

export function Banner({ g }: { g: GameState }) {
  const b = g.world.banner;
  if (!b) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center">
      <div
        className="pop font-pixel t-shadow-lg"
        style={{ fontSize: "clamp(18px,4.4vw,46px)", color: b.color, textAlign: "center" }}
      >
        {b.text}
      </div>
      <div className="label mt-2 text-[10px] tracking-[0.35em] text-parch t-shadow">{b.sub}</div>
    </div>
  );
}
