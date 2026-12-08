import { useEffect, useLayoutEffect, useRef, useState } from "react";
import board from "./assets/art/board.png?inline";
import { Battlefield } from "./components/Battlefield";
import { ArmyRoster, BattleButton, Shop, SideTabs, StageCaption, Supplies, TopBar, UnitInspect, WaveTrack, type Panel } from "./components/Hud";
import { ChoiceMenu, GameMenu, ResultMenu, Title } from "./components/Menus";
import { PixelSprite } from "./components/PixelArt";
import { SlotMachine } from "./components/SlotMachine";
import { landscapes } from "./game/art";
import { STAGES } from "./game/data";
import { enableAudio, muteAudio, sfx, useGame } from "./game/engine";

const VIEW_WIDTH = 640;

function soundPreference() {
  try { return localStorage.getItem("slotbound.mute") === "1"; } catch { return false; }
}

export default function App() {
  const { g, gref, actions } = useGame();
  const frameRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [title, setTitle] = useState(false);
  const [shop, setShop] = useState(false);
  const [muted, setMuted] = useState(soundPreference);
  const [fullscreen, setFullscreen] = useState(false);
  const [status, setStatus] = useState("");
  const choiceOpen = Boolean(g.coreOffer || g.promotion);
  const resultOpen = g.phase === "clear" || g.phase === "defeat";
  const overlay = Boolean(panel || (!title && (choiceOpen || resultOpen)));
  const stage = STAGES[g.stageIdx];
  const unit = g.units.find((u) => u.id === g.selected && u.alive);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    // Only the presentation scales: coordinates and simulation stay on a fixed grid.
    const size = () => surfaceRef.current?.style.setProperty("--game-scale", `${frame.getBoundingClientRect().width / VIEW_WIDTH}`);
    size();
    const observer = new ResizeObserver(size);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    actions.setPaused(overlay || title || shop);
  }, [actions, overlay, title, shop]);

  useEffect(() => {
    muteAudio(muted);
    try { localStorage.setItem("slotbound.mute", muted ? "1" : "0"); } catch { /* Storage can be disabled. */ }
  }, [muted]);

  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function open(next: Panel) {
    sfx.click();
    setPanel(next);
  }

  function start(index: number) {
    actions.startRun(index);
    setPanel(null);
    setTitle(false);
    setShop(false);
  }

  function toggleFullscreen() {
    const element = viewportRef.current;
    if (!element) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => setStatus("Could not exit fullscreen."));
    else if (element.requestFullscreen) void element.requestFullscreen().catch(() => setStatus("Fullscreen is unavailable in this browser."));
    else setStatus("Fullscreen is unavailable in this browser.");
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (event.code === "Escape") {
        if (panel) setPanel(null);
        else if (title) setTitle(false);
        else if (!overlay) {
          if (shop) setShop(false);
          else if (gref.current.blastArmed) actions.armBlast();
          else if (gref.current.selected !== null) actions.select(null);
          else setPanel("settings");
        }
        return;
      }
      if (title || overlay) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("button:focus-visible, input, textarea, select, [contenteditable=true]")) return;
      if (event.code === "KeyC") setPanel("collection");
      else if (event.code === "KeyQ") setPanel("quests");
      else if (event.code === "KeyR" && shop) actions.rerollShop();
      else if (!shop) {
        if (event.code === "Space") { event.preventDefault(); actions.spin(); }
        else if (event.code === "Enter") { event.preventDefault(); actions.startWave(); }
        else if (/^Digit[123]$/.test(event.code)) actions.nudge(Number(event.code.slice(-1)) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, gref, overlay, panel, shop, title]);

  return (
    <div className="viewport" ref={viewportRef} onPointerDown={enableAudio}>
      <main className="game-window" ref={frameRef} aria-label="Slotbound game window" data-aspect="16:9">
        <div className="game-surface" ref={surfaceRef}>
          <div className="screen-content" inert={overlay || undefined}>
            {title ? <Title open={open} resume={() => setTitle(false)} /> : (
              <div className="play-screen" data-phase={g.phase}>
                <h1 className="sr-only">Slotbound</h1>
                <div className="landscape" role="img" aria-label={`${stage.name} battlefield`}>
                  <img src={landscapes[stage.map]} alt="" draggable={false} />
                </div>
                <img className="board-art" src={board} alt="" draggable={false} />
                {!shop && (
                  <>
                    <Battlefield gameRef={gref} />
                    <WaveTrack wave={g.wave} />
                    <div className="base-portal" role="img" aria-label={`Gate: ${g.baseHp} of ${g.baseMax} lives`} title="Your gate. Defend it from the enemy wave.">
                      <PixelSprite name="prop_portal" scale={2} />
                    </div>
                    <BattleButton g={g} actions={actions} />
                    {unit && <UnitInspect g={g} actions={actions} unit={unit} />}
                  </>
                )}
                <TopBar g={g} open={open} />
                <SlotMachine g={g} actions={actions} onOdds={() => open("odds")} />
                <Supplies g={g} actions={actions} open={open} />
                <ArmyRoster g={g} actions={actions} />
                <StageCaption g={g} />
                <SideTabs open={open} shop={shop} toggleShop={() => { sfx.click(); setShop((value) => !value); }} speed={g.speed} cycleSpeed={actions.cycleSpeed} />
                {shop && <Shop g={g} actions={actions} onClose={() => setShop(false)} />}
                <p className="sr-only" role="status">{g.log[0]}</p>
              </div>
            )}
          </div>

          {panel ? (
            <GameMenu
              key={panel} panel={panel} g={g} actions={actions} open={open} start={start} close={() => setPanel(null)}
              showTitle={() => { setShop(false); setTitle(true); setPanel(null); }} muted={muted} toggleSound={() => setMuted((value) => !value)}
              fullscreen={fullscreen} toggleFullscreen={toggleFullscreen}
              armBlast={() => { actions.armBlast(); setShop(false); setPanel(null); }}
            />
          ) : !title && choiceOpen ? <ChoiceMenu g={g} actions={actions} />
            : !title && resultOpen ? <ResultMenu g={g} actions={actions} stages={() => open("stages")} /> : null}
          <p role="status" className="sr-only">{status}</p>
        </div>
      </main>
    </div>
  );
}