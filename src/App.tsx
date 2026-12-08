import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Battlefield } from "./components/Battlefield";
import { Relics, Resources, Shop, SideButtons, UnitInspect, UnitTargets, WaveInfo, type Panel } from "./components/Hud";
import { ChoiceMenu, GameMenu, ResultMenu, Title } from "./components/Menus";
import { SlotBoard } from "./components/SlotBoard";
import { GAME_W, arenas } from "./game/art";
import { STAGES } from "./game/data";
import { enableAudio, muteAudio, sfx, useGame } from "./game/engine";

function soundPreference() {
  try { return localStorage.getItem("frogue.mute") === "1"; } catch { return false; }
}

export default function App() {
  const { g, gref, actions } = useGame();
  const frameRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [title, setTitle] = useState(true);
  const [shopOpen, setShop] = useState(false);
  const [muted, setMuted] = useState(soundPreference);
  const [fullscreen, setFullscreen] = useState(false);
  const [status, setStatus] = useState("");
  const preparing = g.phase === "prepare";
  const shop = shopOpen && preparing;
  const choiceOpen = Boolean(g.coreOffer || g.promotion);
  const resultOpen = g.phase === "clear" || g.phase === "defeat";
  const overlay = Boolean(panel || (!title && (choiceOpen || resultOpen)));
  const stage = STAGES[g.stageIdx];
  const unit = preparing ? [g.hero, ...g.units].find((u) => u.id === g.selected) : undefined;

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    // Only the presentation scales: the game itself always lives on the 480x270 pixel grid.
    const size = () => surfaceRef.current?.style.setProperty("--game-scale", `${frame.getBoundingClientRect().width / GAME_W}`);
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
    try { localStorage.setItem("frogue.mute", muted ? "1" : "0"); } catch { /* Storage can be disabled. */ }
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

  function start(index: number, heroId: string) {
    actions.startRun(index, heroId);
    setPanel(null);
    setTitle(false);
    setShop(false);
  }

  function showTitle() {
    setShop(false);
    setTitle(true);
    setPanel(null);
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
        else if (title) { if (gref.current.started) setTitle(false); }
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
      // Space and Enter belong to whichever button has keyboard focus; the letter shortcuts always work.
      const onControl = target instanceof HTMLElement && Boolean(target.closest("button:focus-visible, input, textarea, select, [contenteditable=true]"));
      if (event.code === "KeyC") setPanel("collection");
      else if (event.code === "KeyQ") setPanel("quests");
      else if (event.code === "KeyS" && gref.current.phase === "prepare") setShop((value) => !value);
      else if (event.code === "KeyR" && shop) actions.rerollShop();
      else if (!shop) {
        if (event.code === "Space" && !onControl) { event.preventDefault(); actions.spin(); }
        else if (event.code === "Enter" && !onControl) { event.preventDefault(); actions.startWave(); }
        else if (/^Digit[123]$/.test(event.code)) actions.nudge(Number(event.code.slice(-1)) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, gref, overlay, panel, shop, title]);

  return (
    <div className="viewport" ref={viewportRef} onPointerDown={enableAudio}>
      <main className="game-window" ref={frameRef} aria-label="Frogue & Fortune game window" data-aspect="16:9">
        <div className="game-surface" ref={surfaceRef}>
          <div className="screen-content" inert={overlay || undefined}>
            {title ? <Title g={g} open={open} resume={() => setTitle(false)} /> : (
              <div
                className="play-screen"
                data-phase={g.phase}
                // A mouse click (detail > 0) should not leave a HUD button holding Space and Enter hostage.
                onClick={(event) => { if (event.detail > 0 && event.target instanceof HTMLElement) event.target.closest("button")?.blur(); }}
              >
                <h1 className="sr-only">Frogue &amp; Fortune</h1>
                {/* The arena fills the screen and stays behind everything else. */}
                <img className="arena" src={arenas[stage.map]} alt={`${stage.name} arena`} draggable={false} />
                <Battlefield gameRef={gref} />
                {preparing && !shop && <UnitTargets g={g} actions={actions} />}
                <Relics g={g} />
                <Resources g={g} open={open} />
                <WaveInfo g={g} />
                <SlotBoard g={g} actions={actions} onOdds={() => open("odds")} away={!preparing || shop} />
                {unit && !shop && <UnitInspect g={g} actions={actions} unit={unit} />}
                <SideButtons g={g} actions={actions} open={open} shop={shop} toggleShop={() => { sfx.click(); setShop((value) => !value); }} />
                {shop && <Shop g={g} actions={actions} onClose={() => setShop(false)} />}
                <p className="sr-only" role="status">{g.log[0]}</p>
              </div>
            )}
          </div>

          {panel ? (
            <GameMenu
              key={panel} panel={panel} g={g} actions={actions} open={open} start={start} close={() => setPanel(null)}
              showTitle={showTitle} muted={muted} toggleSound={() => setMuted((value) => !value)}
              fullscreen={fullscreen} toggleFullscreen={toggleFullscreen}
              armBlast={() => { actions.armBlast(); setShop(false); setPanel(null); }}
            />
          ) : !title && choiceOpen ? <ChoiceMenu g={g} actions={actions} />
            : !title && resultOpen ? <ResultMenu g={g} actions={actions} newRun={() => open("newrun")} showTitle={showTitle} /> : null}
          <p role="status" className="sr-only">{status}</p>
        </div>
      </main>
    </div>
  );
}
