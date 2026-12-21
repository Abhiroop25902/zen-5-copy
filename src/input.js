(() => {
  "use strict";

  const actionKeys = { KeyJ: "attack", Space: "attack", KeyQ: "rush", KeyE: "bell" };
  const moveKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS"]);
  const padButtons = { attack: 0, rush: 2, bell: 3, confirm: 9 };
  const still = { x: 0, y: 0 };
  const flickWindow = 320;
  const flickEdge = 0.65;
  const flickNeutral = 0.24;
  const sameFlickDirection = Math.cos(Math.PI / 6);

  function direction(x, y, deadZone = 0) {
    const length = Math.hypot(x, y);
    if (length <= deadZone) return still;
    const speed = (Math.min(length, 1) - deadZone) / (1 - deadZone);
    return { x: x / length * speed, y: y / length * speed };
  }

  function findPad() {
    try {
      return Array.from(navigator.getGamepads?.() || [])
        .find(pad => pad?.connected && pad.mapping === "standard");
    } catch {
      return undefined;
    }
  }

  function padFamily(id = "") {
    if (/xbox|\b045e\b/i.test(id)) return "xbox";
    if (/playstation|dualsense|dualshock|\b054c\b/i.test(id)) return "playstation";
    return "generic";
  }

  function padDirection(pad) {
    const pressed = index => Number(Boolean(pad.buttons[index]?.pressed));
    const dpad = direction(pressed(15) - pressed(14), pressed(13) - pressed(12));
    return dpad !== still ? dpad : direction(pad.axes[0] || 0, pad.axes[1] || 0, 0.18);
  }

  function pressedPadActions(pad) {
    return Object.keys(padButtons).filter(action => pad.buttons[padButtons[action]]?.pressed);
  }

  function create({ onSound, onReset, onGesture, onClear, onModeChange }) {
    const screen = document.getElementById("screen");
    const moveZone = document.getElementById("move-zone");
    const joystick = document.getElementById("joystick");
    const thumb = document.getElementById("joystick-thumb");
    const buttons = {
      attack: document.getElementById("touch-attack"),
      rush: document.getElementById("touch-rush"),
      bell: document.getElementById("touch-bell")
    };
    const keys = new Set();
    const pressed = new Set();
    const pointers = new Map();
    const gameplayTouchZones = [moveZone, ...Object.values(buttons)];
    let stickPointer = null;
    let stickOrigin;
    let stick = still;
    let flickReady = true;
    let firstFlick = null;
    let dodgeDirection = null;
    let blurred = false;
    let padIndex = null;
    let hasSeenPad = false;
    let padWasMoving = false;
    let lastPadActions = [];
    let heldAtClear = [];
    let moveHeldAtClear = false;
    let lastNavigation = 0;
    let inputMode = null;
    let inputFamily;
    let lastNonPadMode = null;

    function setMode(mode, family) {
      if (mode === inputMode && family === inputFamily) return;
      inputMode = mode;
      inputFamily = family;
      if (mode === "keyboard" || mode === "touch") lastNonPadMode = mode;
      onModeChange?.(mode, family);
    }

    function noteGestureMode(event, mode) {
      if (event.isTrusted && !blurred && !document.hidden && !screen.hidden) setMode(mode);
    }

    function releasePointer(element, pointerId) {
      if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
    }

    function releaseStick() {
      const pointerId = stickPointer;
      stickPointer = null;
      stickOrigin = undefined;
      stick = still;
      flickReady = true;
      joystick.classList.remove("active");
      joystick.style.removeProperty("--stick-origin-x");
      joystick.style.removeProperty("--stick-origin-y");
      thumb.style.removeProperty("--stick-x");
      thumb.style.removeProperty("--stick-y");
      if (pointerId !== null) releasePointer(moveZone, pointerId);
    }

    function resetPad(pad, suppressHeld) {
      const index = pad?.index ?? null;
      if (index !== padIndex && inputMode === "gamepad") setMode(lastNonPadMode);
      padIndex = index;
      hasSeenPad ||= Boolean(pad);
      lastPadActions = pad && suppressHeld ? pressedPadActions(pad) : [];
      heldAtClear = lastPadActions;
      moveHeldAtClear = Boolean(pad && suppressHeld && padDirection(pad) !== still);
      padWasMoving = false;
      lastNavigation = 0;
    }

    function clear() {
      keys.clear();
      pressed.clear();
      releaseStick();
      firstFlick = dodgeDirection = null;
      const captures = [...pointers];
      pointers.clear();
      for (const [pointerId, action] of captures) releasePointer(buttons[action], pointerId);
      for (const button of Object.values(buttons)) button.classList.remove("active");
      resetPad(findPad(), true);
    }

    function resetHeld() {
      clear();
      onClear?.();
    }

    function readPad() {
      const pad = findPad();
      const index = pad?.index ?? null;
      if (index !== padIndex) {
        if (padIndex !== null) onClear?.();
        // The browser may only expose a controller when the player first uses it.
        resetPad(pad, hasSeenPad);
      }
      if (!pad) return { movement: still };

      const actions = pressedPadActions(pad);
      const moved = padDirection(pad);
      const edge = action => actions.includes(action) && !lastPadActions.includes(action);
      heldAtClear = heldAtClear.filter(action => actions.includes(action));
      if (moved === still) moveHeldAtClear = false;
      const movement = moveHeldAtClear ? still : moved;
      const dominant = Math.abs(movement.x) > Math.abs(movement.y) ? movement.x : movement.y;
      const navigation = Math.abs(dominant) > 0.55 ? Math.sign(dominant) : 0;
      const state = {
        movement,
        active: moved !== still || actions.length > 0,
        attackHeld: actions.includes("attack") && !heldAtClear.includes("attack"),
        attackPressed: edge("attack"),
        rushPressed: edge("rush"),
        bellPressed: edge("bell"),
        pausePressed: edge("confirm"),
        confirmPressed: edge("attack") || edge("confirm"),
        navigate: navigation !== lastNavigation ? navigation : 0
      };
      const moving = movement !== still;
      if ((moving && !padWasMoving) || actions.some(edge)) setMode("gamepad", padFamily(pad.id));
      padWasMoving = moving;
      lastPadActions = actions;
      lastNavigation = navigation;
      return state;
    }

    function read() {
      const held = (...codes) => Number(codes.some(code => keys.has(code)));
      const keyboard = direction(
        held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
        held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp")
      );
      const gamepad = blurred || document.hidden ? { movement: still } : readPad();
      const movement = keyboard !== still ? keyboard : stick !== still ? stick : gamepad.movement;
      const input = {
        x: movement.x,
        y: movement.y,
        attackHeld: Boolean(held("KeyJ", "Space") || [...pointers.values()].includes("attack") || gamepad.attackHeld),
        attackPressed: pressed.has("attack") || Boolean(gamepad.attackPressed),
        rushPressed: pressed.has("rush") || Boolean(gamepad.rushPressed),
        bellPressed: pressed.has("bell") || Boolean(gamepad.bellPressed),
        dodgeDirection,
        pausePressed: pressed.has("pause") || Boolean(gamepad.pausePressed),
        confirmPressed: Boolean(gamepad.confirmPressed),
        navigate: gamepad.navigate || 0,
        gamepadActive: Boolean(gamepad.active)
      };
      pressed.clear();
      dodgeDirection = null;
      return input;
    }

    window.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const { code } = event;
      if (!event.repeat && event.isTrusted && code !== "Escape") onGesture?.(event);
      if (code === "Tab" && !event.repeat) noteGestureMode(event, "keyboard");
      if (code === "KeyP") {
        event.preventDefault();
        if (!event.repeat) {
          noteGestureMode(event, "keyboard");
          pressed.add("pause");
        }
        return;
      }
      if (event.target?.name === "difficulty" && (code.startsWith("Arrow") || code === "Space")) {
        noteGestureMode(event, "keyboard");
        return;
      }
      if (event.target instanceof HTMLButtonElement) {
        if (code === "Enter" || code === "Space") {
          if (event.repeat) event.preventDefault();
          else noteGestureMode(event, "keyboard");
          return;
        }
        if (code.startsWith("Arrow")) return;
      }
      if (code === "KeyR" || code === "KeyM") {
        if (!event.repeat) {
          noteGestureMode(event, "keyboard");
          (code === "KeyR" ? onReset : onSound)?.();
        }
        return;
      }
      if (!moveKeys.has(code) && !Object.hasOwn(actionKeys, code)) return;
      event.preventDefault();
      if (event.repeat || keys.has(code)) return;
      noteGestureMode(event, "keyboard");
      keys.add(code);
      if (Object.hasOwn(actionKeys, code)) pressed.add(actionKeys[code]);
    });

    window.addEventListener("keyup", event => keys.delete(event.code));
    window.addEventListener("blur", () => {
      blurred = true;
      resetHeld();
    });
    window.addEventListener("focus", () => {
      if (blurred) resetHeld();
      blurred = false;
    });
    document.addEventListener("visibilitychange", resetHeld);
    window.addEventListener("resize", resetHeld);
    window.addEventListener("pointerdown", event => {
      if (event.isTrusted && event.pointerType === "mouse") onGesture?.(event);
      if (event.button !== 0 || !screen.contains(event.target)) return;
      if (event.pointerType === "mouse") noteGestureMode(event, "keyboard");
      else if (event.pointerType === "touch") noteGestureMode(event, "touch");
    });
    window.addEventListener("pointerup", event => {
      if (event.isTrusted && event.pointerType !== "mouse") onGesture?.(event);
    });

    function preventGameplayZoom(event) {
      if (screen.hidden || (screen.dataset?.mode && screen.dataset.mode !== "play")) return;
      if (event.touches.length < 2 || !event.cancelable) return;
      if (Array.from(event.touches).some(touch => gameplayTouchZones.some(zone => zone.contains(touch.target)))) {
        event.preventDefault();
      }
    }

    // Safari can start its gesture recognizer when the other thumb lands on a different control.
    document.addEventListener("touchstart", preventGameplayZoom, { passive: false });
    document.addEventListener("touchmove", preventGameplayZoom, { passive: false });

    function readFlick(vector, timestamp) {
      const length = Math.hypot(vector.x, vector.y);
      if (length <= flickNeutral) flickReady = true;
      if (!flickReady || length < flickEdge) return;
      flickReady = false;
      const current = { x: vector.x / length, y: vector.y / length };
      if (firstFlick && timestamp - firstFlick.timestamp <= flickWindow &&
          current.x * firstFlick.x + current.y * firstFlick.y >= sameFlickDirection) {
        dodgeDirection = current;
        firstFlick = null;
      } else {
        firstFlick = { ...current, timestamp };
      }
    }

    function moveStick(event) {
      if (stickPointer !== event.pointerId) return;
      const { x, y, radius } = stickOrigin;
      const raw = direction((event.clientX - x) / radius, (event.clientY - y) / radius);
      stick = direction(raw.x, raw.y, 0.08);
      readFlick(raw, event.timeStamp);
      thumb.style.setProperty("--stick-x", raw.x * radius + "px");
      thumb.style.setProperty("--stick-y", raw.y * radius + "px");
    }

    moveZone.addEventListener("pointerdown", event => {
      if (event.pointerType !== "touch" || event.button !== 0 || stickPointer !== null) return;
      event.preventDefault();
      moveZone.setPointerCapture(event.pointerId);
      stickPointer = event.pointerId;
      const { left, top } = moveZone.getBoundingClientRect();
      joystick.style.setProperty("--stick-origin-x", event.clientX - left + "px");
      joystick.style.setProperty("--stick-origin-y", event.clientY - top + "px");
      joystick.classList.add("active");
      const radius = Math.max(1, (joystick.getBoundingClientRect().width - thumb.offsetWidth) / 2);
      stickOrigin = { x: event.clientX, y: event.clientY, radius };
    });
    moveZone.addEventListener("pointermove", moveStick);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      moveZone.addEventListener(type, event => {
        if (event.pointerId !== stickPointer) return;
        if (event.type !== "pointerup") firstFlick = dodgeDirection = null;
        releaseStick();
      });
    }

    for (const [action, button] of Object.entries(buttons)) {
      button.addEventListener("pointerdown", event => {
        if (event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, action);
        button.classList.add("active");
        pressed.add(action);
      });
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
        button.addEventListener(type, event => {
          if (pointers.get(event.pointerId) !== action) return;
          pointers.delete(event.pointerId);
          if (![...pointers.values()].includes(action)) button.classList.remove("active");
          releasePointer(button, event.pointerId);
        });
      }
      button.addEventListener("click", event => {
        if (event.detail === 0) pressed.add(action);
      });
    }

    return { read, clear };
  }

  window.ArenaInput = { create };
})();
