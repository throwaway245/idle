import { CLASSES, CORES, DIFFICULTIES, FACTION_BONUS, FACTION_COLORS, FACTION_NAMES, IMPRINTS, ITEMS, RARITY_COLORS, RARITY_NAMES, TRAITS } from "@/game/data";
import type { Action, RunState } from "@/game/run";
import { nextSpecial, stageDef, waveKind } from "@/game/run";
import { isMuted, setMuted, sfx } from "@/game/sfx";
import type { Faction } from "@/game/types";
import { computeStats, factionLevels, nextPromotionLevel, powerScore } from "@/game/units";
import { cn } from "@/utils/cn";
import { useState } from "react";
import { PixelIcon, Sprite, Stat, Tag, Tooltip } from "./ui";

export function TopBar({ s, dispatch, onMenu }: { s: RunState; dispatch: (a: Action) => void; onMenu: () => void }) {
  const [muted, setM] = useState(isMuted());
  const stage = stageDef(s.stageId);
  const ns = nextSpecial(s);
  const kind = waveKind(s.wave, s.totalWaves);
  return (
    <div className="panel relative z-20 flex h-[56px] items-center gap-3 px-3">
      <div className="flex min-w-[220px] flex-col leading-none">
        <span className="font-pixel text-[9px]" style={{ color: stage.tint }}>
          {stage.name.toUpperCase()}
        </span>
        <span className="font-body mt-1 text-[13px] text-[#cbbfae]">
          {DIFFICULTIES[s.difficulty].name} · {s.totalWaves} waves
        </span>
      </div>

      <div className="inset flex items-center gap-2 px-3 py-1.5">
        <PixelIcon icon="coin" size={20} />
        <span className="font-pixel text-[13px] text-[#f3cf5a]">{s.gold}</span>
      </div>
      <div className="inset flex items-center gap-2 px-3 py-1.5">
        <PixelIcon icon="gem" size={20} />
        <span className="font-pixel text-[13px] text-[#d8b4fe]">{s.essence}</span>
        <span className="font-pixel text-[7px] text-[#9a8a7a]">ESSENCE</span>
      </div>
      <div className="inset flex items-center gap-1 px-3 py-1.5" title="Lives: lost on normal waves only">
        {Array.from({ length: Math.max(s.lives, 5) }).map((_, i) => (
          <PixelIcon key={i} icon="heart" size={18} className={i < s.lives ? "" : "opacity-20 grayscale"} />
        ))}
        {s.lives > 5 && <span className="font-pixel ml-1 text-[9px] text-[#ff8a8a]">x{s.lives}</span>}
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="inset flex items-center gap-3 px-3 py-1.5">
          <div className="flex flex-col leading-none">
            <span className="font-pixel text-[7px] text-[#9a8a7a]">WAVE</span>
            <span className="font-pixel text-[13px]" style={{ color: kind === "boss" ? "#ff5a5a" : kind === "judgment" ? "#c084fc" : "#fff3d6" }}>
              {s.wave}/{s.totalWaves}
            </span>
          </div>
          <div className="h-8 w-[2px] bg-[#3a2a3a]" />
          <div className="flex items-center gap-2">
            <PixelIcon icon={ns.kind === "boss" ? "skull" : "sword"} size={20} />
            <div className="flex flex-col leading-none">
              <span className="font-pixel text-[7px]" style={{ color: ns.kind === "boss" ? "#ff8a8a" : "#d8b4fe" }}>
                {ns.kind === "boss" ? "BOSS" : "JUDGMENT"}
              </span>
              <span className="font-body text-[13px] text-[#fff3d6]">{ns.inWaves === 0 ? "NOW!" : `in ${ns.inWaves} wave${ns.inWaves > 1 ? "s" : ""}`}</span>
            </div>
          </div>
        </div>
        <button
          className="btn btn-dark h-8 w-8 text-[10px]"
          onClick={() => {
            setMuted(!muted);
            setM(!muted);
          }}
          title="Toggle sound"
        >
          {muted ? "🔇" : "🔊"}
        </button>
        <button
          className="btn btn-dark h-8 px-3 text-[8px]"
          onClick={() => {
            sfx.click();
            if (s.phase === "battle") dispatch({ type: "TOGGLE_PAUSE" });
            onMenu();
          }}
        >
          MENU
        </button>
      </div>
    </div>
  );
}

