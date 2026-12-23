import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { classes, floors, skills } from "./tower.ts";
import type { Difficulty, HeroClass } from "./tower.ts";

export type GameMode = "title" | "play" | "paused" | "clear" | "won" | "lost";
export interface UIView {
  mode: GameMode;
  heroClass: HeroClass;
  difficulty: Difficulty;
  portrait: boolean;
  health: number;
  maxHealth: number;
  floor: number;
  totalFloors: number;
  enemies: number;
  bossFloor: boolean;
  boss: null | { name: string; health: number; maxHealth: number; status: string; charge: number | null; thresholds: number[] };
  skills: { rush: { label: string }; bell: { label: string } };
  cooldowns: { rush: { remaining: number; total: number }; bell: { remaining: number; total: number } };
  hints: { move: string; attack: string; rush: string; bell: string; spokenAttack?: string; spokenRush?: string; spokenBell?: string; keyboard: boolean };
  notice: string;
  soundEnabled: boolean;
  audioUnlock: boolean;
  fullscreenAvailable: boolean;
  fullscreenActive: boolean;
  clear: { title: string; copy: string };
  result: { title: string; copy: string; heroClass: string; difficulty: string; score: string; best: string;
    v4Best: string; twentyFloorBest: string; fifteenFloorBest: string; legacyBest: string; retry: string; replay: string };
}
export interface UIHandlers {
  start(): void;
  selectClass(heroClass: HeroClass): void;
  selectDifficulty(difficulty: Difficulty): void;
  pause(): void;
  resume(): void;
  advance(): void;
  retry(): void;
  replay(): void;
  reset(): void;
  sound(detail: number): void;
  unlockAudio(): void;
  fullscreen(): void;
}
export const initialView: UIView = {
  mode: "title", heroClass: "paladin", difficulty: "medium", portrait: false,
  health: 100, maxHealth: 100, floor: 1, totalFloors: floors.length, enemies: 0, bossFloor: false, boss: null,
  skills: { rush: { label: skills.rush.label }, bell: { label: skills.bell.label } },
  cooldowns: { rush: { remaining: 0, total: skills.rush.cooldown }, bell: { remaining: 0, total: skills.bell.cooldown } },
  hints: { move: "Move with WASD or the arrow keys.", attack: "J / Space", rush: "Q", bell: "E", keyboard: true },
  notice: "", soundEnabled: true, audioUnlock: false, fullscreenAvailable: false, fullscreenActive: false,
  clear: { title: "", copy: "" },
  result: { title: "", copy: "", heroClass: "", difficulty: "", score: "", best: "",
    v4Best: "", twentyFloorBest: "", fifteenFloorBest: "", legacyBest: "",
    retry: "Retry current floor", replay: "Play Again" }
};

