(() => {
  "use strict";

  const actionKeys = { KeyJ: "attack", Space: "attack", KeyQ: "rush", KeyE: "bell" };
  const moveKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS"]);
  const padButtons = { attack: 0, rush: 2, bell: 3, confirm: 9 };
  const still = { x: 0, y: 0 };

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

  function padDirection(pad) {
    const pressed = index => Number(Boolean(pad.buttons[index]?.pressed));
    const dpad = direction(pressed(15) - pressed(14), pressed(13) - pressed(12));
    return dpad !== still ? dpad : direction(pad.axes[0] || 0, pad.axes[1] || 0, 0.18);
  }

  function pressedPadActions(pad) {
    return Object.keys(padButtons).filter(action => pad.buttons[padButtons[action]]?.pressed);
  }

  function create({ onSound, onReset, onGesture, onClear }) {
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
    let stickPointer = null;
    let stick = still;
    let blurred = false;
    let padIndex = null;
    let lastPadActions = [];
    let heldAtClear = [];
    let moveHeldAtClear = false;
    let lastNavigation = 0;

    function releasePointer(element, pointerId) {
      if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
    }

    function releaseStick() {
      const pointerId = stickPointer;
      stickPointer = null;
      stick = still;
      joystick.classList.remove("active");
      thumb.style.removeProperty("--stick-x");
      thumb.style.removeProperty("--stick-y");
      if (pointerId !== null) releasePointer(joystick, pointerId);
    }

    function clear() {
      keys.clear();
      pressed.clear();
      releaseStick();
      const captures = [...pointers];
      pointers.clear();
      for (const [pointerId, action] of captures) releasePointer(buttons[action], pointerId);
      for (const button of Object.values(buttons)) button.classList.remove("active");
      const pad = findPad();
      padIndex = pad?.index ?? null;
      lastPadActions = pad ? pressedPadActions(pad) : [];
      heldAtClear = lastPadActions;
      moveHeldAtClear = Boolean(pad && padDirection(pad) !== still);
      lastNavigation = 0;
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
        padIndex = index;
        lastPadActions = heldAtClear = [];
        moveHeldAtClear = false;
        lastNavigation = 0;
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
        confirmPressed: edge("attack") || edge("confirm"),
        navigate: navigation !== lastNavigation ? navigation : 0
      };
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
        confirmPressed: Boolean(gamepad.confirmPressed),
        navigate: gamepad.navigate || 0,
        gamepadActive: Boolean(gamepad.active)
      };
      pressed.clear();
      return input;
    }

    window.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const { code } = event;
      if (!event.repeat && event.isTrusted && code !== "Escape") onGesture?.(event);
      if (event.target instanceof HTMLButtonElement) {
        if ((code === "Enter" || code === "Space") && event.repeat) event.preventDefault();
        if (code === "Enter" || code === "Space" || code.startsWith("Arrow")) return;
      }
      if (code === "KeyR" || code === "KeyM") {
        if (!event.repeat) (code === "KeyR" ? onReset : onSound)?.();
        return;
      }
      if (!moveKeys.has(code) && !Object.hasOwn(actionKeys, code)) return;
      event.preventDefault();
      if (event.repeat || keys.has(code)) return;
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
    });
    window.addEventListener("pointerup", event => {
      if (event.isTrusted && event.pointerType !== "mouse") onGesture?.(event);
    });

    function moveStick(event) {
      if (stickPointer !== event.pointerId) return;
      const { left, top, width, height } = joystick.getBoundingClientRect();
      const radius = Math.max(1, (width - thumb.offsetWidth) / 2);
      const raw = direction((event.clientX - left - width / 2) / radius, (event.clientY - top - height / 2) / radius);
      stick = direction(raw.x, raw.y, 0.08);
      thumb.style.setProperty("--stick-x", raw.x * radius + "px");
      thumb.style.setProperty("--stick-y", raw.y * radius + "px");
    }

    joystick.addEventListener("pointerdown", event => {
      if (event.button !== 0 || stickPointer !== null) return;
      event.preventDefault();
      joystick.setPointerCapture(event.pointerId);
      stickPointer = event.pointerId;
      joystick.classList.add("active");
      moveStick(event);
    });
    joystick.addEventListener("pointermove", moveStick);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      joystick.addEventListener(type, event => {
        if (event.pointerId === stickPointer) releaseStick();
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
