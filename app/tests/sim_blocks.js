// M4 block flow check (2026-12-03), without a headset or a server: the real task code with the scripted
// hand, js/blocks.js and js/logger.js (sending to a stand-in fetch that writes what serve.py writes).
// The frame loop does what main.js does: CatchHand -> task -> CatchLog.frame -> CatchBlocks.frame, and
// the running switch calls CatchBlocks.start / stop as main.js onChange does.
//
//   node app/tests/sim_blocks.js [A|B] [participant=2] [blockNo]
//
// It runs one planned block twice (the second time as a rerun), then checks:
//   1. the block starts with the planned task / delay, seed participant x 1000 + block, and the delay
//      line emptied (no shown hand for the first `delay` ms)
//   2. the headset ends the block itself after practiceN + trials, marks the first practiceN as practice
//   3. after the end nothing more is run (paused) and the rating typed in later becomes a 'rating' line
//   4. the rerun with the same seed gives the same trials (stick orders / colors and targets)
//   5. session.json holds the participant's block order
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm');
const A = path.join(__dirname, '..');
const TASK = (process.argv[2] || 'A').toUpperCase();
const PART = +(process.argv[3] || 2);
const HZ = 72, F = 1000 / HZ;
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'blocks_'));

global.window = global;
global.location = { search: TASK === 'A' ? '?bot=200&smooth=1' : '?bot=1' };
const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
global.addEventListener = () => {};
console.table = () => {};
global.THREE = require(path.join(A, 'js/libs/three.min.js'));
global.fetch = async (url, opt) => {
  const body = JSON.parse(opt.body), u = String(url);
  let out = { ok: true };
  if (u.endsWith('api/session')) {
    fs.writeFileSync(path.join(OUT, 'session.json'), JSON.stringify(Object.assign({}, body.meta, { session: 'sim', participant: body.participant })));
    out = { session: 'sim' };
  } else {
    const kind = u.endsWith('api/trial') ? 'trials' : 'frames';
    fs.appendFileSync(path.join(OUT, `${kind}.jsonl`), body[kind === 'trials' ? 'records' : 'frames'].map(r => JSON.stringify(r) + '\n').join(''));
  }
  return { ok: true, status: 200, json: async () => out };
};
const files = ['params', 'trials', 'delay', 'hand', 'logger', 'blocks', TASK === 'A' ? 'sticks' : 'tricatch'];
for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });

const order = CatchTrials.blockOrder(PART);
const BLOCK = +(process.argv[4] || order.findIndex(b => b[0] === TASK) + 1);   // first block of this task
const [ptask, pdelay] = order[BLOCK - 1];
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
camera.position.set(0, 1.6, 0); camera.rotation.set(-0.10, 0, 0, 'YXZ'); camera.updateMatrixWorld();
const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { participant: PART, task: TASK === 'A' ? 0 : 1, delayMs: 0, running: 0 });
const ctx = { THREE, scene, camera, P, clock: { source: 'sim', frameRate: HZ }, pause: null, block: null,
  renderer: { xr: { isPresenting: false, addEventListener: () => {} } }, hand: null, handPlane: null };

