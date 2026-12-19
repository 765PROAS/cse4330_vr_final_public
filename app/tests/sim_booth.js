// Booth mode check (2026-12-03), without a headset or a server: the real task code with the scripted hand,
// js/logger.js (with a stand-in fetch that counts requests), js/blocks.js and js/booth.js. The frame loop
// and the task / booth / running setters do what main.js does.
//
//   node app/tests/sim_booth.js
//
// Checks:
//   1. booth on: cycle 1 starts with task A; after one sequence the headset switches to task B by itself,
//      SWITCH_MS later (the A result stays readable)
//   2. after five throws the cycle ends: the boards show the score, nothing more is thrown
//   3. the delay changed in the middle of the cycle: the hand is delayed by the new value at once and
//      every result keeps the delay it was made with; the score names both (0→100 ms)
//   4. nothing is recorded: no request to serve.py, no session, no trial counted
//   5. next cycle: back to task A, the score goes to the history, the board is free again
//   6. booth off: no booth status, the pause is gone
//   7. the boards show the delay in booth mode, and never during an experiment block (plan §9.2)
const path = require('path'), fs = require('fs'), vm = require('vm');
const A = path.join(__dirname, '..');
const HZ = 72, F = 1000 / HZ;

global.window = global;
global.location = { search: '?bot=200&smooth=1' };
const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
global.addEventListener = () => {};
console.table = () => {};
global.THREE = require(path.join(A, 'js/libs/three.min.js'));
let requests = 0;
global.fetch = async () => { requests++; return { ok: true, status: 200, json: async () => ({ session: 'x', ok: true }) }; };
for (const f of ['params', 'trials', 'delay', 'hand', 'logger', 'blocks', 'booth', 'sticks', 'tricatch'])
  vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
camera.position.set(0, 1.6, 0); camera.rotation.set(-0.10, 0, 0, 'YXZ'); camera.updateMatrixWorld();
const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { task: 0, delayMs: 0 });
const ctx = { THREE, scene, camera, P, clock: { source: 'sim', frameRate: HZ }, pause: null, block: null,
  renderer: { xr: { isPresenting: false, addEventListener: () => {} } }, hand: null, handPlane: null };
const TASKS = [CatchTasks.sticks, CatchTasks.tricatch];

