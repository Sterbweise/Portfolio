// src/utils/kitty-life.ts: the cat's day, in the contact section.
//
// It sleeps, breathing, its z's rising (a pointer moving nearby only turns an
// ear); now and then it wakes by itself. A click on it wakes it; a click while
// it is awake sends it back to sleep.
// Awake, it sits up and turns its head to look straight out at us; then it
// idles: looks about, follows the pointer, blinks, twitches an ear, gives a
// slow contented squint. After a while it lies back down and sleeps.
//
// This is only the pose over time; utils/kitty.ts draws.

import { frame, type Pose, type View } from "./kitty";

type State = "sleep" | "wake" | "idle" | "settle";

const ease = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function live(el: HTMLElement, view: View) {
  let state: State = "sleep";
  let since = 0; // seconds in this state
  let clock = 0; // seconds alive (only while it is seen)
  let napFor = rand(8, 16); // the first nap is short, so a visitor sees it wake
  let idleFor = 12;

  // the pose, eased toward its targets
  let sit = 0, lie = 1, gaze = 0, look = 0, ears = 0.8, eye = 0, earFlick = 0;
  let happyUntil = 0, blinkUntil = 0, nextBlink = 3, nextTwitch = 0;
  let mark = "", markUntil = 0;
  // what it is idly doing: looking at us, or off at something
  let aim = { gaze: 1, look: 0 }, nextAim = 0;

  // ---- the pointer ----
  const mouse = { x: -1e4, y: -1e4, t: -9 };
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = clock; }, { passive: true });
  /** Is this point on the cat itself (a drawn cell, or right beside one), not the space round it or its z's? */
  function onCat(x: number, y: number) {
    for (const [dx, dy] of [[0, 0], [-4, 0], [4, 0], [0, -5], [0, 5]]) {
      const hit = document.elementFromPoint(x + dx, y + dy);
      if (hit && hit !== el && el.contains(hit) && /^k[0-3e]$/.test(hit.className)) return true;
    }
    return false;
  }
  // a click on the cat: asleep, it wakes; awake, it lies back down
  el.addEventListener("click", (e) => {
    if (!onCat(e.clientX, e.clientY)) return;
    if (state === "sleep" || state === "settle") { go("wake"); say("!", 0.8); }
    else go("settle");
  });
  // the hand only over the cat
  el.addEventListener("pointermove", (e) => { el.style.cursor = onCat(e.clientX, e.clientY) ? "pointer" : ""; }, { passive: true });
  el.addEventListener("pointerleave", () => (el.style.cursor = ""));

  /** From the pointer to the cat's head, px. */
  function distance() {
    const r = el.getBoundingClientRect();
    return Math.hypot(mouse.x - (r.left + r.width * 0.4), mouse.y - (r.top + r.height * 0.55));
  }

  function go(s: State) {
    state = s;
    since = 0;
    el.dataset.state = s;
    if (s === "idle") { idleFor = rand(10, 18); nextAim = 0; }
    if (s === "sleep") napFor = rand(18, 34);
  }
  function say(m: string, secs: number) { mark = m; markUntil = clock + secs; }

  function think(dt: number) {
    since += dt;
    const near = distance();
    let tSit = 0, tLie = 0, tGaze = 0, tLook = 0, tEars = 1, tEye = 1, rate = 4;

    switch (state) {
      case "sleep":
        tLie = 1; tEye = 0; tEars = 0.8;
        // something moving nearby: an ear turns to it, but the cat sleeps on
        if (clock - mouse.t < 0.2 && near < 520 && clock > nextTwitch) {
          earFlick = Math.random() < 0.5 ? 1 : -1;
          nextTwitch = clock + rand(0.9, 2.2);
        }
        if (since > napFor) go("wake");
        break;

      case "wake":
        // eyes first, then it sits up, then the head turns to us
        tEye = since > 0.35 ? 1 : 0;
        tEars = since > 0.2 ? 1 : 0.8;
        if (since > 0.45) { tSit = 1; rate = 2.6; } else tLie = 1;
        tGaze = since > 1.0 ? 1 : 0;
        if (since > 1.9) go("idle");
        break;

      case "idle": {
        tSit = 1;
        if (clock - mouse.t < 1.2 && near < 600) {
          // follow the pointer: in front of it, in profile; behind or about, it looks out at us
          const r = el.getBoundingClientRect();
          const hx = r.left + r.width * 0.4, hy = r.top + r.height * 0.55;
          const ahead = hx - mouse.x; // the cat faces left
          aim = {
            gaze: ahead > 80 ? 0 : 1,
            look: clamp(Math.atan2(hy - mouse.y, Math.max(60, Math.abs(ahead))), -0.4, 0.45),
          };
          nextAim = clock + rand(1.5, 3);
        } else if (clock > nextAim) {
          const roll = Math.random();
          if (roll < 0.5) aim = { gaze: 1, look: rand(-0.08, 0.08) }; // at us
          else if (roll < 0.8) aim = { gaze: 0, look: rand(-0.25, 0.35) }; // off at something
          else { aim = { gaze: 1, look: 0 }; happyUntil = clock + 1.3; } // a slow, contented blink
          nextAim = clock + rand(2.5, 5);
        }
        tGaze = aim.gaze; tLook = aim.look;
        if (clock > nextTwitch && Math.random() < dt * 0.3) { earFlick = Math.random() < 0.5 ? 1 : -1; nextTwitch = clock + 2; }
        if (since > idleFor && clock - mouse.t > 4) go("settle");
        break;
      }

      case "settle":
        // head back round, lie down, eyes slowly closing
        tLie = since > 0.3 ? 1 : 0; tSit = since > 0.3 ? 0 : 1; rate = 2.4;
        tEye = since > 1.0 ? 0 : 1; tEars = 0.8;
        if (since > 2.0) go("sleep");
        break;
    }

    sit = ease(sit, tSit, rate, dt);
    lie = ease(lie, tLie, rate, dt);
    gaze = ease(gaze, tGaze, 5, dt);
    look = ease(look, tLook, 5, dt);
    ears = ease(ears, tEars, 8, dt);
    eye = ease(eye, tEye, state === "settle" ? 2.5 : 9, dt);
    earFlick = ease(earFlick, 0, 9, dt);
    if (clock > nextBlink && eye > 0.9) { blinkUntil = clock + 0.13; nextBlink = clock + rand(2.5, 6); }
    if (clock > markUntil) mark = "";
  }

  function pose(): Pose {
    return {
      time: clock, sit, lie, gaze, look, ears, earFlick,
      eye: clock < blinkUntil ? 0 : eye,
      happy: clock < happyUntil && state === "idle",
      zzz: state === "sleep",
      mark: mark || undefined,
    };
  }

  // ---- the loop: smooth awake, a gentle 20fps asleep, paused out of sight ----
  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(el);
  let last = performance.now(), drawn = 0;
  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (visible && !document.hidden) {
      clock += dt;
      think(dt);
      if (state !== "sleep" || now - drawn > 50) {
        drawn = now;
        el.innerHTML = frame(pose(), view);
      }
    }
    requestAnimationFrame(tick);
  }
  el.dataset.state = state;
  requestAnimationFrame(tick);
}