(async () => {
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx);
  const task = TASK === 'A' ? CatchTasks.sticks : CatchTasks.tricatch;
  task.init(ctx); task.setActive(true);
  CatchLog.ctx = ctx;
  const setRunning = v => {                       // main.js setters.running -> onChange
    const prev = P.running; P.running = v;
    if (v && !prev) CatchBlocks.start(ctx, task); else if (!v && prev) CatchBlocks.stop(ctx);
  };
  let t = 0;
  const info = [];
  const step = () => {
    ctx.hand = CatchHand.update(ctx, t, null);
    task.update(ctx, t, null);
    CatchLog.frame(t, TASK === 'A' ? 'sticks' : 'tricatch', TASK === 'A' ? task.seqCount : task.count, F);
    if (CatchBlocks.frame(ctx)) setRunning(0);
    t += F;
  };
  for (let run = 0; run < 2; run++) {
    for (let k = 0; k < 3 * HZ; k++) step();                 // 3 s of free play before the block
    // the control page's "Start block n": task, delay, blockNo, rating 0, running 1
    Object.assign(P, { task: ptask === 'A' ? 0 : 1, delayMs: pdelay, blockNo: BLOCK, rating: 0 });
    const tStart = t;
    setRunning(1);
    let tEnd = null;
    for (let k = 0; k < 400 * HZ && tEnd === null; k++) { step(); if (!P.running) tEnd = t; }
    const after = { trialNo: CatchLog.trialNo, count: TASK === 'A' ? task.seqCount : task.count };
    for (let k = 0; k < 15 * HZ; k++) step();                // 15 s paused, before the rating
    const paused = { trialNo: CatchLog.trialNo, count: TASK === 'A' ? task.seqCount : task.count, text: task.lastText || null, pause: ctx.pause };
    P.rating = 4 - run; CatchBlocks.rating(ctx);               // the rating typed in on the control page
    for (let k = 0; k < 2 * HZ; k++) step();
    info.push({ tStart, tEnd, after, paused, thanks: ctx.pause && ctx.pause.lines[0] });
  }
  console.log = log;
  for (let k = 0; k < 20 && CatchLog.sessions.some(s => !s.id || s.trials.length || s.frames.length); k++) await CatchLog.flush();

  const lines = f => fs.readFileSync(path.join(OUT, f), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const trials = lines('trials.jsonl'), frames = lines('frames.jsonl');
  const sess = JSON.parse(fs.readFileSync(path.join(OUT, 'session.json'), 'utf8'));
  const checks = [], check = (name, ok, i = '') => checks.push({ name, ok: !!ok, i });
  const target = P.practiceN + (TASK === 'A' ? P.trialsA : P.trialsB);
  const recsOf = b => trials.filter(r => !r.type && r.block === b);
  for (const b of [1, 2]) {
    const st = trials.find(r => r.type === 'block_start' && r.block === b), en = trials.find(r => r.type === 'block_end' && r.block === b);
    const rt = trials.find(r => r.type === 'rating' && r.block === b);
    const recs = recsOf(b), trialNos = [...new Set(recs.map(r => r.trial))];
    check(`1 block ${b}: planned block ${BLOCK} = task ${ptask}, ${pdelay} ms, seed ${PART * 1000 + BLOCK}`,
      st && st.planBlock === BLOCK && st.task === (TASK === 'A' ? 'sticks' : 'tricatch') && st.delayMs === pdelay &&
      st.seed === PART * 1000 + BLOCK && st.matchesPlan === true && st.target === target, st && JSON.stringify(st.planned));
    const fb = frames.filter(f => f.blk === b), t0 = fb[0].t;
    // after CatchHand.reset the delay line holds nothing from before the block: for the first `delay` ms
    // the shown hand stays at the block's first real sample with grip 0 (js/delay.js: tq before the oldest)
    const early = fb.filter(f => f.t < t0 + pdelay - 1e-6);
    const same = (u, v) => u && v && Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]) < 1e-4;
    check(`1 block ${b}: delay line emptied at the start (first ${pdelay} ms: shown hand = first real sample, grip 0)`,
      early.length === Math.ceil(pdelay / F - 1e-9) && early.every(f => f.shown.v && same(f.shown.p, fb[0].raw.p) && f.shown.g === 0) &&
      fb.every(f => Math.abs(f.t - f.shown.tq - pdelay) < 0.02),
      `${early.length} frames held`);
    check(`2 block ${b}: ended by itself after ${target} trials, first ${P.practiceN} practice`,
      en && en.complete === true && en.trials === target && trialNos.length === target &&
      recs.every(r => r.practice === (r.trial <= P.practiceN) && r.planBlock === BLOCK),
      `${trialNos.length} trials, ${((info[b - 1].tEnd - info[b - 1].tStart) / 1000).toFixed(1)} s`);
    const i = info[b - 1];
    check(`3 block ${b}: paused after the end (no new trials in 15 s), rating ${4 - (b - 1)} logged after`,
      i.paused.trialNo === i.after.trialNo && i.paused.count === i.after.count && i.paused.pause && i.paused.pause.rating &&
      en.rating === null && rt && rt.rating === 4 - (b - 1) && rt.planBlock === BLOCK && /평점/.test(i.thanks),
      `board: ${i.paused.text ? i.paused.text.split('\n')[0] : '-'}`);
  }
  const sig = b => recsOf(b).map(r => TASK === 'A' ? `${r.trial}:${r.stick}:${r.order}` : `${r.trial}:${r.color}:${[r.target[0], r.target[1] - r.handY, r.target[2]].map(v => v.toFixed(4))}:${r.handY.toFixed(3)}`).join('|');
  if (process.env.DEBUG_SIG) console.log(sig(1) + '\n' + sig(2));
  check('4 the rerun (same seed) gives the same trials', sig(1) === sig(2) && sig(1).length > 0,
    TASK === 'A' ? 'stick drop orders equal' : 'colors and landing points equal');
  check('5 session.json holds the block order', JSON.stringify(sess.blockOrder) === JSON.stringify(order), JSON.stringify(sess.blockOrder));
  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.i ? `  (${c.i})` : ''}`);
  const ok = checks.every(c => c.ok);
  console.log(ok ? 'ALL OK' : 'SOME CHECKS FAILED');
  fs.rmSync(OUT, { recursive: true, force: true });
  process.exit(ok ? 0 : 1);
})();
