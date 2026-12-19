// Catch latency experiment - booth mode for the 12/10 poster and demo session (implementation plan §11). 2026-12-03.
//
// P.booth = 1 ("Booth mode" on the control page). Nothing is recorded (js/logger.js keeps no block while
// P.booth is on). One visitor cycle, about a minute, with no practice:
//   A  task A, CYCLE.a sequence(s) of six sticks
//   B  task B, CYCLE.b throws (the headset switches the task itself, SWITCH_MS after the last A result,
//      so the visitor still sees it)
//   END the task boards show the cycle's score; the experimenter starts the next cycle from the control
//      page (P.boothCycle + 1, key n), which starts again from task A
// The experimenter may change the delay at any time with the four big buttons (0 / 25 / 50 / 100 ms):
// the change acts on the next frame, so the visitor feels it at once. Every result keeps the delay it
// was made with; the control page shows the results of the current cycle and of the last cycles.
// main.js calls frame() every frame and the tasks call result() when a sequence / throw is over.
(function (root) {
  const CYCLE = { a: 1, b: 5 };      // plan §11: task A 1 trial -> task B 5 throws
  const SWITCH_MS = 2500;            // ms after the last result of a stage before the next stage
  const HISTORY = 12;                // finished cycles kept for the control page

  const booth = {
    on: false,
    cycle: 0,                        // cycles started since the page loaded
    stage: null,                     // 'A' | 'B' | 'END'
    next: null,                      // {stage, at}: a stage change waiting for SWITCH_MS
    results: [],                     // this cycle: {task, delayMs, ok, text, ms, ...}
    history: [],                     // finished cycles: {cycle, delays, a: [caught, n], b: [success, n], aRt, bMs}

    // P.boothCycle changed on the control page, or booth mode was switched on: a new cycle from task A
    start(ctx, setters) {
      this.on = true;
      this.cycle++;
      this.stage = 'A';
      this.next = null;
      this.results = [];
      ctx.pause = null;
      if (ctx.P.task !== 0) setters.task(0);
      else if (root.CatchTasks && CatchTasks.sticks && CatchTasks.sticks.setActive) CatchTasks.sticks.setActive(true);
    },

    stop(ctx) {
      this.on = false;
      this.stage = null;
      this.next = null;
      if (ctx.pause && ctx.pause.booth) ctx.pause = null;
    },

    count(task) { return this.results.filter(r => r.task === task).length; },

    // from the tasks. task 'A': s = the sequence summary (sticks.js SticksSequence.summary);
    // task 'B': s = the throw result (tricatch.js TriThrow.result)
    result(ctx, task, s, t) {
      if (!this.on || task !== this.stage) return;
      const d = ctx.P.delayMs;
      const ms = v => (v === null || v === undefined ? null : Math.round(v));
      if (task === 'A') {
        this.results.push({ task, delayMs: d, ok: s.caught, n: s.n, firstRt: ms(s.firstRt), movingRt: ms(s.movingMeanRt),
          text: `막대 ${s.caught}/${s.n} · 첫 막대 ${ms(s.firstRt) ?? '-'} ms` });
        if (this.count('A') >= CYCLE.a) this.next = { stage: 'B', at: t + SWITCH_MS };
      } else {
        const ok = s.outcome === 'success';
        this.results.push({ task, delayMs: d, ok, outcome: s.outcome, ms: ms(s.grabFromCall),
          text: `${ok ? '성공' : { color_error: '색 오류', near_miss: '빗나감', no_grab: '놓침' }[s.outcome] || s.outcome}` +
            (s.grabFromCall === null ? '' : ` · ${ms(s.grabFromCall)} ms`) });
        if (this.count('B') >= CYCLE.b) this.next = { stage: 'END', at: t + SWITCH_MS };
      }
    },

    // every frame (main.js), after the task update
    frame(ctx, t, setters) {
      const P = ctx.P;
      if (!!P.booth !== this.on) { if (P.booth) this.start(ctx, setters); else this.stop(ctx); }
      if (!this.on || !this.next || t < this.next.at) return;
      const stage = this.next.stage;
      this.next = null;
      this.stage = stage;
      if (stage === 'B') setters.task(1);
      else if (stage === 'END') this.end(ctx);
    },

    summary() {
      const a = this.results.filter(r => r.task === 'A'), b = this.results.filter(r => r.task === 'B');
      const delays = [...new Set(this.results.map(r => r.delayMs))];
      const med = xs => { xs = xs.filter(x => x !== null).sort((u, v) => u - v); return xs.length ? xs[(xs.length - 1) >> 1] : null; };
      return { cycle: this.cycle, delays,
        a: [a.reduce((u, r) => u + r.ok, 0), a.reduce((u, r) => u + r.n, 0)], aRt: med(a.map(r => r.firstRt)),
        b: [b.filter(r => r.ok).length, b.length], bMs: med(b.map(r => r.ms)) };
    },

    end(ctx) {
      const s = this.summary();
      this.history.unshift(s);
      this.history.length = Math.min(this.history.length, HISTORY);
      ctx.pause = { booth: true, rating: false,
        lines: [`끝! 막대 ${s.a[0]}/${s.a[1]} · 캐치 ${s.b[0]}/${s.b[1]}`, `지연 ${s.delays.join('→')} ms · 수고했어요`] };
    },

    // the delay shown on the boards in booth mode (the visitor should know it; in the experiment never)
    delayNote(P) { return this.on && P.booth ? ` · 지연 ${P.delayMs} ms` : ''; },

    status() {
      if (!this.on) return null;
      return { cycle: this.cycle, stage: this.stage, a: [this.count('A'), CYCLE.a], b: [this.count('B'), CYCLE.b],
        switching: this.next ? this.next.stage : null, results: this.results.slice(-8), last: this.results[this.results.length - 1] || null,
        history: this.history };
    },
  };

  root.CatchBooth = booth;
})(typeof window !== 'undefined' ? window : globalThis);
