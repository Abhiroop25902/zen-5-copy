import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { stripTypeScriptTypes } from "node:module";

const source = stripTypeScriptTypes(readFileSync(new URL("../src/input.ts", import.meta.url), "utf8"))
  .replace("export function createInput", "function createInput") + "\nwindow.ArenaInput = { createInput };";

function setup() {
  class Element extends EventTarget {
    constructor(rect = { left: 0, top: 0, width: 72, height: 72 }) {
      super();
      const classes = new Set();
      const captures = new Set();
      this.offsetWidth = rect.width;
      this.classList = { add: name => classes.add(name), remove: name => classes.delete(name) };
      this.style = {
        setProperty(name, value) { this[name] = value; },
        removeProperty(name) { delete this[name]; }
      };
      this.getBoundingClientRect = () => rect;
      this.setPointerCapture = id => captures.add(id);
      this.hasPointerCapture = id => captures.has(id);
      this.releasePointerCapture = id => captures.delete(id);
    }

    contains(node) { return node === this; }
  }

  const window = new EventTarget();
  const document = new EventTarget();
  const moveZone = new Element({ left: 40, top: 20, width: 300, height: 220 });
  const joystick = new Element();
  const thumb = new Element({ width: 22 });
  const buttons = { attack: new Element(), rush: new Element(), bell: new Element() };
  const screen = new Element();
  screen.dataset = { mode: "play" };
  const nodes = {
    screen, "move-zone": moveZone, joystick, "joystick-thumb": thumb,
    "touch-attack": buttons.attack, "touch-rush": buttons.rush, "touch-bell": buttons.bell
  };
  screen.contains = node => Object.values(nodes).includes(node);
  document.getElementById = id => nodes[id];

  const pad = {
    index: 0, connected: false, mapping: "standard", axes: [0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false }))
  };
  const modes = [];
  runInNewContext(source, { window, document, navigator: { getGamepads: () => [pad] }, HTMLButtonElement: Element });
  const input = window.ArenaInput.createInput({ onModeChange: (mode, family) => modes.push({ mode, family }) });

  function dispatch(node, type, { target, timeStamp, ...fields }) {
    const event = new Event(type, { cancelable: true });
    Object.defineProperty(event, "isTrusted", { value: true });
    if (target) Object.defineProperty(event, "target", { value: target });
    if (timeStamp !== undefined) Object.defineProperty(event, "timeStamp", { value: timeStamp });
    Object.assign(event, fields);
    node.dispatchEvent(event);
    return event;
  }

  function pointer(target, type, id, x, y, details = {}) {
    const fields = { pointerType: "touch", pointerId: id, clientX: x, clientY: y, button: 0, ...details };
    dispatch(target, type, fields);
    dispatch(window, type, { ...fields, target });
  }

  const key = (type, code, fields) => dispatch(window, type, { code, ...fields });
  const touch = (type, targets) => dispatch(document, type, { touches: targets.map(target => ({ target })) });
  const mode = () => modes.at(-1)?.mode ?? null;
  const controllerFamily = () => modes.at(-1)?.family;
  return { input, key, touch, pointer, moveZone, joystick, thumb, buttons, pad, mode, controllerFamily, screen };
}