export function BottomPanel({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  const unit = s.units.find((u) => u.uid === s.selectedUid);
  const ctx = { items: s.items, cores: s.cores, units: s.units };
  const fl = factionLevels(s.units);
  const rank = (u: typeof s.units[number]) => ["normal", "advanced", "rare", "prism"].indexOf(u.rarity) * 1000 + u.level;
  const feedCount = unit ? s.units.filter((u) => u.uid !== unit.uid && rank(u) <= rank(unit)).length : 0;
  const prep = s.phase === "prep";

  return (
    <div className="panel flex min-h-0 flex-1 items-stretch gap-2 p-2">
      {/* selected unit */}
      <div className="inset flex w-[440px] items-stretch gap-3 p-2">
        {unit ? (
          (() => {
            const cls = CLASSES[unit.classId];
            const st = computeStats(unit, ctx);
            const np = nextPromotionLevel(unit);
            return (
              <>
                <div className="flex w-[96px] flex-col items-center justify-center" style={{ background: `radial-gradient(circle at 50% 70%, ${RARITY_COLORS[unit.rarity]}33, transparent 70%)` }}>
                  <Sprite sprite={cls.sprite} pal={cls.palette} size={64} />
                  <Tag color={RARITY_COLORS[unit.rarity]} className="mt-1">
                    {RARITY_NAMES[unit.rarity].toUpperCase()}
                  </Tag>
                </div>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-baseline gap-2">
                    <span className="font-pixel text-[11px] text-[#fff3d6]">{cls.name.toUpperCase()}</span>
                    <span className="font-pixel text-[9px] text-[#ffd166]">LV {unit.level}</span>
                    <span className="font-pixel text-[7px]" style={{ color: FACTION_COLORS[cls.faction] }}>
                      {FACTION_NAMES[cls.faction].toUpperCase()}
                    </span>
                    <span className="font-pixel ml-auto text-[7px] text-[#9a8a7a]">PWR {powerScore(unit, ctx)}</span>
                  </div>
                  <div className="font-body text-[12px] leading-tight text-[#cbbfae]">
                    {cls.ability}
                    {np && (
                      <span className="ml-2 text-[#c084fc]">
                        Promotes at LV {np}
                        {unit.level >= np ? " — READY!" : ""}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 grid grid-cols-3 gap-x-4 gap-y-[2px]">
                    <Stat label="HP" value={st.hp} color="#7ee08a" />
                    <Stat label="ATK" value={st.atk} color="#ff9a6a" />
                    <Stat label="DEF" value={st.def} color="#9fd3ff" />
                    <Stat label="ASPD" value={st.aspd.toFixed(2)} />
                    <Stat label="RANGE" value={st.range} />
                    <Stat label="CRIT" value={`${Math.round(st.crit * 100)}%`} color="#ffd166" />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {unit.traits.map((t) => (
                      <Tooltip key={t} title={TRAITS[t].name} body={TRAITS[t].desc}>
                        <Tag color="#6b4a2b" className="text-[#fff3d6]">
                          {TRAITS[t].name}
                        </Tag>
                      </Tooltip>
                    ))}
                    {(Object.entries(unit.imprints) as [keyof typeof IMPRINTS, number][]).map(([k, lv]) => (
                      <Tooltip key={k} title={`${IMPRINTS[k].name} ${["I", "II", "III", "IV", "V"][lv - 1]}`} body={IMPRINTS[k].desc(lv)} color="#c084fc">
                        <Tag color="#5a2ca0" className="text-[#fff3d6]">
                          {IMPRINTS[k].name} {["I", "II", "III", "IV", "V"][lv - 1]}
                        </Tag>
                      </Tooltip>
                    ))}
                    <span className="font-body ml-auto text-[11px] text-[#9a8a7a]">
                      Kills {unit.kills} · Dmg {unit.damage}
                    </span>
                  </div>
                </div>
                <div className="flex w-[104px] flex-col justify-center gap-1.5">
                  <button
                    disabled={!prep || feedCount === 0}
                    className="btn btn-green h-9 flex-col gap-0 text-[7px]"
                    onClick={() => {
                      sfx.absorb();
                      dispatch({ type: "ABSORB_ALL", target: unit.uid });
                    }}
                    title="Feed all weaker units into this one"
                  >
                    <span>ABSORB</span>
                    <span>WEAKER ({feedCount})</span>
                  </button>
                  <button
                    disabled={!prep}
                    className="btn btn-dark h-8 text-[7px]"
                    onClick={() => {
                      sfx.coin();
                      dispatch({ type: "DISMISS", uid: unit.uid });
                    }}
                  >
                    DISMISS +{20 * unit.level}G
                  </button>
                </div>
              </>
            );
          })()
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="font-pixel text-[9px] text-[#9a8a7a]">NO UNIT SELECTED</div>
            <div className="font-body mt-2 max-w-[360px] text-[13px] leading-tight text-[#cbbfae]">Click a unit on the field to inspect it. Drag units to arrange your formation, or drop one onto another to absorb it (+levels, +imprint).</div>
          </div>
        )}
      </div>

      {/* synergies */}
      <div className="inset flex w-[124px] flex-col p-2">
        <div className="font-pixel mb-1 text-[7px] text-[#f3cf5a]">FACTIONS</div>
        <div className="flex flex-col gap-[3px]">
          {(Object.keys(FACTION_NAMES) as Faction[]).map((f) => {
            const lvl = fl[f];
            const count = new Set(s.units.filter((u) => CLASSES[u.classId].faction === f && (CLASSES[u.classId].tier >= 2 || u.rarity === "prism")).map((u) => u.classId)).size;
            return (
              <Tooltip key={f} title={FACTION_NAMES[f]} body={`${FACTION_BONUS[f]}. Count distinct promoted classes: 2 / 3 / 4 for tiers.`} color={FACTION_COLORS[f]} className="block">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5" style={{ background: lvl > 0 ? FACTION_COLORS[f] : "#2a1e2a", boxShadow: "0 0 0 1px #0b0810" }} />
                  <span className="font-pixel text-[7px]" style={{ color: lvl > 0 ? FACTION_COLORS[f] : "#6a5a5a" }}>
                    {FACTION_NAMES[f].toUpperCase()}
                  </span>
                  <span className="font-body ml-auto text-[11px] text-[#cbbfae]">
                    {count}
                    {lvl > 0 ? ` ★${lvl}` : ""}
                  </span>
                </div>
              </Tooltip>
            );
          })}
        </div>
      </div>

      {/* cores & items */}
      <div className="inset flex flex-1 flex-col p-2">
        <div className="flex items-center justify-between">
          <div className="font-pixel text-[7px] text-[#c084fc]">CORES ({s.cores.length})</div>
          <div className="font-pixel text-[7px] text-[#4ec46a]">ITEMS ({s.items.length})</div>
        </div>
        <div className="mt-1 flex min-h-0 flex-1 flex-col gap-1 overflow-hidden">
          <div className="flex flex-wrap content-start gap-1">
            {s.cores.length === 0 && <span className="font-body text-[11px] text-[#6a5a5a]">Every 5 spins offers a Core.</span>}
            {s.cores.map((c) => (
              <Tooltip key={c} title={CORES[c].name} body={CORES[c].desc} color="#c084fc">
                <div className="flex h-8 w-8 items-center justify-center bg-[#2a1a3a]" style={{ boxShadow: "0 0 0 1px #0b0810, inset 0 0 0 1px #5a2ca0" }}>
                  <PixelIcon icon={CORES[c].icon} size={22} />
                </div>
              </Tooltip>
            ))}
          </div>
          <div className="h-[2px] w-full bg-[#2a1e2a]" />
          <div className="flex flex-wrap content-start gap-1">
            {s.items.length === 0 && <span className="font-body text-[11px] text-[#6a5a5a]">Buy items with Essence.</span>}
            {s.items.map((i) => (
              <Tooltip key={i} title={ITEMS[i].name} body={ITEMS[i].desc} color="#4ec46a">
                <div className="flex h-8 w-8 items-center justify-center bg-[#1a2a1a]" style={{ boxShadow: "0 0 0 1px #0b0810, inset 0 0 0 1px #246b2f" }}>
                  <PixelIcon icon={ITEMS[i].icon} size={22} />
                </div>
              </Tooltip>
            ))}
          </div>
        </div>
      </div>

      {/* shop */}
      <button
        disabled={!prep}
        onClick={() => {
          sfx.click();
          dispatch({ type: "TOGGLE_SHOP" });
        }}
        className={cn("btn btn-purple relative w-[104px] flex-col gap-1 text-[9px]")}
      >
        <PixelIcon icon="bag" size={34} />
        <span>SHOP</span>
        <span className="text-[7px] opacity-80">RESTOCK IN {s.restockIn}</span>
        {s.shop.length > 0 && s.essence >= Math.min(...s.shop.map((i) => Math.max(1, ITEMS[i].cost - (s.cores.includes("thrift") ? 1 : 0)))) && <span className="absolute -right-1 -top-1 h-3 w-3 bg-[#4ec46a]" style={{ boxShadow: "0 0 0 2px #0b0810" }} />}
      </button>
    </div>
  );
}
