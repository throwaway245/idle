import { useEffect } from "react";
import caveBg from "./assets/cave-hall.png";
import { Battlefield } from "./components/Battlefield";
import {
  ArmyPanel,
  Banner,
  CoreOffer,
  Defeat,
  FateStones,
  LoadoutStrip,
  LogBar,
  Promotion,
  ResearchScreen,
  TitleScreen,
  TopBar,
  WaveClear,
} from "./components/Hud";
import { PixelSprite } from "./components/PixelArt";
import { SlotMachine } from "./components/SlotMachine";
import { STAGES, waveLabel } from "./game/data";
import { enableAudio, useGame } from "./game/engine";

export default function App() {
  const { g, gref, actions } = useGame();
  const wl = waveLabel(g.wave);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (g.phase === "title" || g.phase === "research") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (g.phase === "prepare") actions.spin();
      } else if (e.code === "Digit1") actions.nudge(0);
      else if (e.code === "Digit2") actions.nudge(1);
      else if (e.code === "Digit3") actions.nudge(2);
      else if (e.code === "KeyR") actions.rerollShop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [g.phase, actions]);

  const titleMode = g.phase === "title" || g.phase === "research";

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden"
      onMouseDown={() => enableAudio()}
    >
      {/* cavern wall behind the cabinet */}
      <img
        src={caveBg}
        alt=""
        className="fixed inset-0 h-full w-full object-cover"
        style={{ imageRendering: "pixelated", opacity: 0.55, filter: "saturate(0.7) brightness(0.62)" }}
      />
      <div
        className="fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 30%, rgba(242,179,61,0.10) 0%, rgba(12,10,9,0.55) 55%, rgba(8,6,5,0.94) 100%)",
        }}
      />
      <div className="scanlines vignette pointer-events-none fixed inset-0 z-40" />

      {titleMode ? (
        <div className="relative z-10 min-h-screen">
          <TitleScreen g={g} actions={actions} />
          {g.phase === "research" && <ResearchScreen g={g} actions={actions} />}
        </div>
      ) : (
        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1520px] flex-col gap-3 p-3 lg:p-5">
          <TopBar g={g} actions={actions} />

          <div className="grid flex-1 items-start gap-4 lg:grid-cols-[minmax(310px,368px)_1fr]">
            {/* ---- the machine: a physical panel overlapping the screen ---- */}
            <div className="relative z-20 order-2 lg:order-1 lg:mr-[-30px] lg:mb-[-10px]">
              <div
                className="relative border-[3px] border-ink p-3"
                style={{
                  background: "linear-gradient(180deg,#3A2F2A 0%,#2B2320 42%,#241C19 100%)",
                  boxShadow:
                    "6px 6px 0 0 rgba(0,0,0,0.55), inset 2px 2px 0 0 rgba(242,228,201,0.12), inset -3px -3px 0 0 rgba(0,0,0,0.5)",
                }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="font-pixel text-[10px] text-gold t-shadow">REEL ENGINE</div>
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-[6px] w-[6px] border border-ink bg-crimson" />
                    ))}
                  </div>
                </div>
                <SlotMachine g={g} actions={actions} />

                {/* the pull lever — bolted to the side of the cabinet */}
                <div className="absolute right-[-26px] top-[92px] hidden flex-col items-center lg:flex">
                  <div
                    className="h-[74px] w-[9px] border-2 border-ink"
                    style={{
                      background: "#9AA0B0",
                      boxShadow: "inset 3px 0 0 0 rgba(255,255,255,0.32), inset -3px 0 0 0 rgba(0,0,0,0.45)",
                      transform: g.spinning ? "translateY(9px)" : "none",
                      transition: "transform 160ms steps(3)",
                    }}
                  />
                  <button
                    aria-label="Pull the lever"
                    className="border-2 border-ink"
                    disabled={g.spinning || g.spinsLeft <= 0 || g.gold < g.spinCost}
                    onClick={() => actions.spin()}
                    style={{
                      width: 30,
                      height: 30,
                      background: "#B23A2E",
                      boxShadow:
                        "inset 3px 3px 0 0 rgba(226,112,92,0.85), inset -3px -3px 0 0 rgba(0,0,0,0.5), 2px 2px 0 0 rgba(0,0,0,0.5)",
                      cursor: "pointer",
                      transform: g.spinning ? "translateY(9px)" : "none",
                      transition: "transform 160ms steps(3)",
                    }}
                  />
                  <div
                    className="mt-2 h-[26px] w-[18px] border-2 border-ink"
                    style={{ background: "#241C19" }}
                  />
                </div>
              </div>
            </div>

            {/* ---- battlefield ---- */}
            <div className="order-1 flex flex-col gap-3 lg:order-2">
              <div
                className="relative border-[3px] border-ink"
                style={{ boxShadow: "6px 6px 0 0 rgba(0,0,0,0.55)" }}
              >
                <Battlefield gameRef={gref} banner={<Banner g={g} />} />

                {/* battle status strip */}
                <div className="flex flex-wrap items-center gap-3 border-t-[3px] border-ink bg-panel px-3 py-2">
                  <div
                    className="border-2 border-ink px-2 py-1 font-pixel text-[9px] t-shadow"
                    style={{ background: wl.kind === "normal" ? "#4A3B33" : "#B23A2E" }}
                  >
                    {g.phase === "battle" ? "AUTO-BATTLE" : g.phase === "clear" ? "WAVE CLEAR" : "PREPARING"}
                  </div>
                  <div className="label text-[8px] text-sand">
                    {wl.text} · {STAGES[g.stageIdx].name}
                  </div>
                  <div className="flex-1" />
                  <div className="flex items-center gap-1">
                    <PixelSprite name="icon_skull" scale={1.4} />
                    <div className="label text-[8px] text-parch">
                      ENEMIES {g.world.enemies.length} · YOURS {g.world.units.length}
                    </div>
                  </div>
                </div>
              </div>

              <FateStones g={g} actions={actions} />
              <LoadoutStrip g={g} />
            </div>
          </div>

          <ArmyPanel g={g} actions={actions} />
          <LogBar g={g} />

          <div className="label flex flex-wrap justify-center gap-x-5 gap-y-1 pb-2 text-[7px] text-stone-lt">
            <span>SPACE — SPIN</span>
            <span>1 / 2 / 3 — NUDGE REELS</span>
            <span>R — REROLL SHOP</span>
            <span>RIGHT-CLICK CARRY — ABSORB ALL</span>
            <span className="text-gold">JACKPOT: NINE MATCHING SYMBOLS</span>
          </div>
        </div>
      )}

      {/* ---- overlays ---- */}
      {g.coreOffer && <CoreOffer g={g} actions={actions} />}
      {g.promotion && <Promotion g={g} actions={actions} />}
      {g.phase === "clear" && <WaveClear g={g} actions={actions} />}
      {g.phase === "defeat" && <Defeat g={g} actions={actions} />}
    </div>
  );
}