function App({ view, handlers }: { view: UIView; handlers: UIHandlers }) {
  const playing = view.mode === "play";
  const resultVisible = view.mode === "won" || view.mode === "lost";
  const hints = view.hints;
  const classLabel = classes[view.heroClass]?.label ?? "Paladin";
  const rushName = view.skills.rush.label;
  const bellName = view.skills.bell.label;
  const actionLabel = (name: string, binding: string, spoken?: string) => binding ? `${name} (${spoken || binding})` : name;
  const attackLabel = actionLabel("Attack", hints.attack, hints.spokenAttack);
  const rushLabel = actionLabel(rushName, hints.rush, hints.spokenRush);
  const bellLabel = actionLabel(bellName, hints.bell, hints.spokenBell);
  const cooldown = (skill: "rush" | "bell") => {
    const { remaining, total } = view.cooldowns[skill];
    return { text: remaining > 0 ? `${Math.ceil(remaining)}s` : "Ready", progress: total > 0 ? remaining / total : 0, active: remaining > 0 };
  };
  const rush = cooldown("rush");
  const bell = cooldown("bell");
  const style = (progress: number) => ({ "--cooldown-progress": progress } as React.CSSProperties);
  const boss = view.boss;
  const hasLegacy = Boolean(view.result.v4Best || view.result.twentyFloorBest || view.result.fifteenFloorBest || view.result.legacyBest);
  return <main className="playfield" id="playfield" aria-label="The Briar Stair tower">
    <div className="screen" id="screen" data-mode={view.mode} hidden={view.portrait}>
      <canvas id="arena" width="960" height="540" tabIndex={playing ? 0 : -1} aria-label={`The Briar Stair arena. ${hints.move} ${attackLabel}. ${rushLabel}. ${bellLabel}.`}>This game uses Canvas 2D.</canvas>
      <div className="move-zone" id="move-zone" inert={!playing}>
        <div className="joystick" id="joystick" aria-hidden="true"><span className="joystick-thumb" id="joystick-thumb" /></div>
      </div>
      <div className="hud">
        <div className="health">
          <div className="health-title"><span>Health</span><span id="health-value">{view.health} / {view.maxHealth}</span></div>
          <div className={`health-track${view.health <= view.maxHealth * .3 ? " low" : ""}`} id="health-meter" role="meter" aria-label={`${classLabel} health`} aria-valuemin={0} aria-valuemax={view.maxHealth} aria-valuenow={view.health}>
            <span id="health-fill" style={{ width: `${Math.min(100, Math.max(0, 100 * view.health / view.maxHealth))}%` }} />
          </div>
        </div>
        <div className="progress">
          <span id="wave-label">Floor {view.floor} / {view.totalFloors}</span>
          <span id="enemy-count" hidden={view.bossFloor}>{view.enemies} {view.enemies === 1 ? "foe" : "foes"} remaining</span>
        </div>
        <div className="tools" role="group" aria-label="Game controls">
          <button className="toolbar-button" type="button" id="pause" aria-label="Pause" title="Pause (P)" hidden={!playing} onClick={handlers.pause}><span className="pause-icon" aria-hidden="true" /></button>
          <button className="toolbar-button" type="button" id="sound" aria-pressed={view.soundEnabled} aria-label="Sound" title={hints.keyboard ? "Toggle sound (M)" : "Toggle sound"} onClick={e => handlers.sound(e.detail)}><span className="speaker-icon" aria-hidden="true" /><span id="sound-label" className="visually-hidden">{view.soundEnabled ? "Sound on" : "Sound off"}</span></button>
          <button className="toolbar-button" type="button" id="fullscreen" aria-pressed={view.fullscreenActive} title="Toggle fullscreen" hidden={!view.fullscreenAvailable} onClick={handlers.fullscreen}><span className="expand-icon" aria-hidden="true" /><span id="fullscreen-label" className="visually-hidden">{view.fullscreenActive ? "Exit fullscreen" : "Fullscreen"}</span></button>
          <button className="toolbar-button exit-fullscreen" type="button" id="exit-fullscreen" aria-label="Exit fullscreen" title="Exit fullscreen" onClick={handlers.fullscreen}><span className="expand-icon" aria-hidden="true" /></button>
          <button className="toolbar-button" type="button" id="reset" aria-label="Reset to Floor 1" title={hints.keyboard ? "Reset to Floor 1 (R)" : "Reset to Floor 1"} onClick={handlers.reset}><span className="reset-icon" aria-hidden="true">↻</span></button>
        </div>
        <section className="boss-hud" id="boss-hud" aria-label="Boss status" hidden={!boss}>
          <div className="boss-heading"><strong id="boss-name">{boss?.name}</strong><span id="boss-status">{boss?.status}</span></div>
          <div className="boss-track">
            <progress id="boss-health" max={boss?.maxHealth || 1} value={boss?.health || 0} aria-labelledby="boss-name" />
            <div id="boss-thresholds" aria-hidden="true">{boss?.thresholds.map((threshold, index) => <span key={index} style={{ left: `${threshold * 100}%` }} />)}</div>
          </div>
          <progress id="boss-charge" max={1} value={boss?.charge ?? 0} aria-label="Heavy charge" hidden={boss?.charge == null} />
        </section>
      </div>
      <div className="game-notices">
        <p className="wave-notice" id="wave-notice" role="status" hidden={!view.notice}>{view.notice}</p>
        <button className="toolbar-button audio-unlock" type="button" id="audio-unlock" hidden={!view.audioUnlock} onClick={handlers.unlockAudio}>Tap to enable sound</button>
      </div>
      <div className="combat-controls" role="group" aria-label="Combat abilities" inert={!playing}>
        <button className="action-button skill-button" id="touch-bell" type="button" aria-label={bellName} aria-describedby="bell-binding bell-status" title={bellLabel} data-cooldown={bell.active} style={style(bell.progress)}><span>{bellName === "Bellbreaker" ? <>Bell<wbr />breaker</> : bellName}</span><kbd className="action-binding" id="bell-binding">{hints.bell}</kbd><span className="ability-status" id="bell-status">{bell.text}</span></button>
        <button className="action-button skill-button" id="touch-rush" type="button" aria-label={rushName} aria-describedby="rush-binding rush-status" title={rushLabel} data-cooldown={rush.active} style={style(rush.progress)}><span>{rushName}</span><kbd className="action-binding" id="rush-binding">{hints.rush}</kbd><span className="ability-status" id="rush-status">{rush.text}</span></button>
        <button className="action-button attack-button" id="touch-attack" type="button" aria-label="Attack" aria-describedby="attack-binding" title={attackLabel}><span>Attack</span><kbd className="action-binding" id="attack-binding">{hints.attack}</kbd></button>
      </div>
      <section className="outcome" id="start-panel" aria-labelledby="start-title" hidden={view.mode !== "title"}>
        <div className="outcome-card start-card">
          <h1 id="start-title">The Briar Stair</h1>
          <fieldset className="hero-class"><legend>Class</legend><div className="class-options">
            {(["paladin", "wizard"] as const).map(hero => <label key={hero}><input type="radio" name="heroClass" id={`class-${hero}`} value={hero} checked={view.heroClass === hero} onChange={() => handlers.selectClass(hero)} /><span>{classes[hero].label}</span></label>)}
          </div></fieldset>
          <fieldset className="difficulty"><legend>Difficulty</legend><div className="difficulty-options">
            {(["easy", "medium", "hard"] as const).map(level => <label key={level}><input type="radio" name="difficulty" id={`difficulty-${level}`} value={level} checked={view.difficulty === level} onChange={() => handlers.selectDifficulty(level)} /><span>{level[0].toUpperCase() + level.slice(1)}</span></label>)}
          </div></fieldset>
          <button className="primary-button" id="start-game" type="button" onClick={handlers.start}>Start Game</button>
        </div>
      </section>
      <section className="outcome" id="pause-panel" aria-labelledby="pause-title" hidden={view.mode !== "paused"}><div className="outcome-card start-card"><h1 id="pause-title">Paused</h1><button className="primary-button" id="resume" type="button" onClick={handlers.resume}>Resume</button></div></section>
      <section className="outcome" id="clear-panel" aria-labelledby="clear-title" hidden={view.mode !== "clear"}><div className="outcome-card"><h1 id="clear-title">{view.clear.title}</h1><p id="clear-copy">{view.clear.copy}</p><button className="primary-button" id="continue-floor" type="button" onClick={handlers.advance}>Continue</button></div></section>
      <section className="outcome" id="outcome" aria-labelledby="outcome-title" hidden={!resultVisible}><div className="outcome-card">
        <h1 id="outcome-title">{view.result.title}</h1><p id="outcome-copy">{view.result.copy}</p>
        <p id="result-meta"><span id="result-class">{view.result.heroClass}</span>{view.result.heroClass && view.result.difficulty ? " · " : ""}<span id="result-difficulty">{view.result.difficulty}</span></p>
        <dl className="score-summary" id="score-summary"><div><dt>Run score</dt><dd id="result-score">{view.result.score}</dd></div><div><dt>Personal best</dt><dd id="result-best">{view.result.best}</dd></div></dl>
        <dl className="score-summary" id="legacy-score-summary" hidden={!hasLegacy}>
          <div><dt>v4 25-floor best</dt><dd id="result-v4-best">{view.result.v4Best}</dd></div>
          <div><dt>20-floor best</dt><dd id="result-twenty-floor-best">{view.result.twentyFloorBest}</dd></div>
          <div><dt>15-floor best</dt><dd id="result-fifteen-floor-best">{view.result.fifteenFloorBest}</dd></div>
          <div><dt>10-floor best</dt><dd id="result-legacy-best">{view.result.legacyBest}</dd></div>
        </dl>
        <div className="outcome-actions"><button className="secondary-button" id="retry" type="button" hidden={view.mode === "won"} onClick={handlers.retry}>{view.result.retry}</button><button className="primary-button" id="replay" type="button" onClick={handlers.replay}>{view.result.replay}</button></div>
      </div></section>
    </div>
    <p className="rotate-prompt" id="rotate-prompt" tabIndex={-1} hidden={!view.portrait}>Rotate your screen to play</p>
  </main>;
}

export function mountUI(element: HTMLElement, handlers: UIHandlers) {
  const root = createRoot(element);
  flushSync(() => root.render(<App view={initialView} handlers={handlers} />));
  return {
    render(view: UIView) { flushSync(() => root.render(<App view={view} handlers={handlers} />)); },
    destroy() { flushSync(() => root.unmount()); }
  };
}
