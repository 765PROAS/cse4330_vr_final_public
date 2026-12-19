// M4 check of the record path, end to end, without a headset: the real task A code with the smooth
// scripted hand (as sim_sticks.js), js/logger.js, and a running serve.py.
//
//   python app/serve.py 8080          (in another terminal)
//   node app/tests/sim_record.js [http://localhost:8080/] [delayMs]
//
// It runs 2 s idle, a block of 30 s (P.running = 1, participant 0 -> data/pilot/<session>/), 2 s idle,
// sends everything, then reads the files back and checks:
//   1. session.json exists and names the participant and the session
//   2. trials.jsonl: block_start, 6 records per finished sequence, block_end; times on the frame clock
//   3. frames.jsonl: exactly the frames of the block, in time order, raw and shown hand present,
//      and t - tq equals the delay (the delay that was really applied)
//   4. the bot's planned movement onsets (bot.truth) fall inside the recorded frames, and the raw
//      hand is still before each onset and moving after it (material for analysis/onset.py)
const path = require('path'), fs = require('fs'), vm = require('vm');
const A = path.join(__dirname, '..'), REPO = path.join(A, '..');
const BASE = process.argv[2] || 'http://localhost:8080/';
const DELAY = +(process.argv[3] || 50);
const HZ = 72, F = 1000 / HZ;

global.window = global;
global.location = { search: '?bot=200&smooth=1' };
const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
console.table = () => {};
global.THREE = require(path.join(A, 'js/libs/three.min.js'));
const nodeFetch = global.fetch;
global.fetch = (url, opt) => nodeFetch(new URL(url, BASE), opt);    // the page uses relative URLs
for (const f of ['params', 'trials', 'delay', 'hand', 'sticks', 'logger'])
  vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });

const THREE = global.THREE;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { delayMs: DELAY, task: 0, participant: 0, running: 0 });
const clock = { source: 'sim (72 Hz)', frameRate: HZ };
const ctx = { THREE, scene, camera, P, clock, renderer: { xr: { isPresenting: false, addEventListener: () => {} } }, hand: null, handPlane: null };

(async () => {
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx);
  const task = CatchTasks.sticks; task.init(ctx); task.setActive(true);
  CatchLog.ctx = ctx;                      // init() would also start its own 1 s timer; flushed by hand below
  const T_ON = 2000, T_OFF = 32000, T_END = 34000;
  let blockFrames = 0, lastT = null;
  const allTruth = new Map();             // bot.truth is emptied every sequence: collect it as it grows
  for (let t = 0; t < T_END; t += F) {
    P.running = t >= T_ON && t < T_OFF ? 1 : 0;
    ctx.hand = CatchHand.update(ctx, t, null);
    task.update(ctx, t, null);
    CatchLog.frame(t, 'sticks', task.seqCount, lastT === null ? null : t - lastT);
    if (P.running) blockFrames++;
    for (const x of task.bot.truth) allTruth.set(`${task.bot.truthSeq}:${x.stick}`, x);
    lastT = t;
  }
  console.log = log;
  for (let k = 0; k < 10 && (CatchLog.sessions.some(s => !s.id || s.trials.length || s.frames.length)); k++) await CatchLog.flush();
  const st = CatchLog.status();
  if (st.errors) { console.log('send errors:', st.errors, st.lastError); process.exit(1); }

  const dir = path.join(REPO, 'data', 'pilot', st.session);
  const lines = f => fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const sess = JSON.parse(fs.readFileSync(path.join(dir, 'session.json'), 'utf8'));
  const trials = lines('trials.jsonl'), frames = lines('frames.jsonl');
  const recs = trials.filter(r => !r.type), starts = trials.filter(r => r.type === 'block_start'), ends = trials.filter(r => r.type === 'block_end');
  const seqs = [...new Set(recs.map(r => r.seq))];
  const truth = [...allTruth.values()].filter(x => x.onset >= T_ON + 300 && x.onset + x.mt < T_OFF);
  const checks = [];
  const check = (name, ok, info = '') => checks.push({ name, ok: !!ok, info });

  check('1 session.json', sess.participant === 'pilot' && sess.session === st.session && sess.params.delayMs === DELAY, st.session);
  check('2 trials: block_start, 6 per sequence, block_end', starts.length === 1 && ends.length === 1 && seqs.length >= 2 &&
    seqs.every(s => recs.filter(r => r.seq === s).length === 6) && recs.every(r => r.block === 1 && r.delayMs === DELAY),
    `${seqs.length} sequences, ${recs.length} stick records`);
  check('2 trials: practice = first practiceN sequences', recs.every(r => r.practice === (r.trial <= P.practiceN)));
  const inOrder = frames.every((f, i) => i === 0 || f.t > frames[i - 1].t);
  check('3 frames: count, order, both hands', frames.length === blockFrames && inOrder &&
    frames.every(f => f.raw.v && f.shown.v && f.blk === 1), `${frames.length} frames (block had ${blockFrames})`);
  const lag = frames.map(f => f.t - f.shown.tq);
  check('3 frames: t - tq = delay', lag.every(x => Math.abs(x - DELAY) < 0.02), `${Math.min(...lag).toFixed(2)}..${Math.max(...lag).toFixed(2)} ms`);
  const rangeOk = recs.filter(r => r.tDrop !== null).every(r => r.tDrop >= frames[0].t && r.tDrop <= frames[frames.length - 1].t);
  check('4 stimulus times (tDrop) are on the frame clock, inside the block', rangeOk);
  const posAt = t => frames.reduce((b, f) => (Math.abs(f.t - t) < Math.abs(b.t - t) ? f : b)).raw.p;
  const moved = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // the first stick of a sequence hangs right above the home ring: the hand only closes there (no reach).
  // Every other stick needs a reach: still before the planned onset, moving after it.
  const reach = truth.filter(x => moved(posAt(x.onset), posAt(x.pressRaw)) > 0.01);
  const inPlace = truth.filter(x => moved(posAt(x.onset), posAt(x.pressRaw)) <= 0.01);
  const onsetOk = reach.length > 0 && reach.every(x => moved(posAt(x.onset - 60), posAt(x.onset - 2 * F)) < 1e-4 && moved(posAt(x.onset), posAt(x.onset + 100)) > 0.01);
  const firstSticks = recs.filter(r => r.order === 0).length;
  check('4 raw hand is still before each planned onset and moving after it (reaches)', onsetOk, `${reach.length} reaches`);
  check('4 the sticks grabbed in place are the first sticks (hand already under them)', inPlace.length === firstSticks,
    `${inPlace.length} in place, ${firstSticks} first sticks`);

  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.info ? `  (${c.info})` : ''}`);
  console.log(`files: ${path.relative(REPO, dir)}`);
  const ok = checks.every(c => c.ok);
  console.log(ok ? 'ALL OK' : 'SOME CHECKS FAILED');
  process.exit(ok ? 0 : 1);
})();