test("the floating stick anchors at the first movement touch and stays independent of combat", () => {
  const { input, pointer, moveZone, joystick, thumb, buttons, mode } = setup();
  pointer(buttons.attack, "pointerdown", 1, 600, 190, { isPrimary: true });
  pointer(moveZone, "pointerdown", 2, 100, 150, { isPrimary: false });
  assert.equal(mode(), "touch");
  assert.equal(joystick.style["--stick-origin-x"], "60px");
  assert.equal(joystick.style["--stick-origin-y"], "130px");
  assert.equal(moveZone.hasPointerCapture(2), true);
  const first = input.read();
  assert.equal(first.x, 0);
  assert.equal(first.y, 0);
  assert.equal(first.attackPressed, true);

  pointer(moveZone, "pointermove", 2, 430, 150);
  pointer(buttons.rush, "pointerdown", 3, 500, 180);
  pointer(buttons.bell, "pointerdown", 4, 550, 200);
  const dragging = input.read();
  assert.equal(dragging.x, 1);
  assert.equal(dragging.attackHeld, true);
  assert.equal(dragging.rushPressed, true);
  assert.equal(dragging.bellPressed, true);
  assert.equal(thumb.style["--stick-x"], "25px");
  assert.equal(joystick.style["--stick-origin-x"], "60px");

  pointer(moveZone, "pointerup", 2, 430, 150);
  const lifted = input.read();
  assert.equal(lifted.x, 0);
  assert.equal(lifted.attackHeld, true);
  assert.equal(moveZone.hasPointerCapture(2), false);

  pointer(moveZone, "pointerdown", 5, 160, 100);
  assert.equal(joystick.style["--stick-origin-x"], "120px");
  assert.equal(joystick.style["--stick-origin-y"], "80px");
  pointer(moveZone, "pointermove", 5, 135, 100);
  assert.equal(input.read().x, -1);
  pointer(moveZone, "pointercancel", 5, 135, 100);
  assert.equal(input.read().x, 0);

  pointer(moveZone, "pointerdown", 6, 170, 120);
  input.clear();
  assert.equal(moveZone.hasPointerCapture(6), false);
  assert.equal(buttons.attack.hasPointerCapture(1), false);
  assert.equal(input.read().attackHeld, false);
});

test("the layout follows fresh input while idle controllers, hover, and held inputs leave it alone", () => {
  const { input, key, pointer, moveZone, pad, mode } = setup();
  pad.connected = true;
  input.read();
  assert.equal(mode(), null);
  pad.axes[0] = 0.1;
  pointer(moveZone, "pointermove", 1, 100, 110, { pointerType: "mouse" });
  assert.equal(input.read().x, 0);
  assert.equal(mode(), null);

  key("keydown", "KeyW");
  assert.equal(input.read().y, -1);
  assert.equal(mode(), "keyboard");
  key("keyup", "KeyW");
  pad.axes[0] = 1;
  assert.equal(input.read().x, 1);
  assert.equal(mode(), "gamepad");
  pad.buttons[0].pressed = true;
  assert.equal(input.read().attackPressed, true);

  for (const [code, action] of [["KeyJ", "attackPressed"], ["Space", "attackPressed"], ["KeyQ", "rushPressed"], ["KeyE", "bellPressed"]]) {
    key("keydown", code);
    assert.equal(input.read()[action], true);
    assert.equal(input.read()[action], false);
    assert.equal(mode(), "keyboard");
    key("keyup", code);
  }

  pad.buttons[2].pressed = true;
  pad.buttons[3].pressed = true;
  const skills = input.read();
  assert.equal(skills.rushPressed, true);
  assert.equal(skills.bellPressed, true);
  assert.equal(mode(), "gamepad");
  pad.connected = false;
  assert.equal(input.read().x, 0);
  assert.equal(mode(), "keyboard");
});

test("Continue and movement require fresh controller input after clearing held state", () => {
  const { input, pad, mode } = setup();
  pad.connected = true;
  pad.buttons[9].pressed = true;
  pad.buttons[0].pressed = true;
  pad.buttons[15].pressed = true;
  const first = input.read();
  assert.equal(first.confirmPressed, true);
  assert.equal(first.attackHeld, true);
  assert.equal(first.x, 1);
  assert.equal(mode(), "gamepad");

  input.clear();
  const cleared = input.read();
  assert.equal(cleared.confirmPressed, false);
  assert.equal(cleared.attackHeld, false);
  assert.equal(cleared.x, 0);
  pad.buttons[9].pressed = false;
  pad.buttons[0].pressed = false;
  pad.buttons[15].pressed = false;
  input.read();
  pad.buttons[9].pressed = true;
  assert.equal(input.read().confirmPressed, true);
  assert.equal(input.read().confirmPressed, false);

  pad.connected = false;
  assert.equal(input.read().confirmPressed, false);
  assert.equal(mode(), null);
  pad.connected = true;
  assert.equal(input.read().confirmPressed, false);
  assert.equal(mode(), null);
});

