// Catch latency experiment - records (implementation plan §3.5, §7). M4, 2026-12-03.
//
// While a block runs (P.running = 1, "Block running" on the control page) every frame is kept:
// the real hand (raw), the shown (delayed) hand and the time the delay line was read (tq).
// Each finished trial adds records (task A: one per stick, task B: one per throw).
// Once a second everything queued is sent to serve.py:
//   POST /api/session  once, when the first block starts (or the participant changes)
//   POST /api/trial    trial records, block_start and block_end lines  -> data/<P>/<session>/trials.jsonl
//   POST /api/frames   frames                                          -> .../frames.jsonl
// A send that fails stays queued and is tried again a second later.
// All times are the frame clock of main.js (XRFrame.predictedDisplayTime in the headset), the same
// clock as the stimulus times in the trial records (tDrop, tCall), so RT and MT can be cut from them.
(function (root) {
  const FLUSH_MS = 1000;
  const FETCH_MS = 5000;
  const MAX_FRAMES_PER_POST = 3000;   // about 33 s at 90 Hz, under 1 MB
  const r4 = v => Math.round(v * 1e4) / 1e4;     // positions: 0.1 mm
  const r2 = v => Math.round(v * 100) / 100;     // times: 0.01 ms
  const vec = a => (a ? a.map(r4) : null);

  function post(url, body) {
    const ac = new AbortController(), id = setTimeout(() => ac.abort(), FETCH_MS);
    return fetch(url, { method: 'POST', body: JSON.stringify(body), signal: ac.signal })
      .then(r => r.json().then(j => { if (!r.ok) throw new Error(j.error || r.status); return j; }))
      .finally(() => clearTimeout(id));
  }

  const log = {
    ctx: null,
    sessions: [],      // {participant, id (null until the server answers), creating, meta, trials: [], frames: []}
    cur: null,         // the session blocks are added to
    running: false,    // P.running as last seen
    block: 0,          // block number in the current session (1, 2, ...)
    blockTask: null,
    trialNo: 0,        // trial number in the current block (a task A sequence or a task B throw)
    planBlock: null,   // P.blockNo of the current block (1-8 of the participant's order; null = free block)
    awaitRating: null, // {block, planBlock} of a finished block whose rating has not come yet (M4, 12-03)
    sent: { trials: 0, frames: 0 },
    errors: 0, lastError: null, sending: false,

    init(ctx) {
      this.ctx = ctx;
      setInterval(() => this.flush(), FLUSH_MS);
    },

    // participant number -> folder name: 1-9 -> P1-P9, 0 -> pilot (serve.py accepts only these)
    label(P) {
      const n = Math.round(+P.participant || 0);
      return n >= 1 && n <= 9 ? `P${n}` : 'pilot';
    },

    newSession() {
      const ctx = this.ctx, P = ctx.P, clock = ctx.clock || {};
      const meta = {
        params: Object.assign({}, P), userAgent: navigator.userAgent,
        presenting: !!(ctx.renderer && ctx.renderer.xr && ctx.renderer.xr.isPresenting),
        timeSource: clock.source || null, frameRate: clock.frameRate || null, startedAt: new Date().toISOString(),
        // the participant's planned blocks [task, delayMs] (plan §3.4, §7.1); the pilot follows P1
        blockOrder: root.CatchTrials ? CatchTrials.blockOrder(P.participant) : null,
      };
      this.cur = { participant: this.label(P), id: null, creating: false, meta, trials: [], frames: [] };
      this.sessions.push(this.cur);
      this.block = 0;
    },

    startBlock(task) {
      const P = this.ctx.P;
      if (!this.cur || this.cur.participant !== this.label(P)) this.newSession();
      this.block++;
      this.trialNo = 0;
      this.blockTask = task;
      this.awaitRating = null;
      // M4 (12-03): which planned block this is, its seed, how many trials end it, and whether the task
      // and delay really are the planned ones (a block started by hand may differ)
      const T = root.CatchTrials, plan = P.blockNo > 0 && T ? T.blockOrder(P.participant)[P.blockNo - 1] : null;
      this.planBlock = P.blockNo > 0 ? P.blockNo : null;
      this.cur.trials.push({ type: 'block_start', block: this.block, task, delayMs: P.delayMs, predict: P.predict,
        hand: P.hand, practiceN: P.practiceN, planBlock: this.planBlock,
        seed: this.planBlock && T ? T.blockSeed(P.participant, P.blockNo) : null,
        target: root.CatchBlocks ? CatchBlocks.target(P) : null,
        planned: plan, matchesPlan: plan ? plan[0] === (P.task === 1 ? 'B' : 'A') && plan[1] === P.delayMs : null,
        t: r2(performance.now()), wall: new Date().toISOString() });
    },

    endBlock() {
      const P = this.ctx.P;
      if (!this.cur) return;
      const target = root.CatchBlocks ? CatchBlocks.target(P) : null;
      this.cur.trials.push({ type: 'block_end', block: this.block, task: this.blockTask, delayMs: P.delayMs,
        planBlock: this.planBlock, rating: P.rating || null, trials: this.trialNo, target,
        complete: target === null ? null : this.trialNo >= target, wall: new Date().toISOString() });
      // the rating is usually typed in after the block: wait for it (frame() below)
      this.awaitRating = P.rating ? null : { block: this.block, planBlock: this.planBlock };
    },

    // every frame, from main.js after the task update. trial: the task's trial counter (for joining)
    frame(tFrame, task, trial, dtMs) {
      // booth mode (js/booth.js) records nothing, even if a block was switched on by mistake
      const P = this.ctx.P, on = !!P.running && !P.booth;
      if (on && !this.running) this.startBlock(task);
      else if (!on && this.running) this.endBlock();
      this.running = on;
      // a rating typed in after the block ended: one extra line {type: 'rating'}
      if (!on && this.awaitRating && P.rating >= 1 && this.cur) {
        this.cur.trials.push(Object.assign({ type: 'rating', rating: P.rating, wall: new Date().toISOString() }, this.awaitRating));
        this.awaitRating = null;
      }
      if (!on) return;
      const h = this.ctx.hand;
      if (!h) return;
      const raw = h.raw || {}, sh = h.shown || {};
      this.cur.frames.push({
        t: r2(tFrame), blk: this.block, task, trial, d: P.delayMs,
        raw: { v: !!raw.valid, p: raw.valid ? vec(raw.p) : null, q: raw.valid ? vec(raw.q) : null, g: r4(raw.grip || 0) },
        shown: { v: !!sh.valid, p: sh.valid ? vec(sh.p) : null, g: r4(sh.grip || 0), tq: r2(h.tq) },
        speed: r4(h.speed || 0), dt: dtMs === null || dtMs === undefined ? null : r2(dtMs),
      });
    },

    // a finished trial: task 'A' (records = one per stick) or 'B' (one per throw). Only inside a block.
    trial(task, records) {
      if (!this.running || !this.cur) return;
      const P = this.ctx.P;
      this.trialNo++;
      const practice = this.trialNo <= (P.practiceN || 0);
      for (const rec of records) {
        this.cur.trials.push(Object.assign({ task, block: this.block, planBlock: this.planBlock, delayMs: P.delayMs,
          predict: P.predict, trial: this.trialNo, practice }, rec));
      }
    },

    async flush() {
      if (this.sending) return;
      this.sending = true;
      try {
        for (const s of this.sessions) {
          if (!s.id) {
            if (s.creating) continue;
            s.creating = true;
            try { s.id = (await post('api/session', { participant: s.participant, meta: s.meta })).session; }
            catch (e) { this.fail(e); continue; }
            finally { s.creating = false; }
          }
          if (s.trials.length) {
            const rows = s.trials.slice();
            try {
              await post('api/trial', { participant: s.participant, session: s.id, records: rows });
              s.trials.splice(0, rows.length); this.sent.trials += rows.length;
            } catch (e) { this.fail(e); }
          }
          while (s.frames.length) {
            const rows = s.frames.slice(0, MAX_FRAMES_PER_POST);
            try {
              await post('api/frames', { participant: s.participant, session: s.id, frames: rows });
              s.frames.splice(0, rows.length); this.sent.frames += rows.length;
            } catch (e) { this.fail(e); break; }
          }
        }
        // drop finished sessions that have nothing left to send
        this.sessions = this.sessions.filter(s => s === this.cur || !s.id || s.trials.length || s.frames.length);
      } finally {
        this.sending = false;
      }
    },

    fail(e) { this.errors++; this.lastError = String(e && e.message || e); },

    // for the status line (main.js headsetStatus -> control.html)
    status() {
      const q = this.sessions.reduce((a, s) => [a[0] + s.trials.length, a[1] + s.frames.length], [0, 0]);
      return { session: this.cur ? this.cur.id : null, participant: this.cur ? this.cur.participant : null,
        running: this.running, block: this.block, planBlock: this.planBlock, trial: this.trialNo,
        awaitingRating: !!this.awaitRating,
        queuedTrials: q[0], queuedFrames: q[1], sentTrials: this.sent.trials, sentFrames: this.sent.frames,
        errors: this.errors, lastError: this.lastError };
    },
  };

  root.CatchLog = log;
})(typeof window !== 'undefined' ? window : globalThis);
