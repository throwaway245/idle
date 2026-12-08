import { useState } from "react";
import menuArt from "@/assets/menu_art.jpg";
import { CLASSES, DIFFICULTIES, ENEMIES, STAGES, SYMBOLS, SYMBOL_TO_CLASS, UPGRADES } from "@/game/data";
import { canBuyUpgrade, stageUnlocked } from "@/game/run";
import { sfx } from "@/game/sfx";
import { SYMBOL_SPRITE } from "@/game/sprites";
import type { Difficulty, MetaState } from "@/game/types";
import { cn } from "@/utils/cn";
import { PixelIcon, Sprite, Tag } from "./ui";

export function Backdrop({ children, dim = 0.55 }: { children: React.ReactNode; dim?: number }) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img src={menuArt} alt="" className="pixelated absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(10,7,12,${dim * 0.6}) 0%, rgba(10,7,12,${dim}) 60%, rgba(10,7,12,${Math.min(1, dim + 0.3)}) 100%)` }} />
      <div className="relative h-full w-full">{children}</div>
    </div>
  );
}

export function MainMenu({ meta, onPlay, onUpgrades, onHelp }: { meta: MetaState; onPlay: () => void; onUpgrades: () => void; onHelp: () => void }) {
  return (
    <Backdrop dim={0.35}>
      <div className="flex h-full flex-col items-center justify-between py-10">
        <div className="text-center">
          <div className="font-pixel text-outline text-[14px] tracking-[0.4em] text-[#d8b4fe]">SPIN · SUMMON · SURVIVE</div>
          <div className="font-pixel shimmer mt-4 text-[64px] leading-none" style={{ filter: "drop-shadow(4px 4px 0 #0b0810) drop-shadow(0 0 18px rgba(243,207,90,0.5))" }}>
            REELSWORN
          </div>
          <div className="font-body text-outline mt-3 text-[18px] text-[#fff3d6]">A slot-machine roguelite auto-battler</div>
        </div>
        <div className="flex w-[360px] flex-col gap-3">
          <button className="btn btn-gold h-14 text-[14px]" onClick={onPlay}>
            ▶ PLAY
          </button>
          <button className="btn btn-purple h-12 text-[11px]" onClick={onUpgrades}>
            UPGRADE SANCTUM
            <span className="ml-2 flex items-center gap-1 text-[9px] opacity-90">
              <PixelIcon icon="gem" size={14} pal={{ P: "#e9d5ff", W: "#ffffff", D: "#9d4edd" }} /> {meta.originite}
            </span>
          </button>
          <button className="btn h-12 text-[11px]" onClick={onHelp}>
            HOW TO PLAY
          </button>
        </div>
        <div className="font-body text-outline text-[13px] text-[#cbbfae]">
          Runs: {meta.totalRuns} · Stages cleared: {Object.keys(meta.clears).length} · Original pixel art &amp; design
        </div>
      </div>
    </Backdrop>
  );
}