test("Dodge requires fresh directional flicks and survives an ordinary thumb lift", () => {
  const { input, pointer, moveZone } = setup();
  const stick = (type, x, timeStamp, id = 1) => pointer(moveZone, type, id, x, 100, { timeStamp });
  stick("pointerdown", 100, 1);
  stick("pointermove", 120, 30);
  stick("pointermove", 125, 60);
  assert.equal(input.read().dodgeDirection, null);
  stick("pointermove", 101, 100);
  stick("pointermove", 130, 130);
  assert.equal(input.read().dodgeDirection.x, 1);
  assert.equal(input.read().dodgeDirection, null);

  stick("pointermove", 100, 150);
  stick("pointermove", 76, 180);
  stick("pointerup", 76, 200);
  stick("pointerdown", 140, 210, 2);
  stick("pointermove", 115, 240, 2);
  assert.equal(input.read().dodgeDirection.x, -1);
});

test("a slow or mismatched flick pair and cancelled movement leave no Dodge edge", () => {
  const { input, pointer, moveZone } = setup();
  const stick = (type, x, timeStamp, id = 1) => pointer(moveZone, type, id, x, 100, { timeStamp });
  stick("pointerdown", 100, 1);
  stick("pointermove", 125, 30);
  stick("pointermove", 100, 60);
  stick("pointermove", 125, 400);
  assert.equal(input.read().dodgeDirection, null);
  stick("pointermove", 100, 410);
  stick("pointermove", 75, 440);
  assert.equal(input.read().dodgeDirection, null);
  stick("pointermove", 100, 460);
  stick("pointermove", 75, 485);
  stick("pointercancel", 75, 495);
  assert.equal(input.read().dodgeDirection, null);
  stick("pointerdown", 100, 500, 2);
  stick("pointermove", 75, 540, 2);
  assert.equal(input.read().dodgeDirection, null);
  input.clear();
  stick("pointerdown", 100, 560, 3);
  stick("pointermove", 75, 580, 3);
  assert.equal(input.read().dodgeDirection, null);
});

test("pinch prevention is limited to two or more touches involving active gameplay", () => {
  const { touch, buttons, moveZone, screen } = setup();
  assert.equal(touch("touchstart", [buttons.attack]).defaultPrevented, false);
  assert.equal(touch("touchstart", [moveZone]).defaultPrevented, true);
  assert.equal(touch("touchmove", [moveZone]).defaultPrevented, true);
  assert.equal(touch("touchstart", [moveZone, buttons.attack]).defaultPrevented, true);
  assert.equal(touch("touchmove", [buttons.attack, moveZone]).defaultPrevented, true);
  assert.equal(touch("touchmove", [screen, screen]).defaultPrevented, false);
  screen.dataset.mode = "paused";
  assert.equal(touch("touchstart", [moveZone, buttons.attack]).defaultPrevented, false);
});

test("difficulty navigation stays native and pause and controller labels follow fresh input", () => {
  const { input, key, pad, mode, controllerFamily } = setup();
  const radio = { name: "difficulty" };
  assert.equal(key("keydown", "ArrowRight", { target: radio }).defaultPrevented, false);
  assert.equal(input.read().x, 0);
  assert.equal(key("keydown", "Space", { target: radio }).defaultPrevented, false);
  assert.equal(input.read().attackPressed, false);

  key("keydown", "KeyP");
  assert.equal(input.read().pausePressed, true);
  assert.equal(input.read().pausePressed, false);
  key("keydown", "KeyP", { repeat: true });
  assert.equal(input.read().pausePressed, false);

  for (const [id, expected] of [["Xbox Wireless Controller", "xbox"], ["054c-0ce6 Wireless Controller", "playstation"], ["Wireless Controller", "generic"]]) {
    pad.connected = false;
    input.read();
    pad.id = id;
    pad.buttons[9].pressed = false;
    pad.connected = true;
    input.read();
    assert.equal(mode(), "keyboard");
    pad.buttons[9].pressed = true;
    const first = input.read();
    assert.equal(first.pausePressed, true);
    assert.equal(first.confirmPressed, true);
    assert.equal(controllerFamily(), expected);
    assert.equal(input.read().pausePressed, false);
  }
});

