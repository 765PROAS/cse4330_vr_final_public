// Catch latency experiment - task A, multi drop sticks (implementation plan §4).
//
// Two parts:
//   SticksSequence  the rules of one sequence (6 sticks), plain JS without three.js, so that
//                   selftest.js can drive it with a scripted hand (also from node).
//   CatchTasks.sticks  the task: places the sticks in front of the participant, draws them,
//                   runs sequences one after another, shows the result board.
//
// Stick frame ("local"): x to the participant's right, y up (absolute height, m), z toward the
// participant; the sticks hang in the plane z = 0. All times in ms on the frame clock.

(function (root) {
  const G = 9.81;
  const fallDist = (dtMs, gScale) => (dtMs > 0 ? 0.5 * G * gScale * (dtMs / 1000) ** 2 : 0);

  // ------------------------------------------------------------------ rules
  const RULES = {
    n: 6,               // sticks (decided 2026-11-20)
    radius: 0.015,      // m
    tolH: 0.02,         // m, catch tolerance beyond the radius (pilot) -> 3.5 cm (left-right)
    tolZ: null,         // m, front-back catch reach from the stick axis; null = same as left-right.
                        // The task sets it from P.stickTolZ (12-02): depth is misjudged in the headset
    ringR: 0.04,        // m, home ring
    holdMs: 500,        // hold still this long in the ring
    stillV: 0.05,       // m/s
    foreMs: [1000, 3000],
    intervalExtraMs: 400,   // drop gap = U(stickInterval, stickInterval + 0.4 s)
    bottomBelowHand: 0.03,  // m, the hand point sits 3 cm above the stick's lower end
    attemptWindowMs: 1000,  // a grab up to 1 s after a drop can still be this stick's attempt
  };

  class SticksSequence {
    // cfg: { len, gap, intervalMs, gScale, handY, rng }  (rng from CatchTrials.mulberry32)
    constructor(cfg) {
      this.cfg = Object.assign({}, RULES, cfg);
      const c = this.cfg, T = root.CatchTrials;
      this.first = T.randInt(c.rng, c.n);
      this.sticks = [];
      for (let i = 0; i < c.n; i++) {
        this.sticks.push({
          i, x: (i - (c.n - 1) / 2) * c.gap, y0: c.handY - c.bottomBelowHand, // y0 = lower end at rest
          status: 'hanging', order: null, dropAt: null, yBottom: c.handY - c.bottomBelowHand,
          tGrab: null, tGrabRaw: null, rt: null, handDist: null, dropDist: null, attempt: null,
        });
      }
      this.ring = [this.sticks[this.first].x, c.handY, 0];
      this.state = 'HOME';
      this.stillSince = null;
      this.foreEnd = null;
      this.wrongGrabs = [];   // {t, kind: 'hanging' | 'empty', stick}
      this.lateGrabs = 0;     // grabs just after a stick went past (counted as that stick's attempt)
      this.tStart = null;
    }

    inRing(p, scale = 1) {
      return !!p && Math.hypot(p[0] - this.ring[0], p[1] - this.ring[1], p[2] - this.ring[2]) <= this.cfg.ringR * scale;
    }

    // hand: { p: [x,y,z] local or null, speed: m/s (raw), events: [{t, p (local), tRaw}] }
    step(t, hand) {
      const c = this.cfg, T = root.CatchTrials;
      if (this.state === 'HOME') {
        if (this.inRing(hand.p) && hand.speed < c.stillV) {
          if (this.stillSince === null) this.stillSince = t;
          if (t - this.stillSince >= c.holdMs) {
            this.state = 'FOREPERIOD';
            this.foreEnd = t + T.uniform(c.rng, c.foreMs[0], c.foreMs[1]);
          }
        } else this.stillSince = null;
        return;
      }
      if (this.state === 'FOREPERIOD') {
        if (!this.inRing(hand.p, 1.5)) { this.state = 'HOME'; this.stillSince = null; return; }
        if (t >= this.foreEnd) this.start(t);
        else return;
      }
      if (this.state !== 'ACTIVE') return;

      // drops and positions
      for (const s of this.sticks) {
        if (s.status === 'hanging' && s.dropAt !== null && t >= s.dropAt) s.status = 'falling';
        if (s.status === 'falling' || s.status === 'missed') s.yBottom = s.y0 - fallDist(t - s.dropAt, c.gScale);
      }
      // grabs
      for (const ev of hand.events) this.grab(ev);
      // misses: the top passed the hand (or the floor was reached)
      const handY = hand.p ? Math.min(c.handY, hand.p[1]) : c.handY;
      for (const s of this.sticks) {
        if (s.status !== 'falling') continue;
        if (s.yBottom + c.len < handY || s.yBottom <= 0) s.status = 'missed';
      }
      if (this.sticks.every(s => s.status === 'caught' || (s.status === 'missed' && t - s.dropAt > c.attemptWindowMs))) {
        this.state = 'DONE';
      }
    }

    start(t) {
      const c = this.cfg, T = root.CatchTrials;
      this.state = 'ACTIVE';
      this.tStart = t;
      const rest = T.shuffle(c.rng, this.sticks.map(s => s.i).filter(i => i !== this.first));
      let at = t, order = 0;
      for (const i of [this.first, ...rest]) {
        if (order > 0) at += T.uniform(c.rng, c.intervalMs, c.intervalMs + c.intervalExtraMs);
        this.sticks[i].dropAt = at;
        this.sticks[i].order = order++;
      }
    }

    grab(ev) {
      const c = this.cfg, p = ev.p, tol = c.radius + c.tolH;
      // catch zone seen from above: an ellipse, tol left-right and tolZ front-back (z = depth).
      // horiz(s) is in units of the zone: <= 1 inside. The distance in m is kept for the record.
      const tolZ = c.tolZ === null ? tol : Math.max(tol, c.tolZ);
      const horiz = s => Math.hypot((p[0] - s.x) / tol, p[2] / tolZ);
      const offset = s => ({ h: Math.hypot(p[0] - s.x, p[2]), dx: p[0] - s.x, dz: p[2] });
      const along = s => p[1] >= s.yBottom && p[1] <= s.yBottom + c.len;
      // 1. a falling stick within reach: caught (nearest one)
      let best = null;
      for (const s of this.sticks) {
        if (s.status !== 'falling' || !along(s)) continue;
        const h = horiz(s);
        if (h <= 1 && (!best || h < best.h)) best = { s, h };
      }
      // attempts: the first grab near a dropped stick counts as its attempt (rt even when missed, plan §4.5)
      let attempted = false;
      for (const s of this.sticks) {
        if (s.dropAt === null || ev.t < s.dropAt || ev.t - s.dropAt > c.attemptWindowMs) continue;
        if (s.status === 'caught' || s.attempt) continue;
        if (horiz(s) <= 2) { s.attempt = Object.assign({ t: ev.t, tRaw: ev.tRaw }, offset(s)); attempted = true; }
      }
      if (best) {
        const s = best.s;
        s.status = 'caught';
        s.attempt = Object.assign({ t: ev.t, tRaw: ev.tRaw }, offset(s));
        s.tGrab = ev.t; s.tGrabRaw = ev.tRaw; s.handDist = s.attempt.h;
        s.dropDist = s.y0 - s.yBottom;
        s.carry = [s.x - p[0], s.yBottom - p[1], -p[2]];   // offset from the hand, for drawing
        return 'caught';
      }
      // 2. a stick still hanging: wrong order
      const hanging = this.sticks.find(s => s.status === 'hanging' && along(s) && horiz(s) <= 1);
      // 3. too late for a stick that just went past: its attempt, not a wrong grab
      if (!hanging && attempted) { this.lateGrabs++; return 'late'; }
      this.wrongGrabs.push({ t: ev.t, kind: hanging ? 'hanging' : 'empty', stick: hanging ? hanging.i : null });
      return hanging ? 'hanging' : 'empty';
    }

    // per-stick results (plan §4.5); rt is defined by the grab, caught or not
    results() {
      return this.sticks.slice().sort((a, b) => a.order - b.order).map(s => ({
        stick: s.i, order: s.order, tDrop: s.dropAt,
        tGrabDelayed: s.attempt ? s.attempt.t : null, tGrabRaw: s.attempt ? s.attempt.tRaw : null,
        rt: s.attempt ? s.attempt.t - s.dropAt : null,
        caught: s.status === 'caught', dropDist: s.dropDist, handDist: s.attempt ? s.attempt.h : null,
        handDx: s.attempt ? s.attempt.dx : null, handDz: s.attempt ? s.attempt.dz : null,   // m, left-right / front-back
      }));
    }

    summary() {
      const r = this.results();
      const first = r.find(x => x.order === 0);
      const moving = r.filter(x => x.order > 0 && x.rt !== null).map(x => x.rt);
      const mean = a => (a.length ? a.reduce((u, v) => u + v, 0) / a.length : null);
      return { caught: r.filter(x => x.caught).length, n: r.length, firstRt: first.rt, firstCaught: first.caught,
        movingMeanRt: mean(moving), wrong: this.wrongGrabs.length, late: this.lateGrabs };
    }
  }

  root.SticksSequence = SticksSequence;
  root.SticksRules = RULES;
  root.SticksFallDist = fallDist;

  // ------------------------------------------------------------------- task
  if (typeof window === 'undefined') return;   // node (self-test): rules only
  const DIST = 0.40;          // m, stick plane in front of the head when the hand depth is unknown (plan §4.1)
  const DIST_MIN = 0.45, DIST_MAX = 0.55;   // m, limits of the hand-depth stick plane. Min 0.30 -> 0.45 (12-02): 0.33 felt stuck to the face
  const FOLLOW_DEG = 30;      // deg, before calibration the sticks move back in front only when the gaze is this far off
  const PREVIEW_DIST = 0.55;  // m, headset, before calibration: 0.40 m looked too close
  const FLASH_MS = 1200;      // the home ring pulses this long when it appears
  const DESKTOP_DIST = 0.95;  // m, on the PC: farther, so that the hand, ring and falling sticks fit the screen
  const FEEDBACK_MS = 1800;
  // index.html?bot=200 : a scripted hand that grabs each stick 200 ms after its drop (demo, headless check)
  // index.html?bot=200&smooth=1 : the bot starts moving 200 ms after the drop and reaches the stick
  //   along a minimum-jerk path in BOT_MT_MS, then presses (plan §6.2, §6.5). It never corrects for
  //   the delay, so its reaction and movement times are the same at every delay level: ground truth
  //   for the movement-onset detection (bot.truth).
  const URLP = new URLSearchParams(location.search);
  const BOT_MS = +(URLP.get('bot') || 0);
  const BOT_SMOOTH = URLP.has('smooth');
  const BOT_MT_MS = 250;
  const minJerk = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u));

  const task = {
    root: null, frame: null, meshes: [], ring: null, board: null, boardCtx: null, boardTex: null,
    phase: 'CALIBRATE', handY: 1.2, dist: null, homeT: null, seq: null, seqCount: 0, feedbackUntil: 0, last: null, rng: null, builtLen: null,

    init(ctx) {
      const { THREE, scene } = ctx;
      this.THREE = THREE;
      this.root = new THREE.Group();
      this.root.visible = false;
      scene.add(this.root);
      this.root.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.9));
      const dl = new THREE.DirectionalLight(0xffffff, 0.7);
      dl.position.set(0.5, 3, 1.5);
      this.root.add(dl);
      this.root.add(new THREE.GridHelper(20, 40, 0x5a6b8c, 0x2c3550));   // floor: depth cue

      this.frame = new THREE.Group();          // stick frame, placed in front of the head
      this.root.add(this.frame);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x0b0f18, roughness: 1 }));
      back.position.z = -0.12;
      this.back = back;
      this.frame.add(back);

      this.ring = new THREE.Mesh(new THREE.TorusGeometry(RULES.ringR, 0.004, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0x5bd18b }));
      this.frame.add(this.ring);

      const cv = document.createElement('canvas');
      cv.width = 1024; cv.height = 192;
      this.boardCtx = cv.getContext('2d');
      this.boardTex = new THREE.CanvasTexture(cv);
      this.board = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.105),
        new THREE.MeshBasicMaterial({ map: this.boardTex, transparent: true }));
      this.frame.add(this.board);
      this.rng = root.CatchTrials.mulberry32(Date.now() & 0xffffffff);
      this.ctx = ctx;
      if (BOT_MS > 0) {
        this.bot = { pressUntil: -1, done: new Set(), frames: 0, moves: [], truth: [] };
        this.botFn = t => this.botSample(t);    // attached to ctx.handOverride only while active (setActive)
      }
    },

    // scripted hand: rests in the ring, goes to each dropped stick BOT_MS after its drop and presses
    botSample(t) {
      const b = this.bot, active = this.root.visible;
      b.frames++;
      let p = [0, this.handY, 0], grip = 0;
      if (!active) return { t, valid: false, p: null, grip: 0, source: 'bot' };
      if (this.phase === 'CALIBRATE') {
        grip = b.frames % 40 < 3 ? 1 : 0;
      } else if (this.seq) {
        const seq = this.seq;
        if (seq.state === 'HOME' || seq.state === 'FOREPERIOD') {
          p = seq.ring.slice(); b.done.clear(); b.p = null; b.moves = [];
          if (b.truthSeq !== this.seqCount) { b.truth = []; b.truthSeq = this.seqCount; }
        } else {
          const here = () => (b.p || seq.ring).slice();
          for (const s of seq.sticks) {
            if (s.dropAt === null || b.done.has(s.i) || t < s.dropAt + BOT_MS) continue;
            b.done.add(s.i);
            const from = here(), to = [s.x, this.handY, 0];
            const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) > 0.01;
            const onset = s.dropAt + BOT_MS;                     // planned time, not the frame time
            const mt = BOT_SMOOTH && far ? BOT_MT_MS : 0;
            if (BOT_SMOOTH) b.moves.push({ from, to, onset, end: onset + mt });
            else b.p = to;
            b.pressAt = onset + mt; b.pressUntil = onset + mt + 30;
            b.truth.push({ stick: s.i, onset, pressRaw: onset + mt, mt });
          }
          if (BOT_SMOOTH) {
            const m = b.moves.filter(m => t >= m.onset).pop();
            if (m) { const u = minJerk((t - m.onset) / Math.max(1, m.end - m.onset)); b.p = m.from.map((v, k) => v + (m.to[k] - v) * u); }
          }
          p = here();
          grip = t >= b.pressAt && t < b.pressUntil ? 1 : 0;
        }
      }
      const v = new this.THREE.Vector3(p[0], p[1], p[2]);
      this.frame.localToWorld(v);
      return { t, valid: true, p: [v.x, v.y, v.z], grip, source: 'bot' };
    },

    // M4 (2026-12-03): a planned block draws its trials from seed participant x 1000 + block (js/blocks.js)
    reseed(seed) { this.rng = root.CatchTrials.mulberry32(seed); },

    // The scripted hand belongs to the active task only (M1-B: two tasks share ctx.handOverride).
    setActive(on) {
      this.root.visible = on;
      if (on) { this.phase = 'CALIBRATE'; this.seq = null; this.placed = false; this.dist = null; }
      if (this.botFn) {
        if (on) this.ctx.handOverride = this.botFn;
        else if (this.ctx.handOverride === this.botFn) this.ctx.handOverride = null;
      }
    },

    // head position and level gaze direction (world). In the headset it is read from the WebXR
    // viewer pose of this frame: three.js updates its XR camera only while rendering, so on the
    // first frames of a session the camera still held no pose and the sticks went off view.
    // Returns null when the headset gives no pose yet.
    headPose(ctx, xrFrame) {
      const THREE = this.THREE;
      const pos = new THREE.Vector3(), dir = new THREE.Vector3();
      if (ctx.renderer.xr.isPresenting) {
        const ref = ctx.renderer.xr.getReferenceSpace();
        const vp = xrFrame && ref ? xrFrame.getViewerPose(ref) : null;
        if (!vp) return null;
        const o = vp.transform.orientation, q = new THREE.Quaternion(o.x, o.y, o.z, o.w);
        pos.set(vp.transform.position.x, vp.transform.position.y, vp.transform.position.z);
        dir.set(0, 0, -1).applyQuaternion(q);
      } else {
        ctx.camera.getWorldPosition(pos);
        ctx.camera.getWorldDirection(dir);
      }
      dir.y = 0;
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
      dir.normalize();
      return { pos, dir };
    },

    // horizontal angle between the level gaze and the direction to the stick frame (deg)
    offGazeDeg(head) {
      const dx = this.frame.position.x - head.pos.x, dz = this.frame.position.z - head.pos.z;
      const n = Math.hypot(dx, dz);
      if (n < 1e-6) return 180;
      const c = (dx * head.dir.x + dz * head.dir.z) / n;
      return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
    },

    // depth of a world point in front of the head, along the level gaze direction (m)
    depthAhead(head, p) {
      return (p[0] - head.pos.x) * head.dir.x + (p[2] - head.pos.z) * head.dir.z;
    },

    // place the stick frame from the head pose: in front, facing the participant (plan §2).
    // Headset: at this.dist (the calibrated hand depth) once known, PREVIEW_DIST before that.
    // Returns false (and leaves the frame as it was) when there is no head pose yet.
    place(ctx, xrFrame) {
      const THREE = this.THREE;
      const head = this.headPose(ctx, xrFrame);
      if (!head) return false;
      const { pos, dir } = head;
      const d = !ctx.renderer.xr.isPresenting ? DESKTOP_DIST : this.dist !== null ? this.dist : PREVIEW_DIST;
      this.frame.position.set(pos.x + dir.x * d, 0, pos.z + dir.z * d);
      this.frame.rotation.set(0, Math.atan2(-dir.x, -dir.z), 0);
      this.frame.updateMatrixWorld();
      this.eyeY = pos.y;                       // eye height: the result board is put here (placeBoard)
      const n = new THREE.Vector3(0, 0, 1).applyQuaternion(this.frame.quaternion);
      ctx.handPlane = { point: this.frame.position.clone(), normal: n };
      return true;
    },

    build(len, r) {
      const THREE = this.THREE;
      for (const m of this.meshes) { this.frame.remove(m); m.geometry.dispose(); }
      this.meshes = [];
      for (let i = 0; i < RULES.n; i++) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20),
          new THREE.MeshStandardMaterial({ color: 0xd8dce3, roughness: 0.45 }));
        this.frame.add(m);
        this.meshes.push(m);
      }
      this.builtLen = len;
      this.builtR = r;
    },

    say(lines) {
      const g = this.boardCtx, w = g.canvas.width, h = g.canvas.height;
      g.clearRect(0, 0, w, h);
      if (!lines.length) { this.boardTex.needsUpdate = true; return; }
      g.fillStyle = 'rgba(20,26,42,0.85)';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8eaee';
      g.font = '600 52px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      lines.forEach((s, k) => g.fillText(s, w / 2, h / 2 + (k - (lines.length - 1) / 2) * 66));
      this.boardTex.needsUpdate = true;
    },

    newSequence(ctx) {
      const P = ctx.P;
      if (this.builtLen !== P.stickLen || this.builtR !== P.stickR) this.build(P.stickLen, P.stickR);
      // catch zone = radius + RULES.tolH, so a thicker stick is also easier to grab
      this.seq = new SticksSequence({
        len: P.stickLen, radius: P.stickR, tolZ: P.stickTolZ, gap: P.stickGap, intervalMs: P.stickInterval * 1000, gScale: P.gScale,
        handY: this.handY, rng: this.rng,
      });
      this.seqCount++;
      this.lastText = null;
    },

    toLocal(p) {
      const v = new this.THREE.Vector3(p[0], p[1], p[2]);
      this.frame.worldToLocal(v);
      return [v.x, v.y, v.z];
    },

    update(ctx, t, xrFrame) {
      // build once; while calibrating also rebuild at once when length or radius is changed
      const P = ctx.P, changed = this.builtLen !== P.stickLen || this.builtR !== P.stickR;
      if (!this.builtLen || (this.phase === 'CALIBRATE' && changed)) this.build(P.stickLen, P.stickR);
      if (!this.placed) this.placed = this.place(ctx, xrFrame);
      const hand = ctx.hand || { shown: { valid: false }, events: [], speed: 0 };
      const handLocal = hand.shown.valid ? this.toLocal(hand.shown.p) : null;

      // M4: between blocks (js/blocks.js) the sticks hang still and the board shows the pause text
      if (ctx.pause) { this.layoutIdle(this.handY, P.stickGap); this.text(ctx.pause.lines); return; }

      if (this.phase === 'CALIBRATE') {
        // headset: before calibration the sticks stay put, and move back in front only when the gaze
        // is more than FOLLOW_DEG away (following every frame looked stuck to the screen)
        if (ctx.renderer.xr.isPresenting) {
          const head = this.headPose(ctx, xrFrame);
          if (head && this.offGazeDeg(head) > FOLLOW_DEG) this.place(ctx, xrFrame);
        }
        this.layoutIdle(this.handY, ctx.P.stickGap);
        this.text(['손을 가슴 앞 편한 높이에 두고 그립', '(PC: 그 높이에서 클릭)']);
        if (hand.events.length && hand.shown.valid) {
          this.handY = Math.min(1.6, Math.max(0.8, hand.events[0].p[1]));
          // headset: the stick plane goes to the depth of the hand at the calibration grip, so that
          // the home ring appears where the hand already is (it was out of view at 0.40 m)
          const head = this.headPose(ctx, xrFrame);
          if (ctx.renderer.xr.isPresenting && head) {
            const d = this.depthAhead(head, hand.events[0].p);
            this.dist = Math.min(DIST_MAX, Math.max(DIST_MIN, d));
          }
          this.place(ctx, xrFrame);
          this.phase = 'RUN';
          this.newSequence(ctx);
        }
        return;
      }

      if (this.seq.state === 'DONE') {
        if (t >= this.feedbackUntil) this.newSequence(ctx);
        else { this.draw(t, handLocal); return; }
      }

      const evs = hand.events.map(e => ({ t: e.t, tRaw: e.tRaw, p: this.toLocal(e.p) }));
      this.seq.step(t, { p: handLocal, speed: hand.speed, events: evs });

      if (this.seq.state === 'DONE') {
        const s = this.seq.summary();
        this.last = s;
        if (root.CatchBooth) CatchBooth.result(ctx, 'A', s, t);     // booth mode (12-03)
        // M4: one record per stick (plan §7.2), with the layout this sequence used
        if (window.CatchLog) {
          const c = this.seq.cfg, P = ctx.P;
          CatchLog.trial('A', this.seq.results().map(r => Object.assign({ seq: this.seqCount }, r, {
            len: c.len, gap: c.gap, radius: c.radius, tolH: c.tolH, tolZ: c.tolZ, gScale: c.gScale, intervalMs: c.intervalMs,
            handY: this.handY, dist: this.dist, ring: c.ring || this.seq.ring, tStart: this.seq.tStart,
            firstStick: this.seq.first, wrongGrabs: this.seq.wrongGrabs.length, lateGrabs: this.seq.lateGrabs,
            frameOrigin: this.frame.position.toArray(), frameYaw: this.frame.rotation.y, hand: P.hand,
          })));
        }
        this.feedbackUntil = t + FEEDBACK_MS;
        const ms = v => (v === null ? '-' : `${Math.round(v)} ms`);
        this.text([`${s.n}개 중 ${s.caught}개 잡음${s.wrong ? ` · 헛잡기 ${s.wrong}` : ''}`,
          `첫 막대 ${ms(s.firstRt)}${s.firstCaught ? '' : '(놓침)'} · 이동 평균 ${ms(s.movingMeanRt)}` +
          (root.CatchBooth ? CatchBooth.delayNote(ctx.P) : '')]);
        console.log(`[sticks] sequence ${this.seqCount}`, s);
        console.table(this.seq.results());
      } else if (this.seq.state === 'HOME') {
        this.text(['초록 고리에 손을 두고 가만히']);
      } else {
        this.text([]);
      }
      this.draw(t, handLocal);
    },

    text(lines) {
      const key = lines.join('\n');
      if (key !== this.lastText) { this.say(lines); this.lastText = key; }
    },

    layoutIdle(handY, gap) {
      const len = this.builtLen || 0.4;
      this.meshes.forEach((m, i) => { m.visible = true; m.position.set((i - 2.5) * gap, handY - RULES.bottomBelowHand + len / 2, 0); });
      this.ring.visible = false;
      this.placeBoard(handY, len);
    },

    // Result board at eye height, just behind the sticks (between the stick plane z = 0 and the back
    // plate z = -0.12): above the stick tops it was out of view with 80 cm sticks (52 deg up in the
    // headset, off the PC screen). Without an eye height yet, above the sticks as before.
    placeBoard(handY, len) {
      const y = this.eyeY ? this.eyeY - 0.08 : handY - RULES.bottomBelowHand + len + 0.10;
      this.board.position.set(0, y, this.eyeY ? -0.10 : 0.01);
      this.back.position.y = handY + len / 2;
    },

    draw(t, handLocal) {
      const seq = this.seq, len = seq.cfg.len;
      this.placeBoard(this.handY, len);
      this.ring.visible = seq.state === 'HOME' || seq.state === 'FOREPERIOD';
      this.ring.position.set(seq.ring[0], seq.ring[1], seq.ring[2]);
      // pulse when the ring appears, so it is found at once
      if (seq.state !== 'HOME') this.homeT = null;
      else if (this.homeT === null) this.homeT = t;
      const age = this.homeT === null ? Infinity : t - this.homeT;
      const pulse = age < FLASH_MS ? 0.5 + 0.5 * Math.cos(2 * Math.PI * age / 400) : 0;
      this.ring.scale.setScalar(1 + 0.8 * pulse);
      this.ring.material.color.setHex(seq.state === 'FOREPERIOD' ? 0x2f8f57 : pulse > 0.5 ? 0xb8ffd2 : 0x5bd18b);
      seq.sticks.forEach((s, i) => {
        const m = this.meshes[i];
        if (s.status === 'caught') {
          const shown = t - s.tGrab < 500;
          m.visible = shown && !!handLocal;
          if (m.visible) m.position.set(handLocal[0] + s.carry[0], handLocal[1] + s.carry[1] + len / 2, handLocal[2] + s.carry[2]);
          m.material.color.setHex(0x5bd18b);
          return;
        }
        m.visible = s.yBottom + len > 0;
        m.position.set(s.x, s.yBottom + len / 2, 0);
        m.material.color.setHex(s.status === 'missed' ? 0xb85c5c : 0xd8dce3);
      });
    },

    status() {
      if (this.phase === 'CALIBRATE') return 'sticks: waiting for calibration (grip)';
      const s = this.last;
      const d = this.dist !== null ? `, dist ${this.dist.toFixed(2)} m` : '';
      return `sticks: sequence ${this.seqCount}${d}${s ? `, last ${s.caught}/${s.n}` : ''}`;
    },
  };

  window.CatchTasks = window.CatchTasks || {};
  window.CatchTasks.sticks = task;
})(typeof window !== 'undefined' ? window : globalThis);
