// Catch latency experiment - headset page: WebXR setup, parameters, remote control.
// Based on the CSE4330 HW4 main.js (via reuse/web/js/main.js, legacy repo foveated_wse).
// M0 (implementation plan §12): the foveation modes, config.json, results playback and
// head-pose recording are removed; the task registry, frame time choice, target frame rate
// and the experiment lock (no reload while P.running) are added.
//
// DEFAULTS, SLIDERS, TOGGLES, CHOICES, RESERVED_KEYS come from js/params.js.
//
// Tasks are written in other files and register themselves before this file runs:
//   CatchTasks.sticks    (js/sticks.js)    P.task === 0
//   CatchTasks.tricatch  (js/tricatch.js)  P.task === 1
// Each task is an object with
//   init(ctx)                      once, at start-up
//   setActive(on)                  when the task is switched on or off
//   update(ctx, tFrame, xrFrame)   every frame, before rendering (tFrame in ms, plan §2)
//   status()                       optional, one line for the info panel
// ctx = { THREE, renderer, scene, camera, P, clock, hand, handPlane }. A task adds its own objects
// to ctx.scene. ctx.hand is refreshed every frame before update (js/hand.js); a task that wants
// the desktop mouse hand sets ctx.handPlane = { point, normal } (world, THREE.Vector3).
// While the current task is not registered, a placeholder scene is shown.

window.CatchTasks = window.CatchTasks || {};
const TASK_NAMES = ['sticks', 'tricatch'];
const EYE_HEIGHT = 1.6;        // m, desktop camera and placeholder scene
const TARGET_FRAME_RATE = 90;  // Hz, requested on session start (plan §2)