test("Rush tracks its owning press, fast release, accessible click, and cancellation", () => {
  const { input, key, pointer, buttons } = setup();
  key("keydown", "KeyQ");
  let state = input.read();
  assert.equal(state.rushPressed, true);
  assert.equal(state.rushHeld, true);
  pointer(buttons.rush, "pointerdown", 1, 500, 180);
  pointer(buttons.rush, "pointerup", 1, 500, 180);
  assert.equal(input.read().rushReleased, false);
  key("keyup", "KeyQ");
  state = input.read();
  assert.equal(state.rushReleased, true);
  assert.equal(state.rushHeld, false);
  assert.equal(input.read().rushReleased, false);

  pointer(buttons.rush, "pointerdown", 2, 500, 180);
  pointer(buttons.rush, "pointerup", 2, 500, 180);
  state = input.read();
  assert.equal(state.rushPressed, true);
  assert.equal(state.rushReleased, true);
  pointer(buttons.rush, "pointerdown", 3, 500, 180);
  input.read();
  pointer(buttons.rush, "pointercancel", 3, 500, 180);
  state = input.read();
  assert.equal(state.rushCanceled, true);
  assert.equal(state.rushReleased, false);

  const click = new Event("click");
  click.detail = 0;
  buttons.rush.dispatchEvent(click);
  state = input.read();
  assert.equal(state.rushPressed, true);
  assert.equal(state.rushReleased, true);
  key("keydown", "KeyQ");
  input.read();
  input.clear();
  key("keyup", "KeyQ");
  state = input.read();
  assert.equal(state.rushCanceled, true);
  assert.equal(state.rushReleased, false);
});

test("L3 and Rush use fresh controller edges and suppress held inputs after clear", () => {
  const { input, pad } = setup();
  pad.connected = true;
  input.read();
  pad.axes[0] = 1;
  pad.buttons[10].pressed = true;
  pad.buttons[2].pressed = true;
  let state = input.read();
  assert.equal(state.x, 1);
  assert.equal(state.dodgePressed, true);
  assert.equal(state.rushPressed, true);
  assert.equal(state.rushHeld, true);
  assert.equal(input.read().dodgePressed, false);
  pad.buttons[2].pressed = false;
  state = input.read();
  assert.equal(state.rushReleased, true);
  pad.buttons[2].pressed = true;
  input.read();
  input.clear();
  state = input.read();
  assert.equal(state.rushCanceled, true);
  assert.equal(state.rushPressed, false);
  assert.equal(state.dodgePressed, false);
  pad.buttons[2].pressed = false;
  pad.buttons[10].pressed = false;
  input.read();
  pad.buttons[10].pressed = true;
  state = input.read();
  assert.equal(state.dodgePressed, true);
  pad.buttons[2].pressed = true;
  input.read();
  pad.connected = false;
  state = input.read();
  assert.equal(state.rushCanceled, true);
  assert.equal(state.rushReleased, false);
});

test("dispose removes input listeners and releases active pointers", () => {
  const { input, key, pointer, buttons } = setup();
  pointer(buttons.rush, "pointerdown", 1, 500, 180);
  input.dispose();
  assert.equal(buttons.rush.hasPointerCapture(1), false);
  input.read();
  key("keydown", "KeyQ");
  assert.equal(input.read().rushPressed, false);
});
