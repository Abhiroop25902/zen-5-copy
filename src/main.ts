import Phaser from "phaser";
import { arenaAudio } from "./audio.js";
import { createGame } from "./game.ts";
import { createInput } from "./input.ts";
import * as sprites from "./sprites.js";
import * as terrain from "./terrain.js";
import { mountUI } from "./ui.tsx";

const root = document.getElementById("game-root")!;
const arena = createGame({
  document, matchMedia: window.matchMedia.bind(window),
  storage: {
    getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value)
  },
  mount: handlers => mountUI(root, handlers), makeInput: createInput, audio: arenaAudio, sprites, terrain
});

// The procedural art already paints directly to Canvas 2D. Keep it on the Phaser canvas
// so the scene can own the game clock without uploading a full-frame texture each tick.
const game = new Phaser.Game({
  type: Phaser.CANVAS,
  canvas: arena.canvas,
  parent: "screen",
  width: arena.canvas.width,
  height: arena.canvas.height,
  banner: false,
  input: false,
  audio: { noAudio: true },
  disableContextMenu: true,
  clearBeforeRender: false,
  scene: { key: "Arena", update: arena.frame },
  callbacks: { preBoot(game) {
    game.events.on(Phaser.Core.Events.POST_RENDER, arena.render);
    game.events.once(Phaser.Core.Events.DESTROY, arena.destroy);
  } }
});

window.addEventListener("pagehide", event => {
  if (!event.persisted) game.destroy(false);
});