(async () => {
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx);
  TASKS.forEach(m => m.init(ctx));
  CatchLog.ctx = ctx;
  let active = null;
  const applyTask = () => { const n = TASKS[P.task]; if (n === active) return; if (active) active.setActive(false); n.setActive(true); active = n; };
  applyTask();
  // main.js setters / onChange for the keys used here
  const setters = {
    task: v => { if (v === P.task) return; P.task = v; applyTask(); CatchBlocks.clearPause(ctx); },
    running: v => { const prev = P.running; P.running = v; if (!P.booth && !!v !== !!prev) { if (v) CatchBlocks.start(ctx, active); else CatchBlocks.stop(ctx); } },
  };
  let t = 0;
  const lags = [];
  const step = () => {
    ctx.hand = CatchHand.update(ctx, t, null);
    for (const e of ctx.hand.events) lags.push({ t, lag: e.t - e.tRaw, d: P.delayMs });
    active.update(ctx, t, null);
    CatchLog.frame(t, P.task ? 'tricatch' : 'sticks', active.seqCount ?? active.count, F);
    if (CatchBlocks.frame(ctx)) setters.running(0);
    CatchBooth.frame(ctx, t, setters);
    t += F;
  };
  const until = (cond, maxS) => { for (let k = 0; k < maxS * HZ && !cond(); k++) step(); return cond(); };
  const checks = [], check = (name, ok, i = '') => checks.push({ name, ok: !!ok, i });

  for (let k = 0; k < 2 * HZ; k++) step();                 // 2 s of free play first
  P.booth = 1;
  // 1. task A, one sequence, then task B by itself
  until(() => CatchBooth.count('A') === 1, 60);
  const tA = t, boardA = CatchTasks.sticks.lastText;
  until(() => P.task === 1, 10);
  check('1 cycle 1 starts with task A; after one sequence task B follows by itself, 2.5 s later',
    CatchBooth.cycle === 1 && CatchBooth.count('A') === 1 && P.task === 1 && Math.abs(t - tA - 2500) < 2 * F,
    `A: ${CatchBooth.results[0].text}; switch after ${Math.round(t - tA)} ms`);
  // 3. two throws at 0 ms, then 100 ms
  until(() => CatchBooth.count('B') === 2, 60);
  P.delayMs = 100;
  const tChange = t;
  until(() => CatchBooth.stage === 'END', 90);
  const st = CatchBooth.status(), hist0 = CatchBooth.history[0];
  const lagAfter = lags.filter(x => x.t > tChange);
  check('2 the cycle ends after five throws: the boards show the score',
    CatchBooth.count('B') === 5 && ctx.pause && ctx.pause.booth && /끝!/.test(ctx.pause.lines[0]),
    ctx.pause && ctx.pause.lines.join(' / '));
  const nThrow = CatchTasks.tricatch.count;
  for (let k = 0; k < 15 * HZ; k++) step();
  check('2 nothing more is thrown while the score is shown (15 s)', CatchTasks.tricatch.count === nThrow && ctx.pause && ctx.pause.booth);
  const delays = CatchBooth.results.map(r => r.delayMs);
  check('3 delay changed after two throws: the hand lags 100 ms at once, results keep their delay, score says 0→100',
    lagAfter.length > 0 && lagAfter.every(x => x.lag >= 100 - 1e-6 && x.lag < 100 + F) &&
    JSON.stringify(delays) === JSON.stringify([0, 0, 0, 100, 100, 100]) && hist0.delays.join('→') === '0→100' &&
    /0→100 ms/.test(ctx.pause.lines[1]),
    `results ${delays.join(', ')}; grips after the change ${lagAfter.length}`);
  check('4 nothing recorded: no request to serve.py, no session, no trial',
    requests === 0 && CatchLog.sessions.length === 0 && CatchLog.trialNo === 0, `requests ${requests}`);
  check('7 boards show the delay in booth mode',
    /지연 0 ms/.test(boardA) && st.history.length === 1, `A board: ${boardA.replace('\n', ' / ')}`);
  // 5. next cycle
  P.boothCycle++; CatchBooth.start(ctx, setters);                       // main.js onChange('boothCycle')
  for (let k = 0; k < 1 * HZ; k++) step();
  check('5 next cycle: back to task A, score in the history, board free',
    CatchBooth.cycle === 2 && P.task === 0 && CatchBooth.stage === 'A' && !ctx.pause && CatchBooth.history.length === 1 &&
    CatchBooth.results.length === 0);
  // 6. booth off
  P.booth = 0;
  step();
  check('6 booth off: no booth status, no pause', CatchBooth.status() === null && !ctx.pause);
  // 7. an experiment block (booth off): the task B board must not show the delay
  setters.task(1);
  P.delayMs = 50; setters.running(1);
  const nB = CatchTasks.tricatch.count;
  until(() => CatchTasks.tricatch.count >= nB + 2 && CatchTasks.tricatch.throw.state === 'DONE', 60);
  const boardB = CatchTasks.tricatch.lastText || '';
  check('7 during a block the task B board does not show the delay (plan §9.2)',
    P.running === 1 && boardB.length > 0 && !/지연/.test(boardB) && CatchLog.trialNo >= 1, boardB.replace('\n', ' / '));
  setters.running(0);
  for (let k = 0; k < 1 * HZ; k++) step();
  const boardFree = CatchTasks.tricatch.lastText || '';

  console.log = log;
  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.i ? `  (${c.i})` : ''}`);
  console.log(`(after the block, free play board: ${boardFree.replace('\n', ' / ') || '-'})`);
  const ok = checks.every(c => c.ok);
  console.log(ok ? 'ALL OK' : 'SOME CHECKS FAILED');
  process.exit(ok ? 0 : 1);
})();
