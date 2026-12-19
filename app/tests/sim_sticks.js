// Headless run of the real task A code (js/delay.js + js/hand.js + js/sticks.js + the ?bot= scripted
// hand) with three.js math and no WebGL.
//
//   node app/tests/sim_sticks.js                    bot 200 ms, delays 0 25 50 100, teleporting bot
//   node app/tests/sim_sticks.js 200 smooth         smooth bot (min-jerk, 250 ms moves)
//   node app/tests/sim_sticks.js 350                bot 350 ms
//   node app/tests/sim_sticks.js 200 smooth verbose also print state changes
//
// For each delay it runs 40 s at 72 Hz and checks (M2 completion criteria, plan §12):
//   A. every grip event arrives exactly delay after the real press: t - tRaw - delay in [0, 1 frame)
//   B. the real press time of each stick equals the bot's planned press (bot.truth) within one frame
// and prints the catch count and the mean grab time (= reaction + movement + delay).
const path = require('path'), fs = require('fs'), vm = require('vm');
const A = path.join(__dirname, '..');
const BOT = process.argv[2] || '200';
const SMOOTH = process.argv.includes('smooth'), VERBOSE = process.argv.includes('verbose');
const HZ = 72, F = 1000 / HZ, RUN_MS = 40000;

function runOnce(delayMs) {
  // fresh global state for every run (the scripts keep module-level state)
  global.window = global;
  global.location = { search: `?bot=${BOT}${SMOOTH ? '&smooth=1' : ''}` };
  const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
  global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
  global.console.table = () => {};
  global.THREE = require(path.join(A, 'js/libs/three.min.js'));
  delete global.CatchTasks;
  for (const f of ['params', 'trials', 'delay', 'hand', 'sticks'])
    vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });
  const THREE = global.THREE;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
  camera.position.set(0, 1.6, 0); camera.rotation.set(-0.26, 0, 0, 'YXZ'); camera.updateMatrixWorld();
  const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { delayMs: delayMs });
  const ctx = { THREE, scene, camera, P, renderer: { xr: { isPresenting: false } }, hand: null, handPlane: null };
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx); const task = CatchTasks.sticks; task.init(ctx); task.setActive(true);

  const lagErr = [], truthErr = [], seqs = [];
  let lastState = null, lastSeq = null;
  for (let t = 0; t < RUN_MS; t += F) {
    ctx.hand = CatchHand.update(ctx, t, null);
    for (const e of ctx.hand.events) lagErr.push(e.t - e.tRaw - delayMs);
    task.update(ctx, t, null);
    const seq = task.seq;
    if (VERBOSE && seq && seq.state !== lastState) { process.stderr.write(`  ${t.toFixed(0).padStart(6)} ms  ${seq.state}
`); lastState = seq.state; }
    if (seq && seq.state === 'DONE' && lastSeq !== seq) {
      lastSeq = seq;
      const res = seq.results(), truth = task.bot.truth;
      for (const r of res) {
        const tr = truth.find(x => x.stick === r.stick);
        if (tr && r.tGrabRaw !== null) truthErr.push(r.tGrabRaw - tr.pressRaw);
      }
      seqs.push({ sum: seq.summary(), res });
    }
  }
  console.log = log;
  return { lagErr, truthErr, seqs };
}

// each delay level runs in its own node process: the app scripts declare top-level consts
// (params.js), so they cannot be loaded twice into one context
const ONE = process.argv.find(a => a.startsWith('--one='));
if (ONE) {
  const r = runOnce(+ONE.slice(6));
  process.stdout.write(JSON.stringify({ lagErr: r.lagErr, truthErr: r.truthErr, all: r.seqs.flatMap(s => s.res), nSeq: r.seqs.length }));
  process.exit(0);
}
const { execFileSync } = require('child_process');
const fmt = a => (a.length ? `${Math.min(...a).toFixed(1)} .. ${Math.max(...a).toFixed(1)}` : '-');
const mean = a => (a.length ? a.reduce((u, v) => u + v, 0) / a.length : NaN);
console.log(`bot ${BOT} ms, ${SMOOTH ? 'smooth (min-jerk 250 ms)' : 'teleport'}, ${HZ} Hz, ${RUN_MS / 1000} s per delay`);
console.log('delay | seq | caught/sticks | first stick grab ms | moving sticks grab ms | A: t-tRaw-delay (ms) | B: tRaw-truth (ms)');
let ok = true;
for (const D of [0, 25, 50, 100]) {
  const args = [__filename, BOT].concat(SMOOTH ? ['smooth'] : [], [`--one=${D}`]);
  const r = JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const all = r.all;
  r.seqs = { length: r.nSeq };
  const first = all.filter(x => x.order === 0 && x.rt !== null).map(x => x.rt);
  const moving = all.filter(x => x.order > 0 && x.rt !== null).map(x => x.rt);
  const caught = all.filter(x => x.caught).length;
  const aOk = r.lagErr.length > 0 && r.lagErr.every(e => e >= -1e-6 && e < F);
  const bOk = r.truthErr.length > 0 && r.truthErr.every(e => e >= -1e-6 && e < F);
  ok = ok && aOk && bOk;
  console.log(`${String(D).padStart(5)} | ${String(r.seqs.length).padStart(3)} | ${String(caught).padStart(6)}/${String(all.length).padEnd(6)} | ` +
    `${mean(first).toFixed(1).padStart(19)} | ${mean(moving).toFixed(1).padStart(21)} | ${(fmt(r.lagErr) + (aOk ? ' ok' : ' FAIL')).padStart(20)} | ${fmt(r.truthErr)}${bOk ? ' ok' : ' FAIL'}`);
}
console.log(ok ? 'ALL OK' : 'SOME CHECKS FAILED');
process.exit(ok ? 0 : 1);
