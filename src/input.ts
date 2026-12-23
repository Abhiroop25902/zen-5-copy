export interface Direction { x: number; y: number }
export interface InputActions extends Direction {
  attackHeld: boolean; attackPressed: boolean;
  rushPressed: boolean; rushHeld: boolean; rushReleased: boolean; rushCanceled: boolean;
  rushAim: Direction | null; bellPressed: boolean; dodgePressed: boolean; dodgeDirection: Direction | null;
  pausePressed: boolean; confirmPressed: boolean; navigate: number; gamepadActive: boolean;
}
type Action = "attack" | "rush" | "bell" | "confirm" | "dodge";
type Mode = "keyboard" | "touch" | "gamepad";
type Family = "xbox" | "playstation" | "generic";
type InputOptions = {
  onSound?: () => void; onReset?: () => void; onGesture?: (event: Event) => void;
  onClear?: () => void; onModeChange?: (mode: Mode | null, family?: Family) => void;
};

const actionKeys: Record<string, Action> = { KeyJ: "attack", Space: "attack", KeyQ: "rush", KeyE: "bell" };
const moveKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS"]);
const padButtons: Record<Action, number> = { attack: 0, rush: 2, bell: 3, confirm: 9, dodge: 10 };
const still = { x: 0, y: 0 };
const doubleTapWindow = 320;
const quickMoveDuration = 240;
const stickDeadZone = 0.14;
const pulseEnterThreshold = 0.35;
const pulseExitThreshold = 0.2;
const dodgeDirectionDot = Math.SQRT1_2;
const pulseDriftDot = 0.5;
const touchSlop = 8;

function direction(x: number, y: number, deadZone = 0): Direction {
  const length = Math.hypot(x, y);
  if (length <= deadZone) return still;
  const speed = (Math.min(length, 1) - deadZone) / (1 - deadZone);
  return { x: x / length * speed, y: y / length * speed };
}

function findPad() {
  try {
    return Array.from(navigator.getGamepads?.() || [])
      .find(pad => pad?.connected && pad.mapping === "standard") ?? undefined;
  } catch {
    return undefined;
  }
}

function padFamily(id = ""): Family {
  if (/xbox|\b045e\b/i.test(id)) return "xbox";
  if (/playstation|dualsense|dualshock|\b054c\b/i.test(id)) return "playstation";
  return "generic";
}

function padDirection(pad: Gamepad) {
  const pressed = (index: number) => Number(Boolean(pad.buttons[index]?.pressed));
  const dpad = direction(pressed(15) - pressed(14), pressed(13) - pressed(12));
  return dpad !== still ? dpad : direction(pad.axes[0] || 0, pad.axes[1] || 0, 0.18);
}

function pressedPadActions(pad: Gamepad): Action[] {
  return (Object.keys(padButtons) as Action[]).filter(action => pad.buttons[padButtons[action]]?.pressed);
}