(async function main() {
  // ------------------------------------------------------------ parameters
  const P = Object.assign({}, DEFAULTS);
  try { Object.assign(P, JSON.parse(localStorage.getItem('catch-params') || '{}')); } catch (e) {}
  for (const k of Object.keys(P)) if (!(k in DEFAULTS)) delete P[k]; // drop keys of old versions
  P.running = 0; // never resume a block after reload
  // URL overrides for tests, e.g. index.html?task=1&delayMs=100
  // (such a page stays local: it does not link to serve.py, whose shared values would win)
  let urlOverrides = false;
  for (const [k, v] of new URLSearchParams(location.search)) {
    if (k in DEFAULTS && k !== 'running' && isFinite(+v)) { P[k] = +v; urlOverrides = true; }
  }
  const save = () => { try { localStorage.setItem('catch-params', JSON.stringify(P)); } catch (e) {} };

  // ------------------------------------------------------------- renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  document.body.appendChild(renderer.domElement);
  document.body.appendChild(THREE.VRButton.createButton(renderer));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141a2a); // dark navy: the gray arm tip must stand out (plan §5.2)

  // Desktop camera. In a WebXR session three.js replaces it with the per-eye cameras.
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);
  camera.position.set(0, EYE_HEIGHT, 0);
  // Desktop view: drag with the RIGHT mouse button (the left button is the grip, js/input.js).
  // Starts looking 6 degrees down, so that a whole 80 cm stick and its fall fit the screen
  // (js/sticks.js DESKTOP_DIST; was 15 degrees for 40 cm sticks).
  const look = { yaw: 0, pitch: -0.10, drag: null };
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
  renderer.domElement.addEventListener('pointerdown', e => { if (e.button === 2) look.drag = [e.clientX, e.clientY]; });
  window.addEventListener('pointerup', e => { if (e.button === 2) look.drag = null; });
  window.addEventListener('pointermove', e => {
    if (!look.drag) return;
    look.yaw += (e.clientX - look.drag[0]) * 0.004;
    look.pitch = Math.max(-1.4, Math.min(1.4, look.pitch + (e.clientY - look.drag[1]) * 0.004));
    look.drag = [e.clientX, e.clientY];
  });

  // Placeholder: shown while the current task is not implemented. Enough to check
  // that WebXR opens on the Quest and head tracking works.
  const placeholder = new THREE.Group();
  scene.add(placeholder);
  placeholder.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.9));
  const dl = new THREE.DirectionalLight(0xffffff, 0.8);
  dl.position.set(1, 3, 1);
  placeholder.add(dl);
  placeholder.add(new THREE.GridHelper(20, 40, 0x88aaff, 0x445566));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20),
    new THREE.MeshStandardMaterial({ color: 0xd9734a, roughness: 0.4 }));
  ball.position.set(0, EYE_HEIGHT, -2);
  placeholder.add(ball);

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // ------------------------------------------------- clock (plan §2: one clock)
  // tFrame: XRFrame.predictedDisplayTime when the browser gives it, else the animation loop time.
  // Both are on the performance.now() clock. Which one is used is shown in the info panel
  // and goes into the session record (M4).
  const clock = { source: 'animation loop time', frameRate: null, lastFrameMs: null, dtMs: null };
  const dtWindow = [];   // frame intervals collected for the status line (M3)

  renderer.xr.addEventListener('sessionstart', () => {
    const session = renderer.xr.getSession();
    clock.frameRate = session && session.frameRate ? session.frameRate : null;
    if (session && session.updateTargetFrameRate && session.supportedFrameRates &&
        Array.from(session.supportedFrameRates).includes(TARGET_FRAME_RATE)) {
      session.updateTargetFrameRate(TARGET_FRAME_RATE)
        .then(() => { clock.frameRate = session.frameRate; updateInfo(); })
        .catch(e => console.warn('updateTargetFrameRate failed', e));
    }
    updateInfo();
  });
  renderer.xr.addEventListener('sessionend', () => { clock.frameRate = null; updateInfo(); });

  // ----------------------------------------------------------------- tasks
  const ctx = { THREE, renderer, scene, camera, P, clock, hand: null, handPlane: null, pause: null, block: null };
  // shared modules: raw input (input.js) and the shown hand with grip events (hand.js)
  if (window.CatchInput) CatchInput.init(ctx);
  if (window.CatchHand) CatchHand.init(ctx);
  if (window.CatchLog) CatchLog.init(ctx);        // M4: records while a block runs (js/logger.js)
  for (const name of TASK_NAMES) {
    const m = CatchTasks[name];
    if (!m) continue;
    try { if (m.init) m.init(ctx); }
    catch (e) { console.error(`task ${name}: init failed`, e); delete CatchTasks[name]; }
  }
  let activeName = null;
  function applyTask() {
    const name = TASK_NAMES[P.task];
    if (name === activeName) return;
    const prev = CatchTasks[activeName], next = CatchTasks[name];
    if (prev && prev.setActive) prev.setActive(false);
    if (next && next.setActive) next.setActive(true);
    placeholder.visible = !next;
    activeName = name;
    updateInfo();
  }

  // M3 (2026-11-30): entering or leaving VR starts the active task again from calibration, so a placement
  // made on the PC (0.95 m away, scene pushed ahead) is never used in the headset, and the delay buffer
  // does not mix desktop and headset samples.
  function restartTaskForSession() {
    const m = CatchTasks[activeName];
    if (window.CatchHand && CatchHand.reset) CatchHand.reset();
    if (m && m.setActive) m.setActive(true);
    updateInfo();
  }
  renderer.xr.addEventListener('sessionstart', restartTaskForSession);
  renderer.xr.addEventListener('sessionend', restartTaskForSession);

  // ---------------------------------------------------------------- frame
  function frame(t, xrFrame) {
    let tFrame = t;
    if (xrFrame && typeof xrFrame.predictedDisplayTime === 'number') {
      tFrame = xrFrame.predictedDisplayTime;
      clock.source = 'XRFrame.predictedDisplayTime';
    } else if (xrFrame) {
      clock.source = 'animation loop time (no predictedDisplayTime)';
    }
    clock.dtMs = clock.lastFrameMs === null ? null : tFrame - clock.lastFrameMs;
    if (clock.dtMs !== null) dtWindow.push(clock.dtMs);   // frame intervals of the last second (status line)
    clock.lastFrameMs = tFrame;

    if (!renderer.xr.isPresenting) {
      camera.rotation.set(-look.pitch, -look.yaw, 0, 'YXZ');
      camera.updateMatrixWorld();
    }

    if (window.CatchHand) ctx.hand = CatchHand.update(ctx, tFrame, xrFrame);
    const m = CatchTasks[activeName];
    if (m && m.update) m.update(ctx, tFrame, xrFrame);
    // M4: keep this frame (raw and shown hand) while a block runs; the trial counter joins frames to trials
    if (window.CatchLog) CatchLog.frame(tFrame, activeName, m ? (m.seqCount ?? m.count ?? null) : null, clock.dtMs);
    else ball.rotation.y = tFrame * 0.0005;
    // M4: all trials of the block recorded -> the headset ends the block itself (js/blocks.js)
    if (window.CatchBlocks && CatchBlocks.frame(ctx)) setters.running(0);
    // booth mode (12-03): task A -> task B -> score, one visitor cycle (js/booth.js)
    if (window.CatchBooth) CatchBooth.frame(ctx, tFrame, setters);

    renderer.render(scene, camera);
  }

  // ------------------------------------------------------------------- UI
  const panel = document.getElementById('panel');
  document.getElementById('btn').onclick = () => panel.classList.toggle('hidden');

  // Called after a parameter changes, before it is pushed. prev: the value before.
  function onChange(key, prev) {
    if (key === 'task') { applyTask(); if (window.CatchBlocks) CatchBlocks.clearPause(ctx); }
    if (key === 'running' && window.CatchBlocks && !!P.running !== !!prev && !P.booth) {
      // M4: block start empties the delay line, seeds and restarts the task; block end pauses it
      if (P.running) { CatchBlocks.start(ctx, CatchTasks[activeName]); if (setters.rating) setters.rating(P.rating, true); }
      else CatchBlocks.stop(ctx);
    }
    if (key === 'rating' && window.CatchBlocks) CatchBlocks.rating(ctx);
    if (key === 'boothCycle' && window.CatchBooth && P.booth) CatchBooth.start(ctx, setters);
    if (key === 'running') updateInfo();
  }

  // setters[key](value, fromRemote): update P and the panel; push to serve.py if local
  const setters = {};
  const box = document.getElementById('sliders');
  SLIDERS.forEach(([key, label, min, max, step]) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<span>${label}</span>
      <input type="range" min="${min}" max="${max}" step="${step}">
      <input type="number" min="${min}" max="${max}" step="${step}">`;
    const [range, num] = row.querySelectorAll('input');
    // returns false when the value is refused (locked during a block, params.js lockedNow)
    setters[key] = (v, fromRemote) => {
      v = Math.min(max, Math.max(min, parseFloat(v)));
      if (!isFinite(v)) return true;
      v = +v.toFixed(4);
      if (v !== P[key] && lockedNow(P, key)) { range.value = num.value = P[key]; return false; }
      const prev = P[key];
      P[key] = v; range.value = num.value = P[key];
      save(); onChange(key, prev);
      if (!fromRemote) push();
      return true;
    };
    range.oninput = () => setters[key](range.value);
    num.onchange = () => setters[key](num.value);
    range.value = num.value = P[key];
    box.appendChild(row);
  });

  const tbox = document.getElementById('toggles');
  TOGGLES.forEach(([key, label, k]) => {
    const l = document.createElement('label');
    l.innerHTML = `<input type="checkbox"> ${label} (${keyLabel(k)})`;
    const cb = l.querySelector('input');
    cb.checked = !!P[key];
    setters[key] = (v, fromRemote) => {
      v = v ? 1 : 0;
      if (v !== P[key] && lockedNow(P, key)) { cb.checked = !!P[key]; return false; }
      const prev = P[key];
      P[key] = v; cb.checked = !!v; save(); onChange(key, prev);
      if (!fromRemote) push();
      return true;
    };
    cb.onchange = () => setters[key](cb.checked);
    tbox.appendChild(l);
  });
  CHOICES.forEach(([key, label, options, keys]) => {
    const g = document.createElement('span');
    g.innerHTML = `${label}: ` + options.map((o, i) =>
      `<label><input type="radio" name="${key}" value="${i}"> ${o} (${keys[i]})</label>`).join(' ');
    const radios = [...g.querySelectorAll('input')];
    setters[key] = (v, fromRemote) => {
      v = Math.round(+v);
      if (!(v >= 0 && v < options.length)) return true;
      if (v !== P[key] && lockedNow(P, key)) { radios.forEach((r, i) => { r.checked = i === P[key]; }); return false; }
      const prev = P[key];
      P[key] = v; radios.forEach((r, i) => { r.checked = i === v; }); save(); onChange(key, prev);
      if (!fromRemote) push();
      return true;
    };
    radios.forEach((r, i) => { r.onchange = () => setters[key](i); });
    radios.forEach((r, i) => { r.checked = i === P[key]; });
    tbox.appendChild(g);
  });

  // keys without a control on this page (blockNo, ...): set from serve.py like the others, with the same
  // lock (M4, 12-03: blockNo was ignored, so every planned block was logged as a free one)
  for (const key of Object.keys(DEFAULTS)) {
    if (key in setters) continue;
    setters[key] = (v, fromRemote) => {
      v = +v;
      if (!isFinite(v)) return true;
      if (v !== P[key] && lockedNow(P, key)) return false;
      const prev = P[key];
      P[key] = v; save(); onChange(key, prev);
      if (!fromRemote) push();
      return true;
    };
  }

  document.getElementById('reset').onclick = () => {
    for (const k in DEFAULTS) setters[k](DEFAULTS[k], true);
    push();
  };

  const testOut = document.getElementById('test');
  function selfTest() {
    if (typeof runSelfTest !== 'function') { testOut.textContent = 'self-test: js/selftest.js not written yet'; return; }
    const results = runSelfTest(ctx);
    const n = results.filter(r => r.pass).length;
    testOut.textContent = `self-test ${n} / ${results.length}\n` +
      results.map(r => `${r.pass ? 'PASS' : 'FAIL'} [${r.sec}] ${r.claim}`).join('\n');
  }
  document.getElementById('selftest').onclick = selfTest;

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'number') return;
    if (e.key === 'v') selfTest();
    if (e.key === 'p') panel.classList.toggle('hidden');
    const m = e.shiftKey ? 10 : 1;
    SLIDERS.forEach(([key, , , , step, keys]) => {
      if (!keys) return;
      const [up, down] = keys;
      if (e.key.toLowerCase() === up.toLowerCase()) { setters[key](P[key] + step * m); e.preventDefault(); }
      if (e.key.toLowerCase() === down.toLowerCase()) { setters[key](P[key] - step * m); e.preventDefault(); }
    });
    TOGGLES.forEach(([key, , k]) => { if (e.key === k) { setters[key](!P[key]); e.preventDefault(); } });
    CHOICES.forEach(([key, , , keys]) => { const i = keys.indexOf(e.key); if (i >= 0) setters[key](i); });
  });

  // --------------------------------------------- remote control (serve.py)
  // With serve.py, parameters are shared with control.html on the laptop, and the page
  // reloads itself when a web source is saved - except while a block runs (P.running),
  // so that saving a file never cuts a block (plan §3.6). The reload then happens as soon
  // as the block stops. With a plain static server the first request fails and the page stays local.
  const remote = { on: false, ver: -1, rev: null, pending: false, inflight: false };
  // Every request gives up after FETCH_MS. In the headset (12-02) one request never answered, so the
  // setTimeout chain of poll() stopped for good while the 1 s status kept going: the page stopped
  // taking parameters (task B chosen on the laptop, sticks still shown). Now a 100 ms ticker starts
  // poll() whenever none is running, and a hung request is aborted.
  const FETCH_MS = 2000;
  const fetchT = (url, opt = {}) => {
    const ac = new AbortController(), id = setTimeout(() => ac.abort(), FETCH_MS);
    return fetch(url, Object.assign({ signal: ac.signal }, opt)).finally(() => clearTimeout(id));
  };
  const status = document.getElementById('remote');

  function push() {
    if (!remote.on) return;
    remote.pending = true;
    fetchT('api/params', { method: 'POST', body: JSON.stringify(P) })
      .then(r => r.json()).then(s => { remote.ver = s.ver; })
      .catch(() => {}).finally(() => { remote.pending = false; });
  }

  async function poll() {
    remote.inflight = true;
    try {
      const r = await fetchT('api/params?viewer=1', { cache: 'no-store' });
      if (!r.ok) return;
      const s = await r.json();
      if (!remote.on) { remote.on = true; status.textContent = 'linked to serve.py (control.html)'; }
      if (remote.rev === null) remote.rev = s.rev;
      else if (s.rev !== remote.rev) {
        if (!P.running) { location.reload(); return; }
        status.textContent = 'sources changed: reload after this block';
      }
      if (s.ver === 0) push();                               // server empty: give it ours
      else if (s.ver > remote.ver && !remote.pending) {
        remote.ver = s.ver;
        // 'running' last, so that a block start that also sets task, delay and blockNo starts with them
        // (and a stop that comes with other changes is applied while they are still locked).
        // A refused (locked) value: write ours back, so that the control page shows the real values.
        let refused = false;
        const keys = Object.keys(s.params).filter(k => k !== 'running');
        if ('running' in s.params) keys.push('running');
        for (const k of keys) {
          if (k in setters && s.params[k] !== P[k] && setters[k](s.params[k], true) === false) refused = true;
        }
        if (refused) { push(); status.textContent = 'locked during the block: change refused'; }
      }
    } catch (e) {
      if (remote.on) status.textContent = 'serve.py not reachable';
    } finally {
      remote.inflight = false;
    }
  }
  if (urlOverrides) status.textContent = 'URL parameters: not linked to serve.py';
  else {
    poll();
    setInterval(() => { if (remote.on && !remote.inflight) poll(); }, 100);
  }

  // M3 (2026-11-30): headset status, once a second, to serve.py (/api/status) for the laptop control page.
  // Inside the headset the HTML panel cannot be seen, so this is how the checks of guide 7.4 are read.
  function headsetStatus() {
    const dts = dtWindow.splice(0);
    const mean = dts.length ? dts.reduce((u, v) => u + v, 0) / dts.length : null;
    const st = window.CatchInput ? CatchInput.stats : {};
    const h = ctx.hand;
    const tri = CatchTasks.tricatch && CatchTasks.tricatch.audioInfo ? CatchTasks.tricatch.audioInfo() : null;
    return {
      presenting: renderer.xr.isPresenting, clock: clock.source, frameRate: clock.frameRate,
      frameMs: mean === null ? null : +mean.toFixed(2), frameMsMax: dts.length ? +Math.max(...dts).toFixed(2) : null,
      frames: dts.length, hand: P.hand === 1 ? 'left' : 'right', inputSources: st.sources || '',
      grip: st.lastGrip, lostFrames: st.lostFrames || 0, missingHand: st.missingHand || 0, emulated: !!st.emulated,
      handValid: !!(h && h.raw && h.raw.valid), handSource: h && h.raw ? h.raw.source : null,
      delayMs: P.delayMs, task: TASK_NAMES[P.task],
      taskStatus: CatchTasks[activeName] && CatchTasks[activeName].status ? CatchTasks[activeName].status() : null,
      audio: tri,
      record: window.CatchLog ? CatchLog.status() : null,
      block: window.CatchBlocks ? CatchBlocks.status(ctx) : null, blockNo: P.blockNo,
      booth: window.CatchBooth ? CatchBooth.status() : null,
    };
  }
  function postStatus(s) {
    if (!remote.on) return;
    fetchT('api/status', { method: 'POST', body: JSON.stringify(s) }).catch(() => {});
  }

  function updateInfo() {
    const hs = headsetStatus();
    postStatus(hs);
    const name = TASK_NAMES[P.task];
    const have = TASK_NAMES.map(n => {
      const m = CatchTasks[n];
      return !m ? `${n}: not written` : m.status ? m.status() : `${n}: ready`;
    }).join('\n');
    const fr = clock.frameRate ? `${clock.frameRate} Hz` : (renderer.xr.isPresenting ? 'unknown' : '-');
    document.getElementById('info').textContent =
      `task: ${name}${CatchTasks[name] ? '' : ' (placeholder scene)'}\n${have}\n` +
      `block: ${P.running ? 'running (reload and parameters locked)' : 'stopped'}${hs.block ? ` · ${hs.block}` : ''}\n` +
      `clock: ${clock.source}${clock.dtMs ? `, frame ${clock.dtMs.toFixed(1)} ms` : ''}\n` +
      `frame rate: ${fr}${hs.frameMs !== null ? `, mean ${hs.frameMs} ms, max ${hs.frameMsMax} ms (${hs.frames} frames/s)` : ''}\n` +
      `input: ${hs.presenting ? `${hs.hand} controller, sources [${hs.inputSources}], grip ${hs.grip}, lost ${hs.lostFrames}, missing ${hs.missingHand}` : 'mouse'}\n` +
      `WebXR: ${'xr' in navigator ? 'available' : 'not available'}${window.isSecureContext ? '' : ' (needs https or localhost)'}`;
  }

  resize();
  applyTask();
  setInterval(updateInfo, 1000);

  // index.html?selftest=1: run the self-test once at start-up (headless check)
  if (new URLSearchParams(location.search).has('selftest')) {
    setTimeout(() => { selfTest(); document.title = 'selftest done'; }, 0);
  }
  renderer.setAnimationLoop(frame);
})().catch(e => {
  const msg = document.getElementById('msg');
  msg.textContent = `Viewer failed to start: ${e.message}`;
  msg.style.display = 'flex';
  console.error(e);
});
