import { useEffect } from "react";
import { CLASSES, CORES, CORE_RARITY_COLORS, DIFFICULTIES, FACTION_COLORS, FACTION_NAMES, ITEMS, RARITY_COLORS, SYMBOLS, SYMBOL_NAMES, SYMBOL_TO_CLASS } from "@/game/data";
import type { Action, RunState } from "@/game/run";
import { stageDef, waveKind } from "@/game/run";
import { sfx } from "@/game/sfx";
import { SYMBOL_SPRITE } from "@/game/sprites";
import type { UnitInstance } from "@/game/types";
import { computeStats } from "@/game/units";
import { cn } from "@/utils/cn";
import { Header, Modal, PixelIcon, Sprite, Stat, Tag } from "./ui";

export function CoreChoice({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  if (!s.coreOffer) return null;
  return (
    <Modal width={760}>
      <Header sub="Cores bend the rules of the machine. Pick one.">CHOOSE A CORE</Header>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {s.coreOffer.map((id) => {
          const c = CORES[id];
          const col = CORE_RARITY_COLORS[c.rarity];
          return (
            <button
              key={id}
              onClick={() => {
                sfx.promote();
                dispatch({ type: "CHOOSE_CORE", id });
              }}
              className="panel group flex flex-col items-center p-4 text-center transition-transform hover:-translate-y-1"
              style={{ boxShadow: `0 0 0 2px #0b0810, inset 0 0 0 2px ${col}, 0 6px 0 0 #0b0810` }}
            >
              <div className="flex h-16 w-16 items-center justify-center bg-[#120c14]" style={{ boxShadow: `0 0 0 2px ${col}` }}>
                <PixelIcon icon={c.icon} size={44} />
              </div>
              <div className="font-pixel mt-3 text-[9px]" style={{ color: col }}>
                {c.name.toUpperCase()}
              </div>
              <Tag color={col} className="mt-1">
                {c.rarity.toUpperCase()}
              </Tag>
              <div className="font-body mt-2 min-h-[54px] text-[14px] leading-tight text-[#e8dcc8]">{c.desc}</div>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-center gap-3">
        <button disabled={s.essence < 1} className="btn btn-purple h-9 px-4 text-[8px]" onClick={() => dispatch({ type: "REROLL_CORES" })}>
          REROLL (1 <PixelIcon icon="gem" size={12} />)
        </button>
        <span className="font-body text-[13px] text-[#9a8a7a]">You have {s.essence} Essence</span>
      </div>
    </Modal>
  );
}

function PromoCard({ unit, classId, onPick, s }: { unit: UnitInstance; classId: string; onPick: () => void; s: RunState }) {
  const cls = CLASSES[classId];
  const ctx = { items: s.items, cores: s.cores, units: s.units };
  const cur = computeStats(unit, ctx);
  const next = computeStats({ ...unit, classId }, ctx);
  return (
    <button onClick={onPick} className="panel flex flex-col items-center p-4 text-center transition-transform hover:-translate-y-1" style={{ boxShadow: `0 0 0 2px #0b0810, inset 0 0 0 2px ${FACTION_COLORS[cls.faction]}, 0 6px 0 0 #0b0810` }}>
      <div className="flex h-24 w-full items-end justify-center" style={{ background: `radial-gradient(circle at 50% 80%, ${FACTION_COLORS[cls.faction]}44, transparent 70%)` }}>
        <Sprite sprite={cls.sprite} pal={cls.palette} size={84} />
      </div>
      <div className="font-pixel mt-2 text-[10px] text-[#fff3d6]">{cls.name.toUpperCase()}</div>
      <div className="font-pixel mt-1 text-[7px]" style={{ color: FACTION_COLORS[cls.faction] }}>
        {FACTION_NAMES[cls.faction].toUpperCase()} · {cls.role.toUpperCase()}
      </div>
      <div className="font-body mt-2 min-h-[36px] text-[13px] leading-tight text-[#e8dcc8]">{cls.ability}</div>
      <div className="mt-2 grid w-full grid-cols-2 gap-x-4 gap-y-[2px]">
        <Stat label="HP" value={next.hp} delta={next.hp - cur.hp} color="#7ee08a" />
        <Stat label="ATK" value={next.atk} delta={next.atk - cur.atk} color="#ff9a6a" />
        <Stat label="DEF" value={next.def} delta={next.def - cur.def} color="#9fd3ff" />
        <Stat label="ASPD" value={next.aspd.toFixed(2)} delta={+(next.aspd - cur.aspd).toFixed(2)} />
        <Stat label="RANGE" value={next.range} delta={next.range - cur.range} />
        <Stat label="CRIT" value={`${Math.round(next.crit * 100)}%`} delta={Math.round((next.crit - cur.crit) * 100)} color="#ffd166" />
      </div>
    </button>
  );
}

export function PromotionChoice({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  if (s.coreOffer || s.pendingBan) return null;
  const uid = s.promotionQueue[0];
  const unit = s.units.find((u) => u.uid === uid);
  if (uid === undefined) return null;
  if (!unit || !CLASSES[unit.classId].promotions) {
    // stale queue entry: clear it
    setTimeout(() => dispatch({ type: "PROMOTE", uid, classId: "" }), 0);
    return null;
  }
  const cls = CLASSES[unit.classId];
  return (
    <Modal width={640}>
      <Header sub={`Your ${cls.name} reached level ${unit.level}. Choose its path.`} color="#ffd166">
        PROMOTION!
      </Header>
      <div className="mt-4 grid grid-cols-2 gap-4">
        {cls.promotions!.map((p) => (
          <PromoCard
            key={p}
            unit={unit}
            classId={p}
            s={s}
            onPick={() => {
              sfx.promote();
              dispatch({ type: "PROMOTE", uid: unit.uid, classId: p });
            }}
          />
        ))}
      </div>
    </Modal>
  );
}

export function BanSymbol({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  if (!s.pendingBan) return null;
  return (
    <Modal width={620}>
      <Header sub="Blacklist Seal: remove one symbol from the reels for the rest of the run. The others become more likely." color="#ff8a8a">
        BAN A SYMBOL
      </Header>
      <div className="mt-4 grid grid-cols-6 gap-2">
        {SYMBOLS.filter((x) => x !== "joker").map((sym) => (
          <button key={sym} disabled={s.banned.includes(sym)} onClick={() => dispatch({ type: "BAN_SYMBOL", symbol: sym })} className="panel flex flex-col items-center p-3 hover:-translate-y-1 disabled:opacity-30">
            <PixelIcon icon={SYMBOL_SPRITE[sym]} size={44} />
            <span className="font-pixel mt-2 text-[7px] text-[#fff3d6]">{SYMBOL_NAMES[sym].toUpperCase()}</span>
            <span className="font-body text-[11px] text-[#9a8a7a]">{CLASSES[SYMBOL_TO_CLASS[sym]].name}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function Shop({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  if (!s.shopOpen) return null;
  const disc = s.cores.includes("thrift") ? 1 : 0;
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60" onClick={() => dispatch({ type: "TOGGLE_SHOP", open: false })}>
      <div className="panel-gold popin w-[720px] p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <PixelIcon icon="bag" size={36} />
            <div>
              <div className="font-pixel text-[14px] text-[#f3cf5a]">WANDERING PEDDLER</div>
              <div className="font-body text-[13px] text-[#cbbfae]">Items are passive and last the whole run. Shelf restocks in {s.restockIn} wave{s.restockIn > 1 ? "s" : ""}.</div>
            </div>
          </div>
          <div className="inset flex items-center gap-2 px-3 py-1.5">
            <PixelIcon icon="gem" size={20} />
            <span className="font-pixel text-[13px] text-[#d8b4fe]">{s.essence}</span>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {s.shop.length === 0 && <div className="font-body col-span-3 py-8 text-center text-[14px] text-[#9a8a7a]">Sold out — come back after the restock.</div>}
          {s.shop.map((id) => {
            const it = ITEMS[id];
            const cost = Math.max(1, it.cost - disc);
            const ok = s.essence >= cost;
            return (
              <div key={id} className="panel flex flex-col items-center p-3 text-center">
                <div className="flex h-16 w-16 items-center justify-center bg-[#120c14]" style={{ boxShadow: "0 0 0 2px #246b2f" }}>
                  <PixelIcon icon={it.icon} size={44} />
                </div>
                <div className="font-pixel mt-2 text-[9px] text-[#7ee08a]">{it.name.toUpperCase()}</div>
                <div className="font-body mt-1 min-h-[40px] text-[13px] leading-tight text-[#e8dcc8]">{it.desc}</div>
                <button
                  disabled={!ok}
                  onClick={() => {
                    sfx.coin();
                    dispatch({ type: "BUY_ITEM", id });
                  }}
                  className={cn("btn mt-2 h-9 w-full text-[8px]", ok ? "btn-green" : "btn-dark")}
                >
                  BUY · {cost} <PixelIcon icon="gem" size={12} />
                </button>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <button disabled={s.essence < 1} className="btn btn-purple h-9 px-4 text-[8px]" onClick={() => dispatch({ type: "REROLL_SHOP" })}>
            REROLL SHELF (1 <PixelIcon icon="gem" size={12} />)
          </button>
          <button className="btn btn-dark h-9 px-4 text-[8px]" onClick={() => dispatch({ type: "TOGGLE_SHOP", open: false })}>
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}

export function WaveResult({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  if (s.phase !== "result" || !s.lastResult) return null;
  const r = s.lastResult;
  const kind = waveKind(s.wave, s.totalWaves);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55">
      <div className={cn("popin panel w-[520px] p-6 text-center")} style={{ boxShadow: `0 0 0 2px #0b0810, inset 0 0 0 3px ${r.won ? "#4ec46a" : "#ff5a5a"}, 0 8px 0 0 #0b0810` }}>
        <div className="font-pixel text-outline text-[24px]" style={{ color: r.won ? "#7ee08a" : "#ff6b6b" }}>
          {r.won ? "WAVE CLEARED!" : "DEFENSE BROKEN"}
        </div>
        <div className="font-body mt-2 text-[15px] text-[#cbbfae]">
          {r.won ? `Wave ${s.wave} (${kind}) repelled. ${r.kills} enemies slain.` : `The enemy broke through on wave ${s.wave}. You lost a life (${s.lives} left) and salvaged 150 gold.`}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="inset p-2">
            <div className="font-pixel text-[7px] text-[#9a8a7a]">KILL GOLD</div>
            <div className="font-pixel mt-1 text-[12px] text-[#f3cf5a]">+{r.gold}</div>
          </div>
          <div className="inset p-2">
            <div className="font-pixel text-[7px] text-[#9a8a7a]">CLEAR BONUS</div>
            <div className="font-pixel mt-1 text-[12px] text-[#f3cf5a]">{r.won ? `+${250 + 40 * s.wave + (kind === "judgment" ? 200 : 0) + (kind === "boss" ? 500 : 0)}` : "—"}</div>
          </div>
          <div className="inset p-2">
            <div className="font-pixel text-[7px] text-[#9a8a7a]">ESSENCE</div>
            <div className="font-pixel mt-1 text-[12px] text-[#d8b4fe]">{r.won ? `+${s.essencePerWave + (kind === "judgment" ? 2 : 0) + (kind === "boss" ? 4 : 0) + (s.cores.includes("siphon") ? 1 : 0)}` : "—"}</div>
          </div>
        </div>
        {r.won && kind !== "normal" && <div className="font-body mt-3 text-[13px] text-[#7ee08a]">Unit capacity increased by 1!</div>}
        <button
          autoFocus
          className="btn btn-gold mt-5 h-11 px-6 text-[10px]"
          onClick={() => {
            sfx.click();
            dispatch({ type: "NEXT_WAVE" });
          }}
        >
          CONTINUE TO WAVE {s.wave + 1} ▶
        </button>
      </div>
    </div>
  );
}

export function RunEnd({ s, originite, onExit }: { s: RunState; originite: number; onExit: () => void }) {
  if (s.phase !== "over" && s.phase !== "victory") return null;
  const won = s.phase === "victory";
  const stage = stageDef(s.stageId);
  const best = [...s.units].sort((a, b) => b.damage - a.damage)[0];
  const secs = Math.floor((Date.now() - s.startTime) / 1000);
  const time = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="panel-gold popin w-[760px] p-6">
        <div className="text-center">
          <div className={cn("font-pixel text-outline text-[30px]", won ? "shimmer" : "text-[#ff6b6b]")}>{won ? "VICTORY!" : "RUN OVER"}</div>
          <div className="font-body mt-2 text-[15px] text-[#cbbfae]">
            {stage.name} · {DIFFICULTIES[s.difficulty].name} · {won ? `All ${s.totalWaves} waves cleared` : `Fell on wave ${s.wave}`} · {time}
          </div>
        </div>
        <div className="mt-5 grid grid-cols-[1fr_1.2fr] gap-4">
          <div className="inset p-3">
            <div className="font-pixel text-[8px] text-[#f3cf5a]">RUN SUMMARY</div>
            <div className="mt-2 flex flex-col gap-1">
              <Stat label="WAVES CLEARED" value={s.wavesCleared} />
              <Stat label="ENEMIES SLAIN" value={s.kills} />
              <Stat label="GOLD EARNED" value={s.goldEarned} color="#f3cf5a" />
              <Stat label="SPINS" value={s.totalSpins} />
              <Stat label="CORES" value={s.cores.length} color="#c084fc" />
              <Stat label="ITEMS" value={s.items.length} color="#7ee08a" />
            </div>
            <div className="mt-3 flex items-center justify-between bg-[#2a1a3a] p-2" style={{ boxShadow: "0 0 0 2px #0b0810" }}>
              <div className="flex items-center gap-2">
                <PixelIcon icon="gem" size={28} pal={{ P: "#9d4edd", W: "#f3e8ff", D: "#5a189a" }} />
                <span className="font-pixel text-[9px] text-[#e9d5ff]">ORIGINITE</span>
              </div>
              <span className="font-pixel text-[16px] text-[#e9d5ff]">+{originite}</span>
            </div>
          </div>
          <div className="inset p-3">
            <div className="font-pixel text-[8px] text-[#f3cf5a]">BEST UNIT</div>
            {best ? (
              (() => {
                const cls = CLASSES[best.classId];
                return (
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex h-24 w-24 items-end justify-center" style={{ background: `radial-gradient(circle at 50% 80%, ${RARITY_COLORS[best.rarity]}55, transparent 70%)` }}>
                      <Sprite sprite={cls.sprite} pal={cls.palette} size={80} />
                    </div>
                    <div>
                      <div className="font-pixel text-[11px] text-[#fff3d6]">{cls.name.toUpperCase()}</div>
                      <div className="font-pixel mt-1 text-[8px] text-[#ffd166]">LV {best.level}</div>
                      <div className="font-body mt-1 text-[13px] text-[#cbbfae]">
                        Damage dealt: <span className="text-[#ff9a6a]">{best.damage}</span>
                      </div>
                      <div className="font-body text-[13px] text-[#cbbfae]">
                        Kills: <span className="text-[#fff3d6]">{best.kills}</span>
                      </div>
                      <Tag color={RARITY_COLORS[best.rarity]} className="mt-1">
                        {best.rarity.toUpperCase()}
                      </Tag>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="font-body mt-2 text-[13px] text-[#9a8a7a]">No units survived to tell the tale.</div>
            )}
            <div className="font-body mt-3 text-[12px] leading-tight text-[#9a8a7a]">Spend Originite in the Upgrade Sanctum to make your next run stronger. {won && "The next difficulty is now unlocked."}</div>
          </div>
        </div>
        <div className="mt-5 flex justify-center">
          <button className="btn btn-gold h-11 px-8 text-[10px]" onClick={onExit}>
            RETURN TO SANCTUM
          </button>
        </div>
      </div>
    </div>
  );
}

export function PauseMenu({ open, onResume, onGiveUp, originite }: { open: boolean; onResume: () => void; onGiveUp: () => void; originite: number }) {
  if (!open) return null;
  return (
    <Modal width={420}>
      <Header sub="The reels wait for no one… except you.">PAUSED</Header>
      <div className="mt-5 flex flex-col gap-2">
        <button className="btn btn-gold h-11 text-[10px]" onClick={onResume}>
          RESUME
        </button>
        <button className="btn btn-red h-11 text-[10px]" onClick={onGiveUp}>
          GIVE UP (KEEP {originite} ORIGINITE)
        </button>
      </div>
      <div className="font-body mt-4 text-center text-[12px] leading-tight text-[#9a8a7a]">Shortcuts: Space = spin · 1/2/3 = nudge · Enter = battle · B = shop · Esc = menu</div>
    </Modal>
  );
}

export function Toasts({ s, dispatch }: { s: RunState; dispatch: (a: Action) => void }) {
  return (
    <div className="pointer-events-none absolute right-4 top-[64px] z-30 flex w-[320px] flex-col gap-1">
      {s.toasts.map((t) => (
        <ToastItem key={t.id} id={t.id} text={t.text} color={t.color} onDone={() => dispatch({ type: "DISMISS_TOAST", id: t.id })} />
      ))}
    </div>
  );
}

function ToastItem({ id, text, color, onDone }: { id: number; text: string; color: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
    <div className="panel slidein px-3 py-1.5" style={{ boxShadow: `0 0 0 2px #0b0810, inset 0 0 0 2px ${color}` }}>
      <span className="font-body text-[13px]" style={{ color }}>
        {text}
      </span>
    </div>
  );
}
