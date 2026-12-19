// Catch latency experiment - the shown hand and grip events (implementation plan §3.3, §6.2).
// Every frame: raw sample (input.js or the scripted bot) -> delay line (delay.js) -> shown hand
// -> grip edge on the SHOWN grip -> events for the task.
//
// M2 (2026-11-30): shown = delayLine.at(tFrame - P.delayMs); with P.predict the shown position is
// pushed ahead by the same horizon (constant-velocity prediction, plan §10).
//   - The task judges with the shown hand and the shown (delayed) grip, so the button is delayed
//     together with the pose (decision 2026-11-20).
//   - "Hold still" uses the RAW speed, so the delay never changes when a trial starts.
//   - Each grip event carries two times: t (frame time when the delayed press arrives) and tRaw
//     (when the real hand pressed). t - tRaw = delay (+ less than one frame). Reaction time and
//     movement time are measured on the raw side (plan §6.1).
// index.html?ghost=1 also draws the raw hand as a faint wire ball (checking only, not for participants).

(function (root) {
  const PRESS = 0.6, RELEASE = 0.3;   // grip hysteresis (plan §3.1)
  const SPEED_ALPHA = 0.5;            // smoothing of the raw speed estimate
  const GHOST = typeof location !== 'undefined' && new URLSearchParams(location.search).has('ghost');

  const line = new root.DelayLine(256);
  let mesh = null, ghost = null, lastRaw = null, speed = 0;
  let shownPressed = false, rawPressed = false;
  const rawPressTimes = [];           // recent raw press times, newest last

  function init(ctx) {
    const { THREE, scene } = ctx;
    mesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.85, roughness: 0.5 }));
    mesh.visible = false;
    scene.add(mesh);
    if (GHOST) {
      ghost = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.5 }));
      ghost.visible = false;
      scene.add(ghost);
    }
  }

  // reset the delay line, e.g. when a block starts (plan §3.2: the delay only changes between blocks)
  function reset() { line.clear(); lastRaw = null; speed = 0; shownPressed = false; rawPressed = false; rawPressTimes.length = 0; }

  function update(ctx, tFrame, xrFrame) {
    const P = ctx.P || {};
    // ctx.handOverride(tFrame): a scripted hand (index.html?bot=ms, js/sticks.js) replaces the raw input;
    // everything after this line (delay, grip edges, drawing) is the same as for a real hand.
    const raw = ctx.handOverride ? ctx.handOverride(tFrame)
      : root.CatchInput ? root.CatchInput.sample(ctx, tFrame, xrFrame) : { t: tFrame, valid: false, p: null, grip: 0 };

    // raw speed and raw press times
    if (raw.valid && lastRaw && lastRaw.valid && raw.t > lastRaw.t) {
      const d = Math.hypot(raw.p[0] - lastRaw.p[0], raw.p[1] - lastRaw.p[1], raw.p[2] - lastRaw.p[2]);
      speed = SPEED_ALPHA * (d / ((raw.t - lastRaw.t) / 1000)) + (1 - SPEED_ALPHA) * speed;
    }
    if (raw.valid) {
      if (!rawPressed && raw.grip >= PRESS) { rawPressed = true; rawPressTimes.push(raw.t); if (rawPressTimes.length > 32) rawPressTimes.shift(); }
      else if (rawPressed && raw.grip <= RELEASE) rawPressed = false;
      lastRaw = raw;
      line.push({ t: raw.t, p: raw.p.slice(), q: raw.q ? raw.q.slice() : null, grip: raw.grip });
    }

    // shown hand: the hand as it was delayMs ago (optionally predicted forward)
    const delayMs = Math.max(0, +P.delayMs || 0);
    const tq = tFrame - delayMs;
    const shown = P.predict && delayMs > 0 ? line.predictAt(tq, delayMs) : line.at(tq);

    // grip events on the shown (delayed) grip
    const events = [];
    if (!shownPressed && shown.valid && shown.grip >= PRESS) {
      shownPressed = true;
      let tRaw = null;                                 // the real press this delayed press comes from
      for (let i = rawPressTimes.length - 1; i >= 0; i--) if (rawPressTimes[i] <= tq + 1e-6) { tRaw = rawPressTimes[i]; break; }
      events.push({ t: tFrame, p: shown.p.slice(), tRaw: tRaw === null ? shown.srcT : tRaw });
    } else if (shownPressed && shown.valid && shown.grip <= RELEASE) {
      shownPressed = false;
    }

    mesh.visible = !!shown.valid;
    if (shown.valid) {
      mesh.position.set(shown.p[0], shown.p[1], shown.p[2]);
      mesh.material.color.setHex(shownPressed ? 0xffb347 : 0x7fd4ff);
      mesh.scale.setScalar(shownPressed ? 0.75 : 1);
    }
    if (ghost) {
      ghost.visible = !!raw.valid;
      if (raw.valid) ghost.position.set(raw.p[0], raw.p[1], raw.p[2]);
    }
    return { raw, shown, pressed: shownPressed, speed, events, tq, delayMs };
  }

  root.CatchHand = { init, update, reset, _line: line };
})(typeof window !== 'undefined' ? window : globalThis);