export function StageSelect({ meta, onStart, onBack }: { meta: MetaState; onStart: (stage: string, diff: Difficulty) => void; onBack: () => void }) {
  const [sel, setSel] = useState(0);
  const stage = STAGES[sel];
  return (
    <Backdrop dim={0.75}>
      <div className="flex h-full flex-col p-8">
        <div className="flex items-center justify-between">
          <button className="btn btn-dark h-9 px-4 text-[8px]" onClick={onBack}>
            ◀ BACK
          </button>
          <div className="font-pixel text-outline text-[18px] text-[#f3cf5a]">CAMPAIGN</div>
          <div className="w-[90px]" />
        </div>
        <div className="mt-6 grid flex-1 grid-cols-[1fr_1.4fr] gap-6">
          <div className="flex flex-col gap-3">
            {STAGES.map((st, i) => {
              const unlocked = stageUnlocked(meta, i, "easy");
              return (
                <button
                  key={st.id}
                  disabled={!unlocked}
                  onClick={() => {
                    sfx.click();
                    setSel(i);
                  }}
                  className={cn("panel flex items-center gap-4 p-4 text-left transition-transform hover:-translate-y-0.5 disabled:opacity-50", sel === i && "panel-gold")}
                >
                  <div className="flex h-16 w-16 items-end justify-center bg-[#120c14]" style={{ boxShadow: `0 0 0 2px ${st.tint}` }}>
                    <Sprite sprite={ENEMIES[st.boss].sprite} pal={ENEMIES[st.boss].palette} size={56} flip />
                  </div>
                  <div className="flex-1">
                    <div className="font-pixel text-[10px]" style={{ color: st.tint }}>
                      {i + 1}. {st.name.toUpperCase()}
                    </div>
                    <div className="font-body mt-1 text-[13px] text-[#cbbfae]">{unlocked ? st.subtitle : "Clear the previous stage to unlock"}</div>
                    <div className="mt-1 flex gap-1">
                      {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
                        <Tag key={d} color={meta.clears[`${st.id}:${d}`] ? DIFFICULTIES[d].color : "#2a1e2a"} className={meta.clears[`${st.id}:${d}`] ? "" : "text-[#6a5a5a]"}>
                          {DIFFICULTIES[d].name.toUpperCase()}
                        </Tag>
                      ))}
                    </div>
                  </div>
                  {!unlocked && <span className="font-pixel text-[16px]">🔒</span>}
                </button>
              );
            })}
          </div>
          <div className="panel flex flex-col p-5">
            <div className="font-pixel text-[14px]" style={{ color: stage.tint }}>
              {stage.name.toUpperCase()}
            </div>
            <div className="font-body mt-1 text-[14px] text-[#cbbfae]">{stage.subtitle}</div>
            <div className="mt-4 font-pixel text-[8px] text-[#9a8a7a]">ENEMIES</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {[...stage.enemies, stage.elite, stage.boss].map((e) => {
                const d = ENEMIES[e];
                return (
                  <div key={e} className="inset flex w-[118px] flex-col items-center p-2">
                    <div className="flex h-14 items-end">
                      <Sprite sprite={d.sprite} pal={d.palette} size={Math.min(56, 36 * d.scale)} flip />
                    </div>
                    <div className="font-pixel mt-1 text-center text-[6px] leading-tight" style={{ color: d.boss ? "#ff6b6b" : d.elite ? "#c084fc" : "#fff3d6" }}>
                      {d.name.toUpperCase()}
                    </div>
                    <div className="font-body text-[10px] text-[#9a8a7a]">{d.boss ? "BOSS" : d.elite ? "JUDGMENT ELITE" : d.role.toUpperCase()}</div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 font-pixel text-[8px] text-[#9a8a7a]">DIFFICULTY</div>
            <div className="mt-2 grid grid-cols-3 gap-3">
              {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => {
                const def = DIFFICULTIES[d];
                const ok = stageUnlocked(meta, sel, d);
                const best = meta.bestWave[`${stage.id}:${d}`] ?? 0;
                return (
                  <button
                    key={d}
                    disabled={!ok}
                    onClick={() => {
                      sfx.battle();
                      onStart(stage.id, d);
                    }}
                    className="panel flex flex-col items-center p-3 transition-transform hover:-translate-y-1 disabled:opacity-40"
                    style={{ boxShadow: `0 0 0 2px #0b0810, inset 0 0 0 2px ${def.color}, 0 6px 0 0 #0b0810` }}
                  >
                    <div className="font-pixel text-[11px]" style={{ color: def.color }}>
                      {def.name.toUpperCase()}
                    </div>
                    <div className="font-body mt-1 text-[13px] text-[#cbbfae]">{def.waves} waves</div>
                    <div className="font-body text-[12px] text-[#9a8a7a]">Enemy power x{def.mult.toFixed(1)}</div>
                    <div className="font-body mt-1 text-[11px] text-[#7ee08a]">{meta.clears[`${stage.id}:${d}`] ? "CLEARED" : ok ? `Best: wave ${best}` : d === "normal" ? "Clear Easy" : "Clear Normal"}</div>
                  </button>
                );
              })}
            </div>
            <div className="font-body mt-auto text-[12px] leading-tight text-[#9a8a7a]">Wave 5, 10, 15… are Judgment waves and the last wave is a Boss. Losing one of those ends the run immediately, no matter how many lives you have.</div>
          </div>
        </div>
      </div>
    </Backdrop>
  );
}

export function Upgrades({ meta, onBuy, onBack }: { meta: MetaState; onBuy: (id: string) => void; onBack: () => void }) {
  return (
    <Backdrop dim={0.8}>
      <div className="flex h-full flex-col p-8">
        <div className="flex items-center justify-between">
          <button className="btn btn-dark h-9 px-4 text-[8px]" onClick={onBack}>
            ◀ BACK
          </button>
          <div className="font-pixel text-outline text-[18px] text-[#d8b4fe]">UPGRADE SANCTUM</div>
          <div className="inset flex items-center gap-2 px-3 py-1.5">
            <PixelIcon icon="gem" size={22} pal={{ P: "#e9d5ff", W: "#ffffff", D: "#9d4edd" }} />
            <span className="font-pixel text-[13px] text-[#e9d5ff]">{meta.originite}</span>
          </div>
        </div>
        <div className="font-body mt-3 text-center text-[14px] text-[#cbbfae]">Originite is earned at the end of every run — win or lose. Permanent upgrades carry into all future runs.</div>
        <div className="mt-5 grid grid-cols-4 gap-3">
          {UPGRADES.map((u) => {
            const lvl = meta.upgrades[u.id] ?? 0;
            const maxed = lvl >= u.max;
            const locked = !!u.requires && !(meta.upgrades[u.requires] ?? 0);
            const can = canBuyUpgrade(meta, u.id);
            return (
              <div key={u.id} className={cn("panel flex flex-col p-3", locked && "opacity-50")} style={maxed ? { boxShadow: "0 0 0 2px #0b0810, inset 0 0 0 2px #f3cf5a, 0 6px 0 0 #0b0810" } : undefined}>
                <div className="flex items-center gap-2">
                  <div className="flex h-11 w-11 items-center justify-center bg-[#120c14]" style={{ boxShadow: `0 0 0 2px ${maxed ? "#f3cf5a" : "#5a2ca0"}` }}>
                    <PixelIcon icon={u.icon} size={30} />
                  </div>
                  <div className="flex-1">
                    <div className="font-pixel text-[8px] text-[#fff3d6]">{u.name.toUpperCase()}</div>
                    <div className="mt-1 flex gap-[3px]">
                      {Array.from({ length: u.max }).map((_, i) => (
                        <span key={i} className="h-2 w-4" style={{ background: i < lvl ? "#f3cf5a" : "#2a1e2a", boxShadow: "0 0 0 1px #0b0810" }} />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="font-body mt-2 min-h-[34px] text-[13px] leading-tight text-[#cbbfae]">{u.desc}</div>
                {locked && <div className="font-body text-[11px] text-[#ff8a8a]">Requires {UPGRADES.find((x) => x.id === u.requires)?.name}</div>}
                <button
                  disabled={!can}
                  onClick={() => {
                    sfx.promote();
                    onBuy(u.id);
                  }}
                  className={cn("btn mt-2 h-9 text-[8px]", maxed ? "btn-gold" : can ? "btn-purple" : "btn-dark")}
                >
                  {maxed ? "MAXED" : <>BUY · {u.cost} <PixelIcon icon="gem" size={12} pal={{ P: "#e9d5ff", W: "#ffffff", D: "#9d4edd" }} /></>}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </Backdrop>
  );
}

export function HowToPlay({ onBack }: { onBack: () => void }) {
  return (
    <Backdrop dim={0.85}>
      <div className="flex h-full flex-col p-8">
        <div className="flex items-center justify-between">
          <button className="btn btn-dark h-9 px-4 text-[8px]" onClick={onBack}>
            ◀ BACK
          </button>
          <div className="font-pixel text-outline text-[18px] text-[#f3cf5a]">HOW TO PLAY</div>
          <div className="w-[90px]" />
        </div>
        <div className="mt-5 grid grid-cols-3 gap-4">
          {[
            { t: "1. SPIN", icon: "lever", d: "Pay gold to spin the 3×3 reels. Three matching symbols on any row, column or diagonal summon a unit of that class. Jokers are wild; three Jokers summon a Jester. All nine matching is a JACKPOT: a guaranteed Prism unit." },
            { t: "2. NUDGE", icon: "arrow", d: "Once per wave you may nudge a reel one step down — a new symbol enters from the top. Use it to finish a near-miss line. It costs no gold and no spin." },
            { t: "3. ABSORB", icon: "star", d: "Drag a unit onto another to absorb it. The receiver gains the absorbed unit's levels and an Imprint from its class. Over the unit cap? The machine locks until you absorb back down." },
            { t: "4. PROMOTE", icon: "flag", d: "At level 5 and level 12 a unit promotes into one of two branching classes with new abilities. Promoted units of different classes power up Faction synergies." },
            { t: "5. BATTLE", icon: "skull", d: "Arrange your formation (tanks right, ranged left), then press BATTLE. Units fight on their own. Normal waves cost a life if lost; Judgment (every 5th) and Boss waves end the run if lost." },
            { t: "6. CORES & ITEMS", icon: "gem", d: "Every 5 spins you pick a Core that bends the machine's rules. Essence earned from waves buys passive Items in the shop. After a run, spend Originite on permanent upgrades." },
          ].map((c) => (
            <div key={c.t} className="panel p-4">
              <div className="flex items-center gap-3">
                <PixelIcon icon={c.icon} size={32} />
                <div className="font-pixel text-[10px] text-[#f3cf5a]">{c.t}</div>
              </div>
              <div className="font-body mt-2 text-[14px] leading-snug text-[#e8dcc8]">{c.d}</div>
            </div>
          ))}
        </div>
        <div className="panel mt-4 p-4">
          <div className="font-pixel text-[9px] text-[#f3cf5a]">THE SIX FAMILIES (AND THE JOKER)</div>
          <div className="mt-3 grid grid-cols-7 gap-2">
            {SYMBOLS.map((sym) => {
              const cls = CLASSES[SYMBOL_TO_CLASS[sym]];
              return (
                <div key={sym} className="inset flex flex-col items-center p-2">
                  <PixelIcon icon={SYMBOL_SPRITE[sym]} size={32} />
                  <div className="mt-1 flex h-14 items-end">
                    <Sprite sprite={cls.sprite} pal={cls.palette} size={52} />
                  </div>
                  <div className="font-pixel mt-1 text-[7px] text-[#fff3d6]">{cls.name.toUpperCase()}</div>
                  <div className="font-body text-center text-[11px] leading-tight text-[#9a8a7a]">{cls.ability}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Backdrop>
  );
}
