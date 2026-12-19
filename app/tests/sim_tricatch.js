// Headless run of the real task B code (js/delay.js + js/hand.js + js/tricatch.js + the ?bot= scripted
// hand) with three.js math and no WebGL. For each delay level (0 / 25 / 50 / 100 ms) it runs 60 s at
// 72 Hz in its own node process and checks:
//   A. every grip event arrives exactly delay after the real press: t - tRaw - delay in [0, 1 frame)
//   B. the recorded miss distance dCalled equals how far the called tip really moved between the bot's
//      press (bot.p = tip position then) and the moment the delayed press arrived (within 1 mm)
//   C. (2026-12-03) every throw starts from the home ring, the bot (which leaves 200 ms after the call)
//      is never marked as an early start, and its planned onset (botTruth) is tCall + 200 ms
// and prints success counts and dCalled next to the prediction |v_tip| x (t - tRaw)  (plan §5.7).
//   node app/tests/sim_tricatch.js
const path = require('path'), fs = require('fs'), vm = require('vm');
const A = path.join(__dirname, '..');
const HZ = 72, F = 1000 / HZ, RUN_MS = 60000;

function runOnce(delayMs) {
  global.window = global;
  global.location = { search: '?bot=1' };
  const ctx2d = new Proxy({}, { get: (o, k) => (k === 'canvas' ? { width: 1024, height: 192 } : () => {}), set: () => true });
  global.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
  global.addEventListener = () => {};
  global.THREE = require(path.join(A, 'js/libs/three.min.js'));
  for (const f of ['params', 'trials', 'delay', 'hand', 'tricatch'])
    vm.runInThisContext(fs.readFileSync(path.join(A, `js/${f}.js`), 'utf8'), { filename: f + '.js' });
  const THREE = global.THREE;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1.5, 0.05, 100);
  camera.position.set(0, 1.6, 0); camera.rotation.set(-0.10, 0, 0, 'YXZ'); camera.updateMatrixWorld();
  const P = Object.assign({}, vm.runInThisContext('DEFAULTS'), { delayMs, task: 1 });
  const ctx = { THREE, scene, camera, P, renderer: { xr: { isPresenting: false, addEventListener: () => {} } }, hand: null, handPlane: null };
  const log = console.log; console.log = () => {};
  CatchHand.init(ctx); const task = CatchTasks.tricatch; task.init(ctx); task.setActive(true);

  const lagErr = [], geomErr = [], rows = [];
  let lastThrow = null;
  for (let t = 0; t < RUN_MS; t += F) {
    ctx.hand = CatchHand.update(ctx, t, null);
    for (const e of ctx.hand.events) lagErr.push(e.t - e.tRaw - delayMs);
    task.update(ctx, t, null);
    const th = task.throw;
    if (th && th.state === 'DONE' && lastThrow !== th) {
      lastThrow = th;
      const r = th.result();
      if (r.tGrabDelayed !== null && task.botAt && task.botAt.th === th) {
        const tipNow = th.tipOf(th.color, th.posAt(r.tGrabDelayed), th.quatAt(r.tGrabDelayed));
        const moved = Math.hypot(...[0, 1, 2].map(k => tipNow[k] - task.botAt.p[k]));
        geomErr.push(Math.abs(moved - r.dCalled));
        rows.push({ outcome: r.outcome, dCalled: r.dCalled, pred: Math.hypot(...r.vTip) * (r.tGrabDelayed - r.tGrabRaw) / 1000 });
      } else rows.push({ outcome: r.outcome, dCalled: null, pred: null });
      const tr = task.botTruth[task.botTruth.length - 1];
      Object.assign(rows[rows.length - 1], { home: !!r.home, early: r.early, onsetErr: tr ? tr.onset - r.tCall - 200 : null });
    }
  }
  console.log = log;
  return { lagErr, geomErr, rows };
}

const ONE = process.argv.find(a => a.startsWith('--one='));
if (ONE) { process.stdout.write(JSON.stringify(runOnce(+ONE.slice(6)))); process.exit(0); }

const { execFileSync } = require('child_process');
const mean = a => (a.length ? a.reduce((u, v) => u + v, 0) / a.length : NaN);
console.log(`task B bot (presses the called tip 20 ms before arrival), ${HZ} Hz, ${RUN_MS / 1000} s per delay`);
console.log('delay | throws | success / color err / near miss / no grab | mean dCalled cm | mean |v|x(t-tRaw) cm | A: t-tRaw-delay | B: geometry err | C');
let ok = true;
for (const D of [0, 25, 50, 100]) {
  const r = JSON.parse(execFileSync(process.execPath, [__filename, `--one=${D}`], { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const n = k => r.rows.filter(x => x.outcome === k).length;
  const dc = r.rows.filter(x => x.dCalled !== null);
  const aOk = r.lagErr.length > 0 && r.lagErr.every(e => e >= -1e-6 && e < F);
  const bOk = r.geomErr.length > 0 && r.geomErr.every(e => e < 1e-3);
  const cOk = r.rows.length > 0 && r.rows.every(x => x.home && !x.early && x.onsetErr !== null && Math.abs(x.onsetErr) < 1e-6);
  ok = ok && aOk && bOk && cOk;
  console.log(`${String(D).padStart(5)} | ${String(r.rows.length).padStart(6)} | ${String(n('success')).padStart(7)} / ${String(n('color_error')).padStart(9)} / ${String(n('near_miss')).padStart(9)} / ${String(n('no_grab')).padStart(7)} | ` +
    `${(mean(dc.map(x => x.dCalled)) * 100).toFixed(1).padStart(15)} | ${(mean(dc.map(x => x.pred)) * 100).toFixed(1).padStart(20)} | ` +
    `${(Math.min(...r.lagErr).toFixed(1) + '..' + Math.max(...r.lagErr).toFixed(1) + (aOk ? ' ok' : ' FAIL')).padStart(15)} | ${(Math.max(...r.geomErr) * 1000).toFixed(3)} mm${bOk ? ' ok' : ' FAIL'} | C: home ${cOk ? 'ok' : 'FAIL'}`);
}
console.log(ok ? 'ALL OK' : 'SOME CHECKS FAILED');
process.exit(ok ? 0 : 1);