export function createInput({ onSound, onReset, onGesture, onClear, onModeChange }: InputOptions) {
  const removers: (() => void)[] = [];
  function listen(target: Window | Document | HTMLElement, type: string, handler: (event: any) => void, options: AddEventListenerOptions = {}) {
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  }
  const screen = document.getElementById("screen")!;
  const moveZone = document.getElementById("move-zone")!;
  const joystick = document.getElementById("joystick")!;
  const thumb = document.getElementById("joystick-thumb")!;
  const buttons = {
    attack: document.getElementById("touch-attack")!,
    rush: document.getElementById("touch-rush")!,
    bell: document.getElementById("touch-bell")!
  };
  const keys = new Set<string>();
  const pressed = new Set<string>();
  const pointers = new Map<number, { action: "attack" | "rush" | "bell"; touch: boolean }>();
  const gameplayTouchZones = [moveZone, ...Object.values(buttons)];
  let stickPointer: number | null = null;
  let stickOrigin: { x: number; y: number; radius: number } | undefined;
  let stick = still;
  let activePulse: { startedAt: number; dir: Direction; valid: boolean } | null = null;
  let lastPulse: { endedAt: number; dir: Direction } | null = null;
  let dodgeDirection: Direction | null = null;
  let blurred = false;
  let padIndex: number | null = null;
  let hasSeenPad = false;
  let padWasMoving = false;
  let lastPadActions: Action[] = [];
  let heldAtClear: Action[] = [];
  let moveHeldAtClear = false;
  let lastNavigation = 0;
  let inputMode: Mode | null = null;
  let inputFamily: Family | undefined;
  let lastNonPadMode: Mode | null = null;
  let rushOwner: { id: string; origin?: Direction; aim: Direction | null } | null = null;
  let releasedRushAim: Direction | null = null;
  let rushPressed = false;
  let rushReleased = false;
  let rushCanceled = false;

  function beginRush(owner: string, origin?: Direction) {
    if (rushOwner !== null) return;
    rushOwner = { id: owner, origin, aim: null };
    rushPressed = true;
  }

  function endRush(owner: string, canceled = false) {
    if (rushOwner?.id !== owner) return;
    releasedRushAim = canceled ? null : rushOwner.aim;
    rushOwner = null;
    if (canceled) {
      rushPressed = rushReleased = false;
      rushCanceled = true;
    } else rushReleased = true;
  }

  function aimRush(event: PointerEvent) {
    if (rushOwner?.id !== `pointer:${event.pointerId}` || !rushOwner.origin) return;
    const x = event.clientX - rushOwner.origin.x;
    const y = event.clientY - rushOwner.origin.y;
    rushOwner.aim = Math.hypot(x, y) > touchSlop ? direction(x, y) : null;
  }

  function setMode(mode: Mode | null, family?: Family) {
    if (mode === inputMode && family === inputFamily) return;
    inputMode = mode;
    inputFamily = family;
    if (mode === "keyboard" || mode === "touch") lastNonPadMode = mode;
    onModeChange?.(mode, family);
  }

  function noteGestureMode(event: Event, mode: Mode) {
    if (event.isTrusted && !blurred && !document.hidden && !screen.hidden) setMode(mode);
  }

  function capturePointer(element: HTMLElement, pointerId: number) {
    try {
      element.setPointerCapture(pointerId);
    } catch {
      // Some touch browsers reject capture during edge gestures or teardown.
    }
  }

  function releasePointer(element: HTMLElement, pointerId: number) {
    try {
      if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
    } catch {
      // Capture may already be gone when reconciling a dropped touch.
    }
  }

  function finishButtonPointer(pointerId: number, canceled: boolean, event?: PointerEvent) {
    const entry = pointers.get(pointerId);
    if (!entry) return;
    const { action } = entry;
    pointers.delete(pointerId);
    if (action === "rush") {
      if (!canceled && event) aimRush(event);
      endRush(`pointer:${pointerId}`, canceled);
    }
    if (![...pointers.values()].some(item => item.action === action)) buttons[action].classList.remove("active");
    releasePointer(buttons[action], pointerId);
  }

  function releaseStick() {
    const pointerId = stickPointer;
    stickPointer = null;
    stickOrigin = undefined;
    stick = still;
    joystick.classList.remove("active");
    thumb.style.removeProperty("--stick-x");
    thumb.style.removeProperty("--stick-y");
    if (pointerId !== null) releasePointer(moveZone, pointerId);
  }

  function resetPad(pad: Gamepad | undefined, suppressHeld: boolean) {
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
    if (rushOwner !== null) endRush(rushOwner.id, true);
    else if (rushPressed || rushReleased) {
      rushPressed = rushReleased = false;
      rushCanceled = true;
    }
    releasedRushAim = null;
    keys.clear();
    pressed.clear();
    releaseStick();
    activePulse = null;
    lastPulse = null;
    dodgeDirection = null;
    const captures = [...pointers];
    pointers.clear();
    for (const [pointerId, { action }] of captures) releasePointer(buttons[action], pointerId);
    for (const button of Object.values(buttons)) button.classList.remove("active");
    resetPad(findPad(), true);
  }

  function resetHeld() {
    clear();
    onClear?.();
  }

  type PadState = { movement: Direction; active?: boolean; attackHeld?: boolean; attackPressed?: boolean;
    dodgePressed?: boolean; bellPressed?: boolean; pausePressed?: boolean; confirmPressed?: boolean; navigate?: number };
  function readPad(): PadState {
    const pad = findPad();
    const index = pad?.index ?? null;
    if (index !== padIndex) {
      if (padIndex !== null) {
        endRush("gamepad", true);
        onClear?.();
      }
      // The browser may only expose a controller when the player first uses it.
      resetPad(pad, hasSeenPad);
    }
    if (!pad) return { movement: still };

    const actions = pressedPadActions(pad);
    const moved = padDirection(pad);
    const edge = (action: Action) => actions.includes(action) && !lastPadActions.includes(action);
    if (edge("rush")) beginRush("gamepad");
    if (!actions.includes("rush") && lastPadActions.includes("rush")) endRush("gamepad");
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
      dodgePressed: edge("dodge"),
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
    const held = (...codes: string[]) => Number(codes.some(code => keys.has(code)));
    const keyboard = direction(
      held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
      held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp")
    );
    const gamepad: PadState = blurred || document.hidden ? { movement: still } : readPad();
    const movement = keyboard !== still ? keyboard : stick !== still ? stick : gamepad.movement;
    const input: InputActions = {
      x: movement.x,
      y: movement.y,
      attackHeld: Boolean(held("KeyJ", "Space") || [...pointers.values()].some(entry => entry.action === "attack") || gamepad.attackHeld),
      attackPressed: pressed.has("attack") || Boolean(gamepad.attackPressed),
      rushPressed,
      rushHeld: rushOwner !== null,
      rushReleased,
      rushCanceled,
      rushAim: rushReleased ? releasedRushAim : rushOwner?.aim ?? null,
      bellPressed: pressed.has("bell") || Boolean(gamepad.bellPressed),
      dodgePressed: pressed.has("dodge") || Boolean(gamepad.dodgePressed),
      dodgeDirection: pressed.has("dodge") ? dodgeDirection : null,
      pausePressed: pressed.has("pause") || Boolean(gamepad.pausePressed),
      confirmPressed: Boolean(gamepad.confirmPressed),
      navigate: gamepad.navigate || 0,
      gamepadActive: Boolean(gamepad.active)
    };
    pressed.clear();
    dodgeDirection = null;
    rushPressed = rushReleased = rushCanceled = false;
    releasedRushAim = null;
    return input;
  }

  listen(window, "keydown", event => {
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
    if ((event.target?.name === "difficulty" || event.target?.name === "heroClass") && (code.startsWith("Arrow") || code === "Space")) {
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
    if (code === "KeyQ") beginRush("keyboard");
    else if (Object.hasOwn(actionKeys, code)) pressed.add(actionKeys[code]);
  });

  listen(window, "keyup", event => {
    keys.delete(event.code);
    if (event.code === "KeyQ") endRush("keyboard");
  });
  listen(window, "blur", () => {
    blurred = true;
    resetHeld();
  });
  listen(window, "focus", () => {
    if (blurred) resetHeld();
    blurred = false;
  });
  listen(document, "visibilitychange", resetHeld);
  listen(window, "pagehide", resetHeld);
  listen(window, "resize", resetHeld);
  listen(window, "pointerdown", event => {
    if (event.isTrusted && event.pointerType === "mouse") onGesture?.(event);
    if (event.button !== 0 || !screen.contains(event.target)) return;
    if (event.pointerType === "mouse") noteGestureMode(event, "keyboard");
    else if (event.pointerType === "touch") noteGestureMode(event, "touch");
  });
  listen(window, "pointerup", event => {
    if (event.isTrusted && event.pointerType !== "mouse") onGesture?.(event);
  });

  function preventGameplayZoom(event: TouchEvent) {
    if (screen.hidden || (screen.dataset?.mode && screen.dataset.mode !== "play")) return;
    if (!event.cancelable) return;
    const touches = Array.from(event.touches);
    if (touches.some(touch => moveZone.contains(touch.target as Node)) ||
        (touches.length >= 2 && touches.some(touch => gameplayTouchZones.some(zone => zone.contains(touch.target as Node))))) {
      event.preventDefault();
    }
  }

  function reconcileTouches(event: TouchEvent, canceled: boolean) {
    const touches = Array.from(event.touches || []);
    if (stickPointer !== null && !touches.some(touch => moveZone.contains(touch.target as Node))) {
      if (!canceled) finishPulse(event.timeStamp);
      else activePulse = lastPulse = null;
      releaseStick();
    }
    const released = [...pointers].filter(([, entry]) =>
      entry.touch && !touches.some(touch => buttons[entry.action].contains(touch.target as Node)));
    for (const [pointerId] of released) finishButtonPointer(pointerId, canceled);
  }

  // Safari can start its gesture recognizer when the other thumb lands on a different control.
  listen(document, "touchstart", preventGameplayZoom, { passive: false });
  listen(document, "touchmove", preventGameplayZoom, { passive: false });
  listen(document, "touchend", event => reconcileTouches(event, false));
  listen(document, "touchcancel", event => reconcileTouches(event, true));
  for (const zone of gameplayTouchZones) {
    listen(zone, "contextmenu", event => event.preventDefault());
  }

  function finishPulse(timeStamp: number) {
    if (!activePulse) return;
    if (activePulse.valid && timeStamp - activePulse.startedAt <= quickMoveDuration) {
      lastPulse = { endedAt: timeStamp, dir: activePulse.dir };
    } else {
      lastPulse = null;
    }
    activePulse = null;
  }

  function updatePulse(dx: number, dy: number, radius: number, timeStamp: number) {
    const length = Math.hypot(dx, dy);
    const norm = length / radius;
    if (activePulse === null) {
      if (norm < pulseEnterThreshold) return;
      const dir = { x: dx / length, y: dy / length };
      if (lastPulse !== null && timeStamp - lastPulse.endedAt <= doubleTapWindow &&
          dir.x * lastPulse.dir.x + dir.y * lastPulse.dir.y >= dodgeDirectionDot) {
        pressed.add("dodge");
        dodgeDirection = dir;
        lastPulse = null;
        activePulse = { startedAt: timeStamp, dir, valid: false };
      } else {
        lastPulse = null;
        activePulse = { startedAt: timeStamp, dir, valid: true };
      }
      return;
    }
    if (norm <= pulseExitThreshold) {
      finishPulse(timeStamp);
    } else if (activePulse.valid) {
      const dir = { x: dx / length, y: dy / length };
      if (dir.x * activePulse.dir.x + dir.y * activePulse.dir.y < pulseDriftDot) {
        activePulse.valid = false;
      }
    }
  }

  function moveStick(event: PointerEvent) {
    if (stickPointer !== event.pointerId) return;
    const { x, y, radius } = stickOrigin!;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    const raw = direction(dx / radius, dy / radius);
    stick = direction(dx / radius, dy / radius, stickDeadZone);
    thumb.style.setProperty("--stick-x", raw.x * radius + "px");
    thumb.style.setProperty("--stick-y", raw.y * radius + "px");
    updatePulse(dx, dy, radius, event.timeStamp);
  }

  listen(window, "pointermove", event => {
    if (event.pointerId === stickPointer) moveStick(event);
    if (pointers.get(event.pointerId)?.action === "rush") aimRush(event);
  });
  for (const type of ["pointerup", "pointercancel"]) {
    listen(window, type, event => {
      if (event.pointerId === stickPointer) {
        if (type === "pointerup") finishPulse(event.timeStamp);
        else activePulse = lastPulse = null;
        releaseStick();
      }
      if (pointers.has(event.pointerId)) finishButtonPointer(event.pointerId, type !== "pointerup", event);
    });
  }

  listen(moveZone, "pointerdown", event => {
    if (event.pointerType !== "touch" || event.button !== 0) return;
    if (stickPointer !== null) {
      let captured = false;
      try { captured = moveZone.hasPointerCapture(stickPointer); } catch { captured = false; }
      if (captured) return;
      activePulse = lastPulse = null;
      releaseStick();
    }
    event.preventDefault();
    capturePointer(moveZone, event.pointerId);
    stickPointer = event.pointerId;
    joystick.classList.add("active");
    const rect = joystick.getBoundingClientRect();
    const radius = Math.max(1, (rect.width - thumb.offsetWidth) / 2);
    stickOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, radius };
    moveStick(event);
  });
  listen(moveZone, "lostpointercapture", event => {
    if (event.pointerId !== stickPointer) return;
    activePulse = lastPulse = null;
    releaseStick();
  });

  for (const [action, button] of Object.entries(buttons) as ["attack" | "rush" | "bell", HTMLElement][]) {
    listen(button, "pointerdown", event => {
      if (event.button !== 0) return;
      event.preventDefault();
      capturePointer(button, event.pointerId);
      pointers.set(event.pointerId, { action, touch: event.pointerType === "touch" });
      button.classList.add("active");
      if (action === "rush") beginRush(`pointer:${event.pointerId}`,
        event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : undefined);
      else pressed.add(action);
    });
    listen(button, "lostpointercapture", event => {
      if (pointers.get(event.pointerId)?.action !== action) return;
      finishButtonPointer(event.pointerId, true);
    });
    listen(button, "click", event => {
      if (event.detail !== 0) return;
      if (action === "rush") {
        beginRush("accessible");
        endRush("accessible");
      } else pressed.add(action);
    });
  }

  return { read, clear, dispose() { clear(); removers.forEach(remove => remove()); } };
}
