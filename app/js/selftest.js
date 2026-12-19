// Catch latency experiment - self-test (key v / Self-test button; index.html?selftest=1).
// Structure of the CSE4330 HW3 selfTest.js / HW4 selftest.js: runSelfTest(ctx) returns
// [{sec, claim, pass}] and main.js prints them. The checks are new.
// Also runs in node (no three.js needed): see the end of this file.
//
// M1-A: task A rules (js/sticks.js SticksSequence) driven by a scripted hand at 90 Hz.
// M2: the delay line (js/delay.js): interpolation, press timing, start-up, prediction, slerp.
// M1-B: task B rules (js/tricatch.js TriThrow): trajectory, spin integration, schedule, colors, judgment, tip velocity.
// M3: headset input (js/input.js sampleXR) with fake WebXR objects: hand choice, hand point, grip, tracking loss.

(function (root) {
  const FRAME = 1000 / 90;

  // Scripted participant. reactMs: grab this long after each drop, at the stick (or offsetX beside it).
  // Returns the finished sequence.
  function runScripted({ reactMs, offsetX = 0, offsetZ = 0, len = 0.40, gap = 0.12, seed = 1, extra = null, maxMs = 30000, cfg = {} }) {
    const T = root.CatchTrials;
    const seq = new root.SticksSequence(Object.assign({ len, gap, intervalMs: 800, gScale: 1, handY: 1.2, rng: T.mulberry32(seed) }, cfg));
    let p = seq.ring.slice();
    const pending = [];
    for (let t = 0; t < maxMs && seq.state !== 'DONE'; t += FRAME) {
      const events = [];
      if (seq.state === 'ACTIVE') {
        for (const s of seq.sticks) {
          if (s.dropAt !== null && !s._planned) { s._planned = true; pending.push({ at: s.dropAt + reactMs, s }); }
        }
        for (let k = pending.length - 1; k >= 0; k--) {
          if (t >= pending[k].at) {
            const s = pending[k].s;
            p = [s.x + offsetX, 1.2, offsetZ];
            events.push({ t, tRaw: t, p: p.slice() });
            pending.splice(k, 1);
          }
        }
      }
      if (extra) extra(seq, t, events, p);
      seq.step(t, { p, speed: 0, events });
    }
    return seq;
  }

  function runSelfTest() {
    const out = [];
    const check = (sec, claim, pass) => out.push({ sec, claim, pass: !!pass });
    const fall = root.SticksFallDist;

    // 1. physics
    const tL = Math.sqrt(2 * 0.40 / 9.81) * 1000;
    check('4.3', `a 40 cm stick falls its own length in ${tL.toFixed(0)} ms (sqrt(2L/g))`, Math.abs(fall(tL, 1) - 0.40) < 1e-9);
    check('4.3', 'gScale 0.5 halves the fall distance', Math.abs(fall(300, 0.5) - fall(300, 1) / 2) < 1e-12);

    // 2. order and timing of the drops
    const s1 = runScripted({ reactMs: 200, seed: 7 });
    const byOrder = s1.sticks.slice().sort((a, b) => a.order - b.order);
    check('4.2', 'the ringed stick drops first', byOrder[0].i === s1.first);
    check('4.2', 'each of the 6 sticks drops exactly once', new Set(byOrder.map(s => s.i)).size === 6 && byOrder.every(s => s.dropAt !== null));
    const gaps = byOrder.slice(1).map((s, k) => s.dropAt - byOrder[k].dropAt);
    check('4.2', `gaps between drops in [800, 1200] ms (got ${gaps.map(g => g.toFixed(0)).join(', ')})`, gaps.every(g => g >= 800 && g <= 1200));

    // 3. a 200 ms hand catches all; rt is the grab time
    const r1 = s1.results();
    check('4.4', '200 ms hand catches 6/6', r1.every(r => r.caught));
    check('4.5', 'rt = 200 ms within one frame for every stick', r1.every(r => r.rt >= 200 && r.rt < 200 + FRAME));
    check('4.5', 'dropDist matches 1/2 g rt^2 (1 mm)', r1.every(r => Math.abs(r.dropDist - fall(r.rt, 1)) < 1e-3));

    // 4. a 350 ms hand misses a 40 cm stick, but rt is still recorded (plan 4.5 note)
    const r2 = runScripted({ reactMs: 350, seed: 7 }).results();
    check('4.5', '350 ms hand catches 0/6 with 40 cm sticks (window 274 ms)', r2.every(r => !r.caught));
    check('4.5', 'missed sticks still get rt ~ 350 ms', r2.every(r => r.rt >= 350 && r.rt < 350 + FRAME));
    const s2 = runScripted({ reactMs: 350, seed: 7 });
    check('4.4', 'late grabs at sticks that went past are "late", not wrong grabs', s2.wrongGrabs.length === 0 && s2.lateGrabs === 6);

    // 5. a longer stick (80 cm, window 400 ms) catches the same 350 ms hand
    const r3 = runScripted({ reactMs: 350, len: 0.80, seed: 7 }).results();
    check('4.5', '350 ms hand catches 6/6 with 80 cm sticks', r3.every(r => r.caught));

    // 6. tolerance: 3 cm beside the axis catches, 5 cm misses
    check('4.4', 'grab 3 cm beside the stick axis catches (tol 3.5 cm)', runScripted({ reactMs: 200, offsetX: 0.03 }).results().every(r => r.caught));
    const r4 = runScripted({ reactMs: 200, offsetX: 0.05 }).results();
    check('4.4', 'grab 5 cm beside the stick axis does not catch', r4.every(r => !r.caught));

    // 6b. headset settings (12-02): radius 2 cm -> 4 cm left-right, depth reach 7 cm front-back
    const hs = { radius: 0.02, tolZ: 0.07 };
    const z6 = runScripted({ reactMs: 200, offsetZ: 0.06, cfg: hs }).results();
    const x5 = runScripted({ reactMs: 200, offsetX: 0.05, cfg: hs }).results();
    const zx = runScripted({ reactMs: 200, offsetX: 0.03, offsetZ: 0.05, cfg: hs }).results();
    check('4.4', 'elliptic zone (4 cm left-right, 7 cm front-back): 6 cm in front catches, 5 cm beside does not, ' +
      '(3, 5) cm outside the ellipse does not; handDz recorded',
      z6.every(r => r.caught && Math.abs(r.handDz - 0.06) < 1e-9 && Math.abs(r.handDx) < 1e-9) &&
      x5.every(r => !r.caught) && zx.every(r => !r.caught));

    // 7. wrong grabs
    let firstWrong = null;
    const s5 = runScripted({
      reactMs: 200, seed: 3,
      extra: (seq, t, events) => {
        if (seq.state === 'ACTIVE' && firstWrong === null && t - seq.tStart > 50) {
          const hanging = seq.sticks.find(s => s.status === 'hanging');
          events.push({ t, tRaw: t, p: [hanging.x, 1.2, 0] });
          events.push({ t, tRaw: t, p: [0.9, 1.2, 0] });
          firstWrong = hanging.i;
        }
      },
    });
    check('4.4', 'grabbing a hanging stick is a wrong grab and leaves it hanging',
      s5.wrongGrabs.some(w => w.kind === 'hanging' && w.stick === firstWrong) && s5.sticks[firstWrong].order > 0);
    check('4.4', 'grabbing empty air is a wrong grab', s5.wrongGrabs.some(w => w.kind === 'empty'));

    // 8. home: moving hand never starts; leaving the ring in the foreperiod goes back home
    {
      const T = root.CatchTrials;
      const seq = new root.SticksSequence({ len: 0.4, gap: 0.12, intervalMs: 800, gScale: 1, handY: 1.2, rng: T.mulberry32(5) });
      for (let t = 0; t < 3000; t += FRAME) seq.step(t, { p: seq.ring, speed: 0.2, events: [] });
      check('4.2', 'a moving hand (0.2 m/s) in the ring never starts the sequence', seq.state === 'HOME');
      let t = 3000;
      for (; seq.state === 'HOME' && t < 5000; t += FRAME) seq.step(t, { p: seq.ring, speed: 0, events: [] });
      const heldMs = t - 3000;
      check('4.2', `holding still starts the foreperiod after ~500 ms (${heldMs.toFixed(0)} ms)`, seq.state === 'FOREPERIOD' && heldMs >= 500 && heldMs < 500 + 2 * FRAME);
      seq.step(t, { p: [seq.ring[0] + 0.1, seq.ring[1], 0], speed: 0, events: [] });
      check('4.2', 'leaving the ring in the foreperiod goes back to HOME', seq.state === 'HOME');
    }
    // ---------------------------------------------------------------- M2: delay line (plan §3.2)
    {
      const DL = root.DelayLine, F = 1000 / 90;
      // 1. a 3 Hz, 10 cm hand oscillation sampled at 90 Hz; the state 50 ms ago is interpolated within 1 mm.
      //    (The plan said 30 Hz; at 90 Hz sampling that is 3 samples per cycle, so linear interpolation
      //    cannot follow it, and no hand moves like that. 3 Hz is a fast real hand.)
      const A = 0.10, w = 2 * Math.PI * 3;
      const line = new DL(256);
      let worst = 0;
      for (let k = 0; k < 400; k++) {
        const t = k * F;
        line.push({ t, p: [A * Math.sin(w * t / 1000), 0, 0], q: null, grip: 0 });
        if (t > 200) {
          const tq = t - 50 + 0.37 * F;   // also between samples
          worst = Math.max(worst, Math.abs(line.at(tq).p[0] - A * Math.sin(w * tq / 1000)));
        }
      }
      check('3.2', `3 Hz motion, state 50 ms ago interpolated within 1 mm (worst ${(worst * 1000).toFixed(2)} mm); buffer wrapped`, worst < 0.001);

      // 2. a press at the first sample >= 1000 ms appears exactly delay later (not earlier, < 1 frame late)
      const ok2 = [0, 25, 50, 100].every(D => {
        const ln = new DL(256);
        let tp = null, shownAt = null;
        for (let k = 0; k < 200 && shownAt === null; k++) {
          const t = k * F, g = t >= 1000 ? 1 : 0;
          if (g && tp === null) tp = t;
          ln.push({ t, p: [0, 0, 0], q: null, grip: g });
          if (ln.at(t - D).grip >= 0.6) shownAt = t;
        }
        return shownAt >= tp + D - 1e-9 && shownAt < tp + D + F;
      });
      check('3.2', 'grip pressed at tp shows up at tp + delay (within one frame) for delay 0/25/50/100 ms', ok2);

      // 3. start-up and empty buffer
      const ln3 = new DL(8);
      const empty = ln3.at(0);
      ln3.push({ t: 500, p: [1, 2, 3], q: null, grip: 1 });
      const early = ln3.at(100), late = ln3.at(900);
      check('3.2', 'empty buffer gives an invalid sample; before the oldest -> oldest position but NOT pressed; delay 0 -> newest',
        !empty.valid && early.valid && early.p[0] === 1 && early.grip === 0 && late.p[2] === 3 && late.grip === 1);

      // 4. constant-velocity prediction on a straight line at 1.5 m/s matches the true current position
      const ln4 = new DL(64), v = 1.5;
      for (let k = 0; k < 30; k++) { const t = k * F; ln4.push({ t, p: [v * t / 1000, 0.2, 0], q: null, grip: 0 }); }
      const tNow = 29 * F, D4 = 100;
      const pr = ln4.predictAt(tNow - D4, D4);
      check('10', `constant-velocity prediction recovers the current position within 0.1 mm (error ${(Math.abs(pr.p[0] - v * tNow / 1000) * 1000).toFixed(3)} mm)`,
        Math.abs(pr.p[0] - v * tNow / 1000) < 1e-4);

      // 5. orientation: halfway between identity and 90 deg about y is 45 deg
      const s5 = Math.SQRT1_2, q = root.DelayMath.slerp([0, 0, 0, 1], [0, s5, 0, s5], 0.5);
      const ang = 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180 / Math.PI;
      check('3.2', `slerp halfway between 0 and 90 deg gives 45 deg (${ang.toFixed(3)})`, Math.abs(ang - 45) < 1e-6);
    }
    // ---------------------------------------------------------------- M1-B: task B rules (plan §5)
    {
      const TT = root.TriThrow, T = root.CatchTrials, Q = root.TriQuat;
      const mk = (seed, color = 0, extra = {}) => new TT(Object.assign({ t0: 0, handY: 1.2, throwDist: 2.5, flightT: 0.9,
        spinRps: 2, callDelay: 0.15, tipTol: 0.06, gScale: 0.7, rng: T.mulberry32(seed), color }, extra));
      const angBetween = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 180 / Math.PI;

      // 1. the parabola computed back from the landing point reaches it after the flight time (several throws)
      let worstEnd = 0;
      for (let s = 1; s <= 20; s++) {
        const th = mk(s), e = th.posAt(th.tRelease + th.T);
        worstEnd = Math.max(worstEnd, Math.hypot(e[0] - th.pT[0], e[1] - th.pT[1], e[2] - th.pT[2]));
      }
      check('5.3', `trajectory from the landing point: p(T) = target within 0.1 mm over 20 throws (worst ${(worstEnd * 1000).toFixed(4)} mm)`, worstEnd < 1e-4);

      // 2. spin by quaternion integration with uneven frames (11.1 / 13.9 ms) matches the closed form after 1 s
      {
        const th = mk(7), steps = [1000 / 90, 1000 / 72];
        let t = th.tRelease, k = 0;
        th.step(t, { p: null, raw: null, events: [] });
        while (t < th.tRelease + 1000) { t = Math.min(th.tRelease + 1000, t + steps[k++ % 2]); th.step(t, { p: null, raw: null, events: [] }); }
        const err = angBetween(th.q, th.quatAt(th.tRelease + 1000));
        const turned = angBetween(th.q, th.q0), expect = (th.omega * 180 / Math.PI) % 360;
        const e2 = Math.min(Math.abs(turned - expect), Math.abs(turned - (360 - expect)));
        check('5.4', `quaternion integration over 1 s matches the closed form within 0.1 deg (err ${err.toFixed(4)} deg, turned ${turned.toFixed(2)} deg)`, err < 0.1 && e2 < 0.1);
      }

      // 3. schedule: hold in [0.8, 2.0] s, release at 35 deg from the thrower's hand, call = release + callDelay
      {
        let ok = true;
        for (let s = 1; s <= 30; s++) {
          const th = mk(s), hold = th.tHoldEnd - 0;
          const pr = th.handPos(th.armAngle(th.tRelease));
          ok = ok && hold >= 800 && hold <= 2000 && Math.abs(th.armAngle(th.tRelease) - 35) < 1e-9 &&
            Math.hypot(pr[0] - th.pR[0], pr[1] - th.pR[1], pr[2] - th.pR[2]) < 1e-9 && Math.abs(th.tCall - th.tRelease - 150) < 1e-9;
        }
        check('5.1', 'hold 0.8-2.0 s; the release happens at 35 deg from the thrower\'s hand; call = release + 150 ms (30 throws)', ok);
        // call jitter (12-06): call - release in [150, 400] ms and spread out; the other draws stay as without jitter
        let inR = true, lo = Infinity, hi = -Infinity, same = true;
        for (let s = 1; s <= 30; s++) {
          const a = mk(s, 0, { callJitter: 0.25 }), b = mk(s), dc = a.tCall - a.tRelease;
          inR = inR && dc >= 150 && dc <= 400; lo = Math.min(lo, dc); hi = Math.max(hi, dc);
          same = same && a.tRelease === b.tRelease && a.pT.every((v, k) => v === b.pT[k]) && a.omega === b.omega;
        }
        check('5.1', `call jitter 0.25 s: call - release in [150, 400] ms (${lo.toFixed(0)}-${hi.toFixed(0)}), spread > 150 ms, other draws unchanged (30 throws)`, inR && hi - lo > 150 && same);
      }

      // 4. colors: every 3 throws use each color once (12 throws -> 4 each)
      {
        const next = root.TriColors.colorBag(T.mulberry32(3)), n = [0, 0, 0];
        for (let i = 0; i < 12; i++) n[next()]++;
        check('5.5', `color order is balanced: 12 throws -> ${n.join('/')}`, n.every(v => v === 4));
      }

      // 5. judgment: called tip -> success, another tip -> color error, 20 cm off -> near miss, nothing -> no grab
      {
        const run = (aim) => {
          const th = mk(11, 1);
          for (let t = 0; th.state !== 'DONE' && t < 8000; t += 1000 / 90) {
            th.step(t, { p: null, raw: null, events: [] });         // advance to t first,
            if (aim && th.state === 'FLIGHT' && t >= th.tRelease + th.T - 50 && !th.outcome)
              th.step(t, { p: null, raw: null, events: [{ t, tRaw: t, p: aim(th) }] });   // then grab at that same t
          }
          return th.result();
        };
        const r1 = run(th => th.tipOf(1)), r2 = run(th => th.tipOf(2)), r3 = run(th => { const p = th.tipOf(1); return [p[0] + 0.2, p[1], p[2]]; }), r4 = run(null);
        check('5.6', `grab at the called tip -> success (${r1.outcome}), at another tip -> color_error (${r2.outcome}, took ${r2.nearestColor}), 20 cm off -> near_miss (${r3.outcome}), no grab -> no_grab (${r4.outcome})`,
          r1.outcome === 'success' && r1.dCalled < 1e-9 && r2.outcome === 'color_error' && r2.nearestColor === 'red' &&
          r3.outcome === 'near_miss' && Math.abs(r3.dCalled - 0.2) < 1e-9 && r4.outcome === 'no_grab');
      }

      // 5a. scoring 1 (2026-12-03): caught within objTol of the center, color = tip nearest at the press
      {
        const run = (aim) => {
          const th = mk(11, 1, { scoring: 1, objTol: 0.15 });
          for (let t = 0; th.state !== 'DONE' && t < 8000; t += 1000 / 90) {
            th.step(t, { p: null, raw: null, events: [] });
            if (th.state === 'FLIGHT' && t >= th.tRelease + th.T - 50 && !th.outcome)
              th.step(t, { p: null, raw: null, events: [{ t, tRaw: t, p: aim(th) }] });
          }
          return th.result();
        };
        const toward = k => th => { const c = th.p, tp = th.tipOf(k); return [0, 1, 2].map(i => c[i] + 0.4 * (tp[i] - c[i])); };
        const s1 = run(toward(1)), s2 = run(toward(2)), s3 = run(th => [th.p[0] + 0.2, th.p[1], th.p[2]]);
        check('5.6', `scoring 1: 5 cm from the center toward the called tip -> ${s1.outcome}, toward another tip -> ${s2.outcome} (${s2.nearestColor}), ` +
          `20 cm from the center -> ${s3.outcome}`,
          s1.outcome === 'success' && Math.abs(s1.dCenter - 0.4 * 0.13) < 1e-9 && s2.outcome === 'color_error' && s2.nearestColor === 'red' &&
          s3.outcome === 'near_miss' && Math.abs(s3.dCenterWin - 0.2) < 1e-9);
        // color tie (12-06): a press between the called tip (1) and another (2), a little nearer the other one,
        // is a success with colorTie 6 cm (tie: true) and a color error without; toward the other tip stays an error
        const runT = (aim, tie) => {
          const th = mk(11, 1, { scoring: 1, objTol: 0.15, colorTie: tie });
          for (let t = 0; th.state !== 'DONE' && t < 8000; t += 1000 / 90) {
            th.step(t, { p: null, raw: null, events: [] });
            if (th.state === 'FLIGHT' && t >= th.tRelease + th.T - 50 && !th.outcome)
              th.step(t, { p: null, raw: null, events: [{ t, tRaw: t, p: aim(th) }] });
          }
          return th.result();
        };
        const between = th => { const c = th.p, a = th.tipOf(1), b = th.tipOf(2);
          return [0, 1, 2].map(i => c[i] + 0.3 * (0.45 * (a[i] - c[i]) + 0.55 * (b[i] - c[i]))); };
        const t1 = runT(between, 0.06), t0 = runT(between, 0), t2 = runT(toward(2), 0.06);
        const gap = r => ((r.dCalled - r.dNearest) * 100).toFixed(1);
        check('5.6', `color tie 6 cm: between two tips (called ${gap(t1)} cm farther) -> ${t1.outcome}${t1.tie ? ' (tie)' : ''}, ` +
          `same with tie 0 -> ${t0.outcome}; toward the other tip (${gap(t2)} cm farther) -> ${t2.outcome}`,
          t1.outcome === 'success' && t1.tie === true && t1.dCalled - t1.dNearest > 0 && t0.outcome === 'color_error' &&
          t2.outcome === 'color_error' && t2.dCalled - t2.dNearest > 0.06 && s1.tie === false);
      }

      // 5c. home ring (2026-12-03): a raw hand that leaves the ring before the call marks an early start
      //     (tLeave = that frame); leaving after the call, or no ring at all, does not
      {
        const home = [0, 1.2, -0.23];
        const run = (leaveAt, cfg) => {
          const th = mk(17, 1, cfg), F = 1000 / 90;
          for (let t = 0; th.state !== 'DONE' && t < 8000; t += F) {
            const away = leaveAt(th) !== null && t >= leaveAt(th);
            th.step(t, { p: null, raw: away ? [0, 1.2, -0.30] : home, events: [] });
          }
          return th.result();
        };
        const e1 = run(th => th.tCall - 100, { home }), e2 = run(th => th.tCall + 150, { home }),
          e3 = run(() => null, { home }), e4 = run(th => th.tCall - 100, {});
        check('5.6', `home ring: leaving 100 ms before the call -> early (tLeave - tCall = ${e1.tLeave === null ? '-' : Math.round(e1.tLeave - e1.tCall)} ms), ` +
          `150 ms after -> ${e2.early}, staying -> ${e3.early}, no ring -> ${e4.early}`,
          e1.early && e1.tLeave - e1.tCall >= -100 && e1.tLeave - e1.tCall < -100 + 1000 / 90 &&
          !e2.early && !e3.early && !e4.early && e4.home === null);
      }

      // 5b. grab window (b, 2026-11-30): the hand sits where the called tip passed at t1; a press 30 ms
      //     later still catches (within the 40 ms window), a press 60 ms later does not
      {
        const late = (lagMs) => {
          const th = mk(13, 0), F = 1000 / 90;
          let t = 0, handP = null, t1 = null;
          for (; th.state !== 'DONE' && t < 8000; t += F) {
            th.step(t, { p: handP, raw: null, events: [] });
            if (t1 === null && th.state === 'FLIGHT' && t >= th.tRelease + th.T - 100) {
              t1 = t; handP = th.tipOf(0);
              th.step(t, { p: handP, raw: null, events: [] });            // record d = 0 at t1
            }
            if (t1 !== null && t >= t1 + lagMs && !th.outcome)
              th.step(t, { p: handP, raw: null, events: [{ t, tRaw: t, p: handP }] });
          }
          return th.result();
        };
        const r30 = late(30), r60 = late(60);
        check('5.6', `grab window 40 ms: press 30 ms after the tip passed -> ${r30.outcome} (tip ${(r30.dCalled * 100).toFixed(1)} cm away at the press), 60 ms after -> ${r60.outcome}`,
          r30.outcome === 'success' && r30.dCalled > 0.06 && r60.outcome !== 'success');
      }

      // 6. tip velocity (center velocity + omega x arm) matches a finite difference of the tip position
      {
        const th = mk(5, 0), t = th.tRelease + 400, h = 0.01;
        th.q = th.quatAt(t);
        const v = th.tipVel(0, t);
        const a = th.tipOf(0, th.posAt(t - h), th.quatAt(t - h)), b = th.tipOf(0, th.posAt(t + h), th.quatAt(t + h));
        const fd = [0, 1, 2].map(k => (b[k] - a[k]) / (2 * h / 1000));
        const err = Math.hypot(fd[0] - v[0], fd[1] - v[1], fd[2] - v[2]);
        check('5.7', `tip velocity = finite difference within 1 mm/s (|v| ${Math.hypot(...v).toFixed(2)} m/s, err ${(err * 1000).toFixed(3)} mm/s)`, err < 1e-3);
      }
    }
    // ---------------------------------------------------------------- M3: headset input (js/input.js sampleXR)
    {
      const I = root.CatchInput, s45 = Math.SQRT1_2;
      // fake WebXR objects: a right controller turned 90 deg about y (its -Z points to world -X), a left one
      const ref = { name: 'local-floor' };
      const mkSrc = (handedness, pos, ori, grip) => ({ handedness, gripSpace: { pos, ori }, gamepad: { buttons: [{ value: 0 }, { value: grip }] } });
      const right = mkSrc('right', { x: 0, y: 1.2, z: -0.5 }, { x: 0, y: s45, z: 0, w: s45 }, 0.8);
      const left = mkSrc('left', { x: -0.3, y: 1.1, z: -0.4 }, { x: 0, y: 0, z: 0, w: 1 }, 0.1);
      const frame = (sources, lost = false) => ({
        session: { inputSources: sources },
        getPose: (space, r) => (lost || r !== ref ? null : { transform: { position: space.pos, orientation: space.ori }, emulatedPosition: false }),
      });
      const ctxR = { P: { hand: 0 }, renderer: { xr: { isPresenting: true, getReferenceSpace: () => ref } } };
      const ctxL = { P: { hand: 1 }, renderer: { xr: { isPresenting: true, getReferenceSpace: () => ref } } };
      const a = I.sampleXR(ctxR, 1000, frame([left, right]));
      check('3.1', `right hand chosen; hand point 3 cm along the grip's -Z (turned 90 deg -> world -X): [${a.p.map(v => v.toFixed(3))}], grip ${a.grip}`,
        a.valid && Math.abs(a.p[0] + 0.03) < 1e-9 && Math.abs(a.p[1] - 1.2) < 1e-9 && Math.abs(a.p[2] + 0.5) < 1e-9 && a.grip === 0.8 && a.source === 'xr-right');
      const b = I.sampleXR(ctxL, 1000, frame([right, left]));
      check('3.1', `left hand chosen with P.hand = 1: point 3 cm ahead of the unturned grip [${b.p.map(v => v.toFixed(3))}], grip ${b.grip}`,
        b.valid && Math.abs(b.p[0] + 0.3) < 1e-9 && Math.abs(b.p[2] + 0.43) < 1e-9 && b.grip === 0.1);
      const m0 = I.stats.missingHand, l0 = I.stats.lostFrames;
      const c = I.sampleXR(ctxL, 1000, frame([right]));
      const d = I.sampleXR(ctxR, 1000, frame([right], true));
      check('3.1', 'only the other hand present -> invalid (no silent switch), counted; tracking lost -> invalid but grip still read, counted',
        !c.valid && I.stats.missingHand === m0 + 1 && !d.valid && d.grip === 0.8 && I.stats.lostFrames === l0 + 1);
    }

    // M4 (2026-12-03): block order (Williams Latin square, plan §3.4), block seeds, parameter lock
    {
      const T = root.CatchTrials;
      const rows = [1, 2, 3, 4].map(p => T.blockOrder(p).slice(0, 4).map(b => b[1]));
      const plan = [[0, 25, 100, 50], [25, 50, 0, 100], [50, 100, 25, 0], [100, 0, 50, 25]];
      const eachPos = [0, 1, 2, 3].every(i => new Set(rows.map(r => r[i])).size === 4);
      const pairs = new Set(rows.flatMap(r => [0, 1, 2].map(i => `${r[i]}>${r[i + 1]}`)));
      check('3.4', `block order = the plan's table (P1 ${rows[0]}, P2 ${rows[1]} ...): every delay once per position, ` +
        `all ${pairs.size} ordered neighbour pairs different (12 = balanced first-order carryover)`,
        JSON.stringify(rows) === JSON.stringify(plan) && eachPos && pairs.size === 12 && rows.every(r => new Set(r).size === 4));
      const o1 = T.blockOrder(1), o2 = T.blockOrder(2), o5 = T.blockOrder(5);
      check('3.4', 'odd participants A then B, even ones B then A, both tasks the same delay order; P5 = P1; pilot (0) = P1',
        o1.length === 8 && o1.slice(0, 4).every(b => b[0] === 'A') && o1.slice(4).every(b => b[0] === 'B') &&
        o2.slice(0, 4).every(b => b[0] === 'B') && JSON.stringify(o1.slice(0, 4).map(b => b[1])) === JSON.stringify(o1.slice(4).map(b => b[1])) &&
        JSON.stringify(o5) === JSON.stringify(o1) && JSON.stringify(T.blockOrder(0)) === JSON.stringify(o1));
      const r1 = T.mulberry32(T.blockSeed(3, 2)), r2 = T.mulberry32(T.blockSeed(3, 2)), r3 = T.mulberry32(T.blockSeed(3, 3));
      const a1 = [r1(), r1(), r1()], a2 = [r2(), r2(), r2()], a3 = [r3(), r3(), r3()];
      check('3.4', `seed = participant x 1000 + block (${T.blockSeed(3, 2)}): same seed, same draws; next block, others`,
        T.blockSeed(3, 2) === 3002 && a1.every((v, i) => v === a2[i]) && a1.some((v, i) => v !== a3[i]));
      if (typeof lockedNow === 'function') {
        const run = { running: 1 }, idle = { running: 0 };
        check('3.7', 'during a block every parameter but running and rating is locked; none is locked between blocks',
          lockedNow(run, 'delayMs') && lockedNow(run, 'task') && lockedNow(run, 'participant') && lockedNow(run, 'stickLen') &&
          !lockedNow(run, 'running') && !lockedNow(run, 'rating') && !lockedNow(idle, 'delayMs'));
      }
    }
    return out;
  }

  root.runSelfTest = runSelfTest;

  // node: node app/js/selftest.js  (loads trials.js and sticks.js next to this file)
  if (typeof window === 'undefined' && typeof require !== 'undefined' && require.main === module) {
    const path = require('path');
    require('vm').runInThisContext(require('fs').readFileSync(path.join(__dirname, 'params.js'), 'utf8'));   // lockedNow
    require(path.join(__dirname, 'trials.js'));
    require(path.join(__dirname, 'delay.js'));
    require(path.join(__dirname, 'tricatch.js'));
    require(path.join(__dirname, 'input.js'));
    require(path.join(__dirname, 'sticks.js'));
    const res = runSelfTest();
    for (const r of res) console.log(`${r.pass ? 'PASS' : 'FAIL'} [${r.sec}] ${r.claim}`);
    const n = res.filter(r => r.pass).length;
    console.log(`${n} / ${res.length}`);
    process.exit(n === res.length ? 0 : 1);
  }
})(typeof window !== 'undefined' ? window : globalThis);
