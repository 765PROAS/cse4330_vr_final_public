// Catch latency experiment - task B, three-color catch (implementation plan §5).
//
// Two parts, like task A (js/sticks.js):
//   TriThrow             the rules of one throw, plain JS without three.js (selftest.js drives it in node):
//                        thrower arm schedule, release point, parabola from the landing point,
//                        spin by quaternion integration, grab judgment, result record.
//   CatchTasks.tricatch  the task: places the thrower in front of the participant, draws the thrower
//                        and the object, calls the color, runs throws one after another.
//
// Throw frame ("local"): origin on the floor below the head, x to the participant's right, y up
// (absolute height, m), z toward the participant (forward = -z). The thrower stands at z = -throwDist.
// All times in ms on the frame clock.

(function (root) {
  const G = 9.81;
  const COLORS = ['yellow', 'gray', 'red'];
  const COLOR_KO = { yellow: '노랑', gray: '회색', red: '빨강' };

  // ------------------------------------------------------------- quaternion helpers [x, y, z, w]
  const qmul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const qnorm = q => { const n = Math.hypot(q[0], q[1], q[2], q[3]); return q.map(v => v / n); };
  // rotation by `angle` rad about the unit axis `ax`
  const qaxis = (ax, angle) => { const s = Math.sin(angle / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(angle / 2)]; };
  // rotate vector v by unit quaternion q: v' = q v q*
  function qrot(q, v) {
    const [x, y, z, w] = q;
    const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
  }
  // quaternion that turns unit vector a onto unit vector b
  function qfromTo(a, b) {
    const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (d > 1 - 1e-9) return [0, 0, 0, 1];
    if (d < -1 + 1e-9) return [1, 0, 0, 0];                       // half turn about x
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return qnorm([c[0], c[1], c[2], 1 + d]);
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // ------------------------------------------------------------------ rules
  const RULES = {
    shoulder: [0.22, 1.45],     // m, throwing shoulder (x, y) of the thrower
    armLen: 0.65,               // m, shoulder to hand
    holdMs: [800, 2000],        // thrower holds the object this long (random) before the wind-up
    windMs: 350,                // arm goes back: 20 -> -30 deg
    swingMs: 200,               // arm swings forward: -30 -> 60 deg
    followMs: 400,              // arm comes back: 60 -> 20 deg
    angHold: 20, angBack: -30, angFwd: 60, angRelease: 35,   // deg, shoulder flexion (0 = hanging down)
    targetZ: -0.35,             // m, landing point in front of the head (plan §5.3)
    jitterX: 0.15, jitterY: 0.10,
    objScale: 1.3,              // object size x1.3 (2026-11-30, user): center, arms, tips and tipR
    tipR: 0.10 * 1.3,           // m, center to arm tip (0.13)
    grabWindowMs: 40,           // judgment (b): the called tip only has to come within tipTol of the shown
                                // hand at some frame in the last 40 ms before the press (hand closing time).
                                // The task sets it from P.bWindowMs (12-03: 100 ms)
    scoring: 0,                 // 0: called tip within tipTol (strict, as before). 1 (12-03, the task's default
                                // via P.bScoring): caught = hand within objTol of the object center in the
                                // window; color = the tip nearest the hand at the press
    objTol: 0.15,               // m, scoring 1
    colorTie: 0,                // m, scoring 1 (12-06): the called tip also counts when it is at most this much
                                // farther from the hand than the nearest tip (0 = nearest only, as before)
    // home ring (2026-12-03, plan §6.3 as task A): the hand waits in a ring until the color call, so
    // the reaction is a start from rest and the same speed-threshold onset detection works for both
    // tasks. home = ring center in the throw frame (null: no ring, as before); a raw hand outside
    // homeR before the call marks the throw as an early start (kept, left out of the RT/MT analysis).
    home: null, homeR: 0.05,
    // call jitter (2026-12-06): the call comes U(0, callJitter) s after release + callDelay, so its time
    // cannot be read off the wind-up (pilot: 72% of starts came before the call). 0 = fixed, as before
    callJitter: 0,
    spinJitter: [0.8, 1.2],
    endZ: 0.3, endY: 0.2,       // flight ends behind the head or near the floor
  };

  class TriThrow {
    // cfg: { t0, handY, throwDist, flightT (s), spinRps, callDelay (s), tipTol (m), gScale, rng, color (0..2) }
    constructor(cfg) {
      const c = this.cfg = Object.assign({}, RULES, cfg), T = root.CatchTrials;
      this.color = c.color;
      this.tHoldEnd = c.t0 + T.uniform(c.rng, c.holdMs[0], c.holdMs[1]);
      this.tWindEnd = this.tHoldEnd + c.windMs;
      this.tRelease = this.tWindEnd + c.swingMs * (c.angRelease - c.angBack) / (c.angFwd - c.angBack);
      this.tSwingEnd = this.tWindEnd + c.swingMs;
      this.tCall = this.tRelease + c.callDelay * 1000;
      this.T = c.flightT * 1000;
      this.g = [0, -G * c.gScale, 0];
      // landing point and release point
      this.pT = [T.uniform(c.rng, -c.jitterX, c.jitterX), c.handY + T.uniform(c.rng, -c.jitterY, c.jitterY), c.targetZ];
      this.pR = this.handPos(c.angRelease);
      // initial velocity from the landing point: v0 = (pT - pR - g T^2 / 2) / T   (plan §5.3)
      const Ts = this.T / 1000;
      this.v0 = [0, 1, 2].map(k => (this.pT[k] - this.pR[k] - 0.5 * this.g[k] * Ts * Ts) / Ts);
      // spin: axis = horizontal flight direction, rate = 2 pi spinRps * U(0.8, 1.2)   (plan §5.4)
      const h = Math.hypot(this.v0[0], this.v0[2]) || 1;
      this.axis = [this.v0[0] / h, 0, this.v0[2] / h];
      this.omega = 2 * Math.PI * c.spinRps * T.uniform(c.rng, c.spinJitter[0], c.spinJitter[1]);   // rad/s
      // the object's arms lie in its local xy plane; local +z is turned onto the spin axis, then a random phase
      this.q0 = qmul(qfromTo([0, 0, 1], this.axis), qaxis([0, 0, 1], T.uniform(c.rng, 0, 2 * Math.PI)));
      this.q = this.q0.slice();
      // drawn last so the other draws of a throw stay as before
      if (c.callJitter > 0) this.tCall += T.uniform(c.rng, 0, c.callJitter) * 1000;
      this.p = this.pR.slice();
      this.state = 'HOLD';          // HOLD -> WIND -> FLIGHT -> DONE
      this.lastT = null;
      this.outcome = null;          // 'success' | 'color_error' | 'near_miss' | 'no_grab'
      this.grab = null;             // {tGrabDelayed, tGrabRaw, dCalled, dNearest, nearest, vTip}
      this.minDistRaw = Infinity;
      this.hist = [];               // recent frames {t, d: [distance shown hand -> tip k]} for the grab window
      this.tLeave = null;           // first frame time the raw hand was outside the home ring before the call
    }

    // shoulder flexion (deg) of the throwing arm at time t: hold, wind-up, swing, follow-through
    armAngle(t) {
      const c = this.cfg, lerp = (a, b, u) => a + (b - a) * Math.min(1, Math.max(0, u));
      if (t < this.tHoldEnd) return c.angHold;
      if (t < this.tWindEnd) return lerp(c.angHold, c.angBack, (t - this.tHoldEnd) / c.windMs);
      if (t < this.tSwingEnd) return lerp(c.angBack, c.angFwd, (t - this.tWindEnd) / c.swingMs);
      return lerp(c.angFwd, c.angHold, (t - this.tSwingEnd) / c.followMs);
    }

    // thrower's hand position for a shoulder angle (deg); the arm swings in the y-z plane toward +z
    handPos(angDeg) {
      const c = this.cfg, a = angDeg * Math.PI / 180;
      return [c.shoulder[0], c.shoulder[1] - c.armLen * Math.cos(a), -c.throwDist + c.armLen * Math.sin(a)];
    }

    // closed-form state after release (used for drawing checks and tests; step() integrates instead)
    posAt(t) {
      const s = Math.max(0, t - this.tRelease) / 1000;
      return [0, 1, 2].map(k => this.pR[k] + this.v0[k] * s + 0.5 * this.g[k] * s * s);
    }
    velAt(t) {
      const s = Math.max(0, t - this.tRelease) / 1000;
      return [0, 1, 2].map(k => this.v0[k] + this.g[k] * s);
    }
    quatAt(t) { return qnorm(qmul(qaxis(this.axis, this.omega * Math.max(0, t - this.tRelease) / 1000), this.q0)); }

    // arm tip k (0 yellow, 1 gray, 2 red) for an object at p with orientation q
    tipOf(k, p = this.p, q = this.q) {
      const a = Math.PI / 2 + k * 2 * Math.PI / 3, r = this.cfg.tipR;
      return add(p, qrot(q, [r * Math.cos(a), r * Math.sin(a), 0]));
    }
    tips() { return [0, 1, 2].map(k => this.tipOf(k)); }
    // velocity of tip k at time t: center velocity + omega x (tip - center)
    tipVel(k, t) {
      const w = this.axis.map(v => v * this.omega);
      return add(this.velAt(t), cross(w, this.tipOf(k, [0, 0, 0], this.q)));   // tipOf already applies q
    }

    // hand: { p: shown hand (local) or null, raw: real hand (local) or null, events: [{t, p (local), tRaw}] }
    step(t, hand) {
      if (this.state === 'DONE') return;
      // early start: the real hand left the home ring before the color call
      if (this.cfg.home && hand.raw && this.tLeave === null && t < this.tCall &&
          dist(hand.raw, this.cfg.home) > this.cfg.homeR) this.tLeave = t;
      if (t < this.tHoldEnd) { this.state = 'HOLD'; this.p = this.handPos(this.armAngle(t)); return; }
      if (t < this.tRelease) { this.state = 'WIND'; this.p = this.handPos(this.armAngle(t)); return; }
      if (this.state !== 'FLIGHT') { this.state = 'FLIGHT'; this.lastT = this.tRelease; this.q = this.q0.slice(); }
      // integrate the orientation with the angular velocity, as with a gyroscope:
      //   q <- exp(omega_world * dt / 2) (x) q      (exact for a constant omega)
      const dt = (t - this.lastT) / 1000;
      if (dt > 0) this.q = qnorm(qmul(qaxis(this.axis, this.omega * dt), this.q));
      this.lastT = t;
      this.p = this.posAt(t);
      const called = this.tipOf(this.color);
      if (hand.raw) this.minDistRaw = Math.min(this.minDistRaw, dist(hand.raw, called));
      const W = this.cfg.grabWindowMs;
      if (hand.p) this.hist.push({ t, d: this.tips().map(tp => dist(hand.p, tp)), c: dist(hand.p, this.p) });
      while (this.hist.length && this.hist[0].t < t - W - 50) this.hist.shift();
      for (const ev of hand.events) {                  // the first grab during the flight decides (plan §5.6)
        if (this.outcome) break;
        const d = this.tips().map(tp => dist(ev.p, tp));                  // at the press itself
        const dc = dist(ev.p, this.p);                                     // to the object center
        // judgment (b): smallest distance to each tip (and to the center) over the frames of the last W ms
        const win = this.hist.filter(h => h.t >= ev.t - W && h.t <= ev.t).concat([{ d, c: dc }]);
        const dWin = [0, 1, 2].map(k => Math.min(...win.map(x => x.d[k])));
        const cWin = Math.min(...win.map(x => x.c));
        let nearest;
        if (this.cfg.scoring === 1) {
          // two steps: caught if the hand came within objTol of the center; the color is the tip
          // nearest the hand at the press, or the called tip when it is within colorTie of that one (12-06)
          nearest = d.indexOf(Math.min(...d));
          const colorOk = nearest === this.color || d[this.color] - d[nearest] <= this.cfg.colorTie;
          this.outcome = cWin > this.cfg.objTol ? 'near_miss' : colorOk ? 'success' : 'color_error';
        } else {
          nearest = dWin.indexOf(Math.min(...dWin));
          this.outcome = dWin[nearest] > this.cfg.tipTol ? 'near_miss' : nearest === this.color ? 'success' : 'color_error';
        }
        this.grab = { tGrabDelayed: ev.t, tGrabRaw: ev.tRaw, dCalled: d[this.color], dNearest: d[nearest], nearest,
          dCalledWin: dWin[this.color], dNearestWin: dWin[nearest], dCenter: dc, dCenterWin: cWin,
          vTip: this.tipVel(this.color, t), carry: [this.p[0] - ev.p[0], this.p[1] - ev.p[1], this.p[2] - ev.p[2]] };
      }
      if (this.outcome) { this.state = 'DONE'; return; }
      if (this.p[2] > this.cfg.endZ || this.p[1] < this.cfg.endY) { this.outcome = 'no_grab'; this.state = 'DONE'; }
    }

    // per-throw record (plan §5.7); grab time = from the color call to the (delayed) grab
    result() {
      const g = this.grab;
      return {
        color: COLORS[this.color], tRelease: this.tRelease, tCall: this.tCall, flightT: this.cfg.flightT,
        callDelay: this.cfg.callDelay, callJitter: this.cfg.callJitter,
        spin: this.omega, target: this.pT.slice(), outcome: this.outcome,
        tGrabDelayed: g ? g.tGrabDelayed : null, tGrabRaw: g ? g.tGrabRaw : null,
        grabFromCall: g ? g.tGrabDelayed - this.tCall : null,
        dCalled: g ? g.dCalled : null, dNearest: g ? g.dNearest : null, nearestColor: g ? COLORS[g.nearest] : null,
        dCalledWin: g ? g.dCalledWin : null, grabWindowMs: this.cfg.grabWindowMs,
        scoring: this.cfg.scoring, objTol: this.cfg.objTol, colorTie: this.cfg.colorTie,
        tie: !!(g && this.outcome === 'success' && g.nearest !== this.color),   // success by colorTie only
        home: this.cfg.home, early: this.tLeave !== null, tLeave: this.tLeave,
        dCenter: g ? g.dCenter : null, dCenterWin: g ? g.dCenterWin : null,
        vTip: g ? g.vTip : null, minDistRaw: isFinite(this.minDistRaw) ? this.minDistRaw : null,
      };
    }
  }

  // balanced color order: every 3 throws use each color once, in a random order
  function colorBag(rng) {
    let bag = [];
    return () => { if (!bag.length) bag = root.CatchTrials.shuffle(rng, [0, 1, 2]); return bag.pop(); };
  }

  root.TriThrow = TriThrow;
  root.TriRules = RULES;
  root.TriColors = { COLORS, COLOR_KO, colorBag };
  root.TriQuat = { qmul, qnorm, qaxis, qrot, qfromTo };

  // ------------------------------------------------------------------- task
  if (typeof window === 'undefined') return;   // node (self-test): rules only
  const DESKTOP_SHIFT = 0.60;   // m, on the PC the scene is pushed this far ahead so the catch zone fits the screen
  const FEEDBACK_MS = 1500;
  // home ring (2026-12-03): 12 cm lower and 12 cm nearer than the landing area, so every catch is a reach
  const HOME_OFFSET = [0, -0.12, 0.12];
  const HOME_HOLD_MS = 300;     // the hand rests this long in the ring, then the thrower starts
  const BOT_ONSET_MS = 200;     // scripted hand: leaves the ring this long after the call (ground truth)
  const minJerk = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u));
  const URLP = new URLSearchParams(location.search);
  const BOT_MS = +(URLP.get('bot') || 0);   // B bot: presses at the called tip just before arrival (see botSample)

  // color call: recorded words (audio/<color>.ogg) scheduled with Web Audio; if a file cannot be decoded
  // (the files are empty until they are recorded, M3), the browser's speech synthesis says the word
  // (timing not exact; the method is recorded with each throw)
  const audio = {
    ctx: null, buffers: {}, ready: false,
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      for (const c of COLORS) {
        fetch(`audio/${c}.ogg`).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b))
          .then(buf => { this.buffers[c] = buf; }).catch(() => { this.buffers[c] = null; });
      }
    },
    // play the word for `color` at frame-clock time tCall (same clock as performance.now())
    schedule(color, tCall) {
      const wait = Math.max(0, tCall - performance.now());
      const buf = this.buffers[color];
      if (this.ctx && buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf; src.connect(this.ctx.destination);
        src.start(this.ctx.currentTime + wait / 1000);
        return 'webaudio';
      }
      if (window.speechSynthesis) {
        setTimeout(() => {
          const u = new SpeechSynthesisUtterance(COLOR_KO[color]); u.lang = 'ko-KR'; u.rate = 1.3;
          window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
        }, wait);
        return 'speech';
      }
      return 'none';
    },
  };

  const task = {
    root: null, frame: null, thrower: null, arm: null, obj: null, tipMeshes: [], board: null,
    phase: 'CALIBRATE', handY: 1.2, eyeY: 1.6, throw: null, count: 0, feedbackUntil: 0, last: null,
    home: null, homeSince: null, botTruth: [],
    tally: { success: 0, color_error: 0, near_miss: 0, no_grab: 0 },

    init(ctx) {
      const { THREE, scene } = ctx;
      this.THREE = THREE; this.ctx = ctx;
      this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root);
      this.root.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.9));
      const dl = new THREE.DirectionalLight(0xffffff, 0.7); dl.position.set(0.5, 3, 1.5); this.root.add(dl);
      this.root.add(new THREE.GridHelper(20, 40, 0x5a6b8c, 0x2c3550));
      this.frame = new THREE.Group(); this.root.add(this.frame);

      // thrower: basic shapes, no face (plan §5.1)
      const mat = new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: 0.8 });
      const cyl = (r, h) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), mat);
      const th = this.thrower = new THREE.Group();
      const body = cyl(0.18, 0.7); body.position.y = 1.2; th.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), mat); head.position.y = 1.68; th.add(head);
      for (const sx of [-0.1, 0.1]) { const leg = cyl(0.07, 0.85); leg.position.set(sx, 0.425, 0); th.add(leg); }
      const still = cyl(0.045, RULES.armLen); still.position.set(-RULES.shoulder[0], RULES.shoulder[1] - RULES.armLen / 2, 0); th.add(still);
      this.arm = new THREE.Group(); this.arm.position.set(RULES.shoulder[0], RULES.shoulder[1], 0);   // pivot at the shoulder
      const upper = cyl(0.045, RULES.armLen); upper.position.y = -RULES.armLen / 2; this.arm.add(upper);
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), mat); fist.position.y = -RULES.armLen; this.arm.add(fist);
      th.add(this.arm);
      this.frame.add(th);

      // object: black center, three arms, colored tips (plan §5.2)
      this.obj = new THREE.Group();
      const S = RULES.objScale;   // all object sizes x1.3 (tipR already includes it)
      this.obj.add(new THREE.Mesh(new THREE.SphereGeometry(0.02 * S, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })));
      const tipColor = [0xffd400, 0x9aa0a6, 0xe53935];
      for (let k = 0; k < 3; k++) {
        const a = Math.PI / 2 + k * 2 * Math.PI / 3, dir = [Math.cos(a), Math.sin(a)];
        const armM = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, 0.08 * S, 10), new THREE.MeshStandardMaterial({ color: 0x222222 }));
        armM.position.set(dir[0] * 0.06 * S, dir[1] * 0.06 * S, 0); armM.rotation.z = a - Math.PI / 2; this.obj.add(armM);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.02 * S, 16, 12), new THREE.MeshStandardMaterial({ color: tipColor[k], roughness: 0.4 }));
        tip.position.set(dir[0] * RULES.tipR, dir[1] * RULES.tipR, 0); this.obj.add(tip); this.tipMeshes.push(tip);
      }
      this.frame.add(this.obj);

      // home ring (2026-12-03)
      this.ring = new THREE.Mesh(new THREE.TorusGeometry(RULES.homeR, 0.004, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0x5bd18b }));
      this.ring.visible = false;
      this.frame.add(this.ring);

      // result board, to the side of the thrower at eye height
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192;
      this.boardCtx = cv.getContext('2d'); this.boardTex = new THREE.CanvasTexture(cv);
      this.board = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.13), new THREE.MeshBasicMaterial({ map: this.boardTex, transparent: true }));
      this.frame.add(this.board);

      this.rng = root.CatchTrials.mulberry32((Date.now() ^ 0x5bd1e995) & 0xffffffff);
      this.nextColor = colorBag(this.rng);
      window.addEventListener('pointerdown', () => audio.unlock());      // Web Audio needs a user gesture
      ctx.renderer.xr.addEventListener('sessionstart', () => audio.unlock());
      if (BOT_MS > 0) this.botFn = t => this.botSample(t);
    },

    // M4 (2026-12-03): a planned block draws its throws and colors from a fixed seed (js/blocks.js)
    reseed(seed) { this.rng = root.CatchTrials.mulberry32(seed); this.nextColor = colorBag(this.rng); },

    // The scripted hand belongs to the active task only (see sticks.js setActive).
    setActive(on) {
      this.root.visible = on;
      if (on) { this.phase = 'CALIBRATE'; this.throw = null; this.placed = false; }
      if (this.botFn) {
        if (on) this.ctx.handOverride = this.botFn;
        else if (this.ctx.handOverride === this.botFn) this.ctx.handOverride = null;
      }
    },

    // throw frame from the head pose; on the PC pushed ahead by DESKTOP_SHIFT.
    // In the headset the pose comes from the WebXR viewer pose of this frame (as in sticks.js, 7.9.1):
    // three.js's XR camera holds no pose on the first frames. Returns false while there is no pose.
    place(ctx, xrFrame) {
      const THREE = this.THREE;
      const pos = new THREE.Vector3(), dir = new THREE.Vector3();
      if (ctx.renderer.xr.isPresenting) {
        const ref = ctx.renderer.xr.getReferenceSpace();
        const vp = xrFrame && ref ? xrFrame.getViewerPose(ref) : null;
        if (!vp) return false;
        const o = vp.transform.orientation, tp = vp.transform.position;
        pos.set(tp.x, tp.y, tp.z);
        dir.set(0, 0, -1).applyQuaternion(new THREE.Quaternion(o.x, o.y, o.z, o.w));
      } else {
        ctx.camera.getWorldPosition(pos); ctx.camera.getWorldDirection(dir);
      }
      dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
      const d = ctx.renderer.xr.isPresenting ? 0 : DESKTOP_SHIFT;
      this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
      this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
      this.frame.updateMatrixWorld();
      this.eyeY = pos.y;
      const P = ctx.P;
      this.thrower.position.z = -P.throwDist;
      this.board.position.set(-0.85, this.eyeY - 0.05, -Math.min(1.6, P.throwDist));
      // the mouse hand moves in the plane of the landing points
      const point = new THREE.Vector3(0, 0, RULES.targetZ).applyMatrix4(this.frame.matrixWorld);
      ctx.handPlane = { point, normal: new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion) };
      return true;
    },

    // home ring center in the throw frame. On the PC the mouse hand moves in the landing plane, so the
    // ring stays in that plane there (no depth offset).
    homeAt(ctx) {
      const z = ctx.renderer.xr.isPresenting ? RULES.targetZ + HOME_OFFSET[2] : RULES.targetZ;
      return [HOME_OFFSET[0], this.handY + HOME_OFFSET[1], z];
    },

    toLocal(p) { const v = new this.THREE.Vector3(p[0], p[1], p[2]); this.frame.worldToLocal(v); return [v.x, v.y, v.z]; },

    newThrow(ctx, t) {
      const P = ctx.P;
      this.thrower.position.z = -P.throwDist;
      this.throw = new TriThrow({ t0: t, handY: this.handY, throwDist: P.throwDist, flightT: P.flightT, spinRps: P.spinRps,
        callDelay: P.callDelay, callJitter: P.callJitter, tipTol: P.tipTol, gScale: P.gScale, rng: this.rng, color: this.nextColor(),
        scoring: P.bScoring, objTol: P.objTol, colorTie: P.colorTie, grabWindowMs: P.bWindowMs, home: this.home });
      this.callScheduled = false; this.callMethod = null;
      this.count++;
    },

    update(ctx, t, xrFrame) {
      if (!this.placed) this.placed = this.place(ctx, xrFrame);
      const hand = ctx.hand || { shown: { valid: false }, raw: { valid: false }, events: [] };
      // M4: between blocks (js/blocks.js) nothing is thrown; the board shows the pause text
      if (ctx.pause) {
        this.obj.visible = false; this.ring.visible = false; this.drawArm(RULES.angHold); this.text(ctx.pause.lines);
        return;
      }
      if (this.phase === 'CALIBRATE') {
        this.text(['손을 가슴 앞 편한 높이에 두고 그립', '(PC: 그 높이에서 클릭)']);
        this.drawArm(RULES.angHold); this.obj.visible = false; this.ring.visible = false;
        if (hand.events.length && hand.shown.valid) {
          this.handY = Math.min(1.6, Math.max(0.8, hand.events[0].p[1]));
          this.place(ctx, xrFrame); this.home = this.homeAt(ctx);
          this.phase = 'HOME'; this.homeSince = null;
        }
        return;
      }
      // HOME (2026-12-03): wait until the shown hand rests in the ring for HOME_HOLD_MS, then throw
      if (this.phase === 'RUN' && this.throw.state === 'DONE' && t >= this.feedbackUntil) { this.phase = 'HOME'; this.homeSince = null; }
      if (this.phase === 'HOME') {
        const inRing = hand.shown.valid && dist(this.toLocal(hand.shown.p), this.home) <= RULES.homeR;
        this.homeSince = inRing ? (this.homeSince === null ? t : this.homeSince) : null;
        this.ring.visible = true; this.ring.position.set(this.home[0], this.home[1], this.home[2]);
        this.ring.material.color.setHex(inRing ? 0x2f8f57 : 0x5bd18b);
        this.drawArm(RULES.angHold); this.obj.visible = false;
        this.text(['초록 고리에 손을 두고 기다리기', '색을 부르면 그 색 끝을 잡기']);
        if (inRing && t - this.homeSince >= HOME_HOLD_MS) { this.phase = 'RUN'; this.newThrow(ctx, t); this.text([]); }
        else return;
      }
      const cur = this.throw;
      if (cur.state !== 'DONE') {
        const shownL = hand.shown.valid ? this.toLocal(hand.shown.p) : null;
        const rawL = hand.raw && hand.raw.valid ? this.toLocal(hand.raw.p) : null;
        const evs = hand.events.map(e => ({ t: e.t, tRaw: e.tRaw, p: this.toLocal(e.p) }));
        cur.step(t, { p: shownL, raw: rawL, events: cur.state === 'FLIGHT' || t >= cur.tRelease ? evs : [] });
        if (!this.callScheduled && t >= cur.tRelease) {             // schedule the call at the release
          this.callMethod = audio.schedule(COLORS[cur.color], cur.tCall); this.callScheduled = true;
        }
        if (cur.state === 'DONE') this.finish(cur, t);
        else this.text([]);
      }
      // draw: the ring stays until the call, red once the hand left it early
      this.ring.visible = cur.state !== 'DONE' && t < cur.tCall;
      this.ring.material.color.setHex(cur.tLeave !== null ? 0xe53935 : 0x2f8f57);
      this.drawArm(cur.armAngle(t));
      // after the throw is decided: a caught object follows the shown hand; a missed one flies on
      // (closed form) until it passes the participant, so it never freezes in the air
      let p = cur.p, q = cur.q, vis = true;
      if (cur.state === 'DONE') {
        if (cur.outcome === 'success' && hand.shown.valid) {
          const h = this.toLocal(hand.shown.p), c = cur.grab.carry;
          p = [h[0] + c[0], h[1] + c[1], h[2] + c[2]];
        } else if (cur.outcome !== 'success') {
          p = cur.posAt(t); q = cur.quatAt(t);
          vis = p[2] < RULES.endZ + 0.5 && p[1] > 0;
        }
        vis = vis && t < this.feedbackUntil;
      }
      this.obj.visible = vis;
      this.obj.position.set(p[0], p[1], p[2]);
      this.obj.quaternion.set(q[0], q[1], q[2], q[3]);
    },

    drawArm(angDeg) { this.arm.rotation.x = -angDeg * Math.PI / 180; },

    finish(th, t) {
      const r = th.result();
      r.callMethod = this.callMethod;
      this.last = r; this.tally[r.outcome]++;
      // M4: one record per throw (plan §7.2)
      if (window.CatchLog) CatchLog.trial('B', [Object.assign({ throw: this.count }, r, { handY: this.handY })]);
      if (root.CatchBooth) CatchBooth.result(this.ctx, 'B', r, t);     // booth mode (12-03)
      this.feedbackUntil = t + FEEDBACK_MS;
      const ko = COLOR_KO[r.color], cm = v => (v === null ? '-' : `${(v * 100).toFixed(0)} cm`);
      const head = { success: `성공 · ${ko}`, color_error: `색 오류 · ${COLOR_KO[r.nearestColor]}을(를) 잡음`,
        near_miss: r.scoring === 1 ? `빗나감 · 물체 중심에서 ${cm(r.dCenterWin)}` : `빗나감 · ${ko} 끝에서 ${cm(r.dCalled)}`,
        no_grab: `놓침 · ${ko}` }[r.outcome];
      const time = (r.grabFromCall === null ? '' : ` · 호출부터 ${Math.round(r.grabFromCall)} ms`) + (r.early ? ' · 먼저 출발' : '');
      const tl = this.tally;
      // the current delay is shown outside blocks, so a delay left over from an earlier test is visible;
      // never during a block: the participant must not know the block's delay (plan §9.2; fixed 12-03)
      const dn = this.ctx.P.running ? '' : `지연 ${this.ctx.P.delayMs} ms · `;
      this.text([head + time, `${dn}성공 ${tl.success} · 색 오류 ${tl.color_error} · 빗나감 ${tl.near_miss} · 놓침 ${tl.no_grab}`]);
      console.log(`[tricatch] throw ${this.count}`, r);
    },

    text(lines) {
      const key = lines.join('\n');
      if (key === this.lastText) return;
      this.lastText = key;
      const g = this.boardCtx, w = g.canvas.width, h = g.canvas.height;
      g.clearRect(0, 0, w, h);
      if (lines.length) {
        g.fillStyle = 'rgba(20,26,42,0.85)'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#e8eaee'; g.font = '600 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        lines.forEach((s, k) => g.fillText(s, w / 2, h / 2 + (k - (lines.length - 1) / 2) * 64));
      }
      this.boardTex.needsUpdate = true;
    },

    // scripted hand for task B: rests in the home ring; BOT_ONSET_MS after the call it leaves along a
    // minimum-jerk path and reaches, 20 ms before the planned arrival, the place where the CALLED tip is
    // at that moment; there it presses for 30 ms. With a delay the press arrives later while the object
    // flies on, so the miss distance shows the "tip speed x delay" effect (plan §5.7). It never corrects
    // for the delay, so its onset (botTruth) is the same at every delay: ground truth for analysis/onset.py.
    botSample(t) {
      if (!this.root.visible) return { t, valid: false, p: null, grip: 0, source: 'bot' };
      // calibration grips at the hand height, not in the ring (12 cm lower): from the ring every new
      // calibration lowered handY by 12 cm (found 2026-12-03, sim_blocks.js rerun)
      let p = this.home && this.phase !== 'CALIBRATE' ? this.home.slice() : [0, this.handY, RULES.targetZ], grip = 0;
      // calibration: press on the first 3 of every 40 frames (frame count, as in sticks.js). A clock-based
      // rule (t % 400 < 40) missed its 40 ms slot when frames came sparsely or unevenly (found 2026-11-30
      // in headless Edge: the bot never left calibration).
      this.botFrames = (this.botFrames || 0) + 1;
      if (this.phase === 'CALIBRATE') grip = this.botFrames % 40 < 3 ? 1 : 0;
      else if (this.throw && this.throw.state !== 'DONE') {
        const th = this.throw, tPress = th.tRelease + th.T - 20, tOn = th.tCall + BOT_ONSET_MS;
        if (!this.botAt || this.botAt.th !== th) {
          this.botAt = { th, p: th.tipOf(th.color, th.posAt(tPress), th.quatAt(tPress)), t: tPress, tOn };
          this.botTruth.push({ throw: this.count, onset: tOn, pressRaw: tPress });
          if (this.botTruth.length > 200) this.botTruth.shift();
        }
        const b = this.botAt, from = this.home || p;
        const u = minJerk((t - b.tOn) / Math.max(1, b.t - b.tOn));
        p = from.map((v, k) => v + (b.p[k] - v) * u);
        grip = t >= b.t && t < b.t + 30 ? 1 : 0;
      } else if (this.phase === 'RUN' && this.botAt && this.throw && this.botAt.th === this.throw) p = this.botAt.p;
      // (in HOME, after the feedback, the bot is back in the ring and waits there for the next throw)
      const v = new this.THREE.Vector3(p[0], p[1], p[2]); this.frame.localToWorld(v);
      return { t, valid: true, p: [v.x, v.y, v.z], grip, source: 'bot' };
    },

    // audio state for the headset status line (M3, guide 7.4): Web Audio state, output latency (s),
    // and how many of the 3 recorded words could be decoded (0 until the files are recorded)
    audioInfo() {
      const c = audio.ctx;
      return {
        state: c ? c.state : 'not started', outputLatency: c && typeof c.outputLatency === 'number' ? c.outputLatency : null,
        baseLatency: c && typeof c.baseLatency === 'number' ? c.baseLatency : null,
        words: COLORS.filter(k => audio.buffers[k]).length, speech: !!window.speechSynthesis,
      };
    },

    status() {
      if (this.phase === 'CALIBRATE') return 'tricatch: waiting for calibration (grip)';
      if (this.phase === 'HOME' && !this.throw) return 'tricatch: waiting in the home ring';
      const tl = this.tally;
      return `tricatch: throw ${this.count}, success ${tl.success}/${this.count - (this.throw && this.throw.state !== 'DONE' ? 1 : 0)}` +
        (this.last ? `, call by ${this.last.callMethod}` : '');
    },
  };

  window.CatchTasks = window.CatchTasks || {};
  window.CatchTasks.tricatch = task;
})(typeof window !== 'undefined' ? window : globalThis);
