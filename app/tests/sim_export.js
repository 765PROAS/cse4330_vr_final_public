// Recorded session from the real task code and the smooth scripted hand, without a headset or a server
// (2026-12-03, for analysis/tests/test_onset.py). Same as sim_record.js, but js/logger.js sends to a
// stand-in fetch that writes what app/serve.py would write, into one folder:
//   <out>/session.json, trials.jsonl, frames.jsonl   (same format as data/<P>/<session>/)
//   <out>/truth.jsonl   the bot's planned movement onsets: ground truth for analysis/onset.py
//
//   node app/tests/sim_export.js <out folder> <A|B> <delayMs> [seconds=60] [Hz=72]
//
// Task A: bot ?bot=200&smooth=1 (leaves 200 ms after each drop, minimum-jerk reach in 250 ms; the first
// stick hangs above the ring: no reach). Task B: bot ?bot=1 (rests in the home ring, leaves 200 ms after
// the call). Neither bot corrects for the delay, so the true RT is 200 ms at every delay level.
const path = require('path'), fs = require('fs'), vm = require('vm');
const A = path.join(__dirname, '..');
const [OUT, TASK = 'A', DELAY_S = '50', SECS = '60', HZ_S = '72'] = process.argv.slice(2);
if (!OUT) { console.error('usage: node sim_export.js <out folder> <A|B> <delayMs> [seconds] [Hz]'); process.exit(2); }
const DELAY = +DELAY_S, HZ = +HZ_S, F = 1000 / HZ, RUN_MS = +SECS * 1000;
fs.mkdirSync(OUT, { recursive: true });
for (const f of ['session.json', 'trials.jsonl', 'frames.jsonl', 'truth.jsonl']) fs.rmSync(path.join(OUT, f), { force: true });

global.window = global;
global.location = { search: TASK === 'A' ? '?bot=200&smooth=1' : '?bot=1' };
const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
global.addEventListener = () => {};
console.table = () => {};
global.THREE = require(path.join(A, 'js/libs/three.min.js'));
// stand-in for serve.py: the same files, the same one-object-per-line JSON
global.fetch = async (url, opt) => {
  const body = JSON.parse(opt.body), u = String(url);
  let out;
  if (u.endsWith('api/session')) {
    fs.writeFileSync(path.join(OUT, 'session.json'),
      JSON.stringify(Object.assign({}, body.meta, { session: 'sim', participant: body.participant }), null, 1));
    out = { session: 'sim' };
  } else {
    const kind = u.endsWith('api/trial') ? 'trials' : 'frames', rows = body[kind === 'trials' ? 'records' : 'frames'];
    fs.appendFileSync(path.join(OUT, `${kind}.jsonl`), rows.map(r => JSON.stringify(r) + '\n').join(''));
    out = { ok: true };
  }
  return { ok: true, status: 200, json: async () => out };
};
const files = ['params', 'trials', 'delay', 'hand', TASK === 'A' ? 'sticks' : 'tricatch', 'logger'];
for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
camera.position.set(0, 1.6, 0); camera.rotation.set(-0.10, 0, 0, 'YXZ'); camera.updateMatrixWorld();
const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { delayMs: DELAY, task: TASK === 'A' ? 0 : 1, participant: 0, running: 0 });
// SIM_CALL_JITTER=0 (12-06): task B call at a fixed time after the release, as before the call jitter.
// test_metrics.py needs it: the bot ignores the delay, so every delay level should give the same times
if (process.env.SIM_CALL_JITTER !== undefined) P.callJitter = +process.env.SIM_CALL_JITTER;
const clock = { source: `sim (${HZ} Hz)`, frameRate: HZ };
const ctx = { THREE, scene, camera, P, clock, renderer: { xr: { isPresenting: false, addEventListener: () => {} } }, hand: null, handPlane: null };

(async () => {
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx);
  const task = TASK === 'A' ? CatchTasks.sticks : CatchTasks.tricatch;
  task.init(ctx); task.setActive(true);
  CatchLog.ctx = ctx;
  const T_ON = 1000, T_OFF = 1000 + RUN_MS;
  const truth = new Map();
  let lastT = null;
  for (let t = 0; t < T_OFF + 1000; t += F) {
    P.running = t >= T_ON && t < T_OFF ? 1 : 0;
    ctx.hand = CatchHand.update(ctx, t, null);
    task.update(ctx, t, null);
    CatchLog.frame(t, TASK === 'A' ? 'sticks' : 'tricatch', TASK === 'A' ? task.seqCount : task.count, lastT === null ? null : t - lastT);
    if (TASK === 'A') for (const x of task.bot.truth) truth.set(`${task.bot.truthSeq}:${x.stick}`, Object.assign({ seq: task.bot.truthSeq }, x));
    else for (const x of task.botTruth) truth.set(`${x.throw}`, x);
    lastT = t;
  }
  console.log = log;
  for (let k = 0; k < 20 && CatchLog.sessions.some(s => !s.id || s.trials.length || s.frames.length); k++) await CatchLog.flush();
  fs.writeFileSync(path.join(OUT, 'truth.jsonl'), [...truth.values()].map(x => JSON.stringify(x) + '\n').join(''));
  const st = CatchLog.status();
  console.log(JSON.stringify({ out: OUT, task: TASK, delayMs: DELAY, hz: HZ, frames: st.sentFrames, trials: st.sentTrials, truth: truth.size, errors: st.errors }));
  process.exit(st.errors ? 1 : 0);
})();
