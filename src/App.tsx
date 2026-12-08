import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Battlefield } from "./components/Battlefield";
import { BottomPanel, TopBar } from "./components/Hud";
import { HowToPlay, MainMenu, StageSelect, Upgrades } from "./components/Menus";
import { BanSymbol, CoreChoice, PauseMenu, PromotionChoice, RunEnd, Shop, Toasts, WaveResult } from "./components/Overlays";
import { SlotMachine } from "./components/SlotMachine";
import { UPGRADES } from "./game/data";
import { canNudge, canSpin, loadMeta, newRun, originiteFor, reduce, saveMeta, type Action, type RunState } from "./game/run";
import { sfx } from "./game/sfx";
import type { Difficulty, MetaState } from "./game/types";

type Screen = "menu" | "stages" | "upgrades" | "help" | "game";

function useScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const f = () => setScale(Math.min(window.innerWidth / 1280, window.innerHeight / 720));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return scale;
}

function runReducer(s: RunState | null, a: Action | { type: "NEW_RUN"; run: RunState } | { type: "END_RUN" }): RunState | null {
  if (a.type === "NEW_RUN") return a.run;
  if (a.type === "END_RUN") return null;
  if (!s) return s;
  return reduce(s, a as Action);
}

export default function App() {
  const scale = useScale();
  const [screen, setScreen] = useState<Screen>("menu");
  const [meta, setMeta] = useState<MetaState>(() => loadMeta());
  const [run, dispatchRaw] = useReducer(runReducer, null);
  const [pauseOpen, setPauseOpen] = useState(false);
  const settled = useRef<string | null>(null);

  const dispatch = useCallback((a: Action) => dispatchRaw(a), []);

  const updateMeta = useCallback((fn: (m: MetaState) => MetaState) => {
    setMeta((m) => {
      const n = fn(m);
      saveMeta(n);
      return n;
    });
  }, []);

  const startRun = (stage: string, diff: Difficulty) => {
    settled.current = null;
    dispatchRaw({ type: "NEW_RUN", run: newRun(stage, diff, meta) });
    setPauseOpen(false);
    setScreen("game");
  };

  // Settle meta progression when a run ends
  const runEndOriginite = useMemo(() => {
    if (!run || (run.phase !== "over" && run.phase !== "victory")) return 0;
    const first = run.phase === "victory" && !meta.clears[`${run.stageId}:${run.difficulty}`];
    return run.originiteEarned + (first ? 5 : 0);
  }, [run, meta.clears]);

  useEffect(() => {
    if (!run || (run.phase !== "over" && run.phase !== "victory")) return;
    const key = `${run.startTime}`;
    if (settled.current === key) return;
    settled.current = key;
    const won = run.phase === "victory";
    const k = `${run.stageId}:${run.difficulty}`;
    const first = won && !meta.clears[k];
    const gain = run.originiteEarned + (first ? 5 : 0);
    updateMeta((m) => ({
      ...m,
      originite: m.originite + gain,
      clears: won ? { ...m.clears, [k]: true } : m.clears,
      bestWave: { ...m.bestWave, [k]: Math.max(m.bestWave[k] ?? 0, run.wavesCleared) },
      totalRuns: m.totalRuns + 1,
    }));
  }, [run, meta.clears, updateMeta]);

  const giveUp = () => {
    if (!run) return;
    const gain = originiteFor(run);
    updateMeta((m) => ({
      ...m,
      originite: m.originite + gain,
      bestWave: { ...m.bestWave, [`${run.stageId}:${run.difficulty}`]: Math.max(m.bestWave[`${run.stageId}:${run.difficulty}`] ?? 0, run.wavesCleared) },
      totalRuns: m.totalRuns + 1,
    }));
    settled.current = `${run.startTime}`;
    dispatchRaw({ type: "END_RUN" });
    setPauseOpen(false);
    setScreen("menu");
  };

  const exitRun = () => {
    dispatchRaw({ type: "END_RUN" });
    setScreen("menu");
  };

  const buyUpgrade = (id: string) => {
    const u = UPGRADES.find((x) => x.id === id)!;
    updateMeta((m) => ({ ...m, originite: m.originite - u.cost, upgrades: { ...m.upgrades, [id]: (m.upgrades[id] ?? 0) + 1 } }));
  };

  // Keyboard shortcuts
  useEffect(() => {
    if (screen !== "game" || !run) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (run.phase === "battle") dispatch({ type: "TOGGLE_PAUSE" });
        setPauseOpen((p) => !p);
        return;
      }
      if (pauseOpen) return;
      if (e.key === " ") {
        e.preventDefault();
        if (canSpin(run)) dispatch({ type: "SPIN" });
        else if (run.phase === "prep") sfx.error();
      } else if (["1", "2", "3"].includes(e.key)) {
        if (canNudge(run)) {
          sfx.click();
          dispatch({ type: "NUDGE", col: Number(e.key) - 1 });
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (run.phase === "result") dispatch({ type: "NEXT_WAVE" });
        else if (run.phase === "prep") {
          sfx.click();
          dispatch({ type: "START_BATTLE" });
        }
      } else if (e.key.toLowerCase() === "b") {
        if (run.phase === "prep") dispatch({ type: "TOGGLE_SHOP" });
      } else if (e.key.toLowerCase() === "p" && run.phase === "battle") {
        dispatch({ type: "TOGGLE_PAUSE" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, run, dispatch, pauseOpen]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a070c]">
      <div className="stage-root" style={{ transform: `translate(-50%, -50%) scale(${scale})`, transformOrigin: "center center", left: "50%", top: "50%" }}>
        {screen === "menu" && <MainMenu meta={meta} onPlay={() => setScreen("stages")} onUpgrades={() => setScreen("upgrades")} onHelp={() => setScreen("help")} />}
        {screen === "stages" && <StageSelect meta={meta} onStart={startRun} onBack={() => setScreen("menu")} />}
        {screen === "upgrades" && <Upgrades meta={meta} onBuy={buyUpgrade} onBack={() => setScreen("menu")} />}
        {screen === "help" && <HowToPlay onBack={() => setScreen("menu")} />}
        {screen === "game" && run && (
          <div className="relative flex h-full w-full flex-col gap-1 bg-[#0f0a12] p-1">
            <TopBar
              s={run}
              dispatch={dispatch}
              onMenu={() => setPauseOpen(true)}
            />
            <div className="flex min-h-0 flex-1 gap-1">
              <SlotMachine s={run} dispatch={dispatch} />
              <div className="flex min-h-0 flex-1 flex-col gap-1">
                <Battlefield s={run} dispatch={dispatch} />
                <BottomPanel s={run} dispatch={dispatch} />
              </div>
            </div>
            <Toasts s={run} dispatch={dispatch} />
            <Shop s={run} dispatch={dispatch} />
            <CoreChoice s={run} dispatch={dispatch} />
            <BanSymbol s={run} dispatch={dispatch} />
            <PromotionChoice s={run} dispatch={dispatch} />
            <WaveResult s={run} dispatch={dispatch} />
            <RunEnd s={run} originite={runEndOriginite} onExit={exitRun} />
            <PauseMenu
              open={pauseOpen && run.phase !== "over" && run.phase !== "victory"}
              originite={originiteFor(run)}
              onResume={() => {
                if (run.phase === "battle" && run.paused) dispatch({ type: "TOGGLE_PAUSE" });
                setPauseOpen(false);
              }}
              onGiveUp={giveUp}
            />
          </div>
        )}
      </div>
    </div>
  );
}
