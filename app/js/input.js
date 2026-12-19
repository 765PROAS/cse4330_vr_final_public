// Catch latency experiment - raw hand input, sampled once per frame (implementation plan §3.1).
// Desktop (M1-A): the mouse ray meets the task's hand plane (ctx.handPlane, set by the task) and that
// point is the hand; the left mouse button is the grip.
// Headset (M3, 2026-11-30): the controller of the chosen hand (P.hand: 0 right, 1 left) from
// xrFrame.session.inputSources; position and orientation of its gripSpace, the hand point 3 cm ahead
// of the grip origin (-Z of the grip space), and gamepad.buttons[1] (squeeze) as the grip.
// The headset branch uses plain math only, so selftest.js can drive it with fake XR objects in node.

(function (root) {
  const HAND_POINT_AHEAD = 0.03;      // m, hand point ahead of the grip origin along -Z (plan §3.3)
  const mouse = { ndc: null, down: 0 };
  let ray = null, plane = null, hit = null;
  // statistics for the headset status line (main.js -> control.html)
  const stats = { sources: '', lostFrames: 0, missingHand: 0, lastGrip: null, emulated: false };

  // rotate v by the unit quaternion {x, y, z, w}: v' = q v q*
  function qrot(q, v) {
    const { x, y, z, w } = q;
    const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
  }

  function init(ctx) {
    const { THREE, renderer } = ctx;
    ray = new THREE.Raycaster();
    plane = new THREE.Plane();
    hit = new THREE.Vector3();
    const el = renderer.domElement;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      mouse.ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    });
    el.addEventListener('pointerleave', () => { mouse.ndc = null; });
    el.addEventListener('pointerdown', e => { if (e.button === 0) mouse.down = 1; });
    window.addEventListener('pointerup', e => { if (e.button === 0) mouse.down = 0; });
  }

  // headset: the chosen controller's grip pose and squeeze value
  function sampleXR(ctx, tFrame, xrFrame) {
    const want = ctx.P && ctx.P.hand === 1 ? 'left' : 'right';
    const none = { t: tFrame, valid: false, p: null, q: null, grip: 0, source: `xr-${want}` };
    const ref = ctx.renderer.xr.getReferenceSpace();
    if (!xrFrame || !ref) return none;
    const list = Array.from(xrFrame.session.inputSources || []);
    stats.sources = list.map(s => `${s.handedness}${s.gamepad ? '' : '(no gamepad)'}${s.hand ? '(hand tracking)' : ''}`).join(', ');
    const src = list.find(s => s.handedness === want && s.gripSpace);
    if (!src) { stats.missingHand++; return none; }       // never switch to the other hand silently
    const b = src.gamepad && src.gamepad.buttons;
    const grip = b && b[1] ? b[1].value : 0;
    stats.lastGrip = grip;
    const pose = xrFrame.getPose(src.gripSpace, ref);
    if (!pose) { stats.lostFrames++; return Object.assign(none, { grip }); }
    const pos = pose.transform.position, ori = pose.transform.orientation;
    const ahead = qrot(ori, [0, 0, -HAND_POINT_AHEAD]);
    stats.emulated = !!pose.emulatedPosition;
    return {
      t: tFrame, valid: true, p: [pos.x + ahead[0], pos.y + ahead[1], pos.z + ahead[2]],
      q: [ori.x, ori.y, ori.z, ori.w], grip, source: `xr-${want}`, emulated: !!pose.emulatedPosition,
    };
  }

  // Returns the raw sample of the hand used in the task: {t, valid, p:[x,y,z] world, q, grip 0..1, source}
  function sample(ctx, tFrame, xrFrame) {
    if (ctx.renderer.xr.isPresenting) return sampleXR(ctx, tFrame, xrFrame);
    const hp = ctx.handPlane;
    if (!mouse.ndc || !hp) return { t: tFrame, valid: false, p: null, grip: mouse.down, source: 'mouse' };
    ray.setFromCamera(mouse.ndc, ctx.camera);
    plane.setFromNormalAndCoplanarPoint(hp.normal, hp.point);
    const ok = ray.ray.intersectPlane(plane, hit);
    return { t: tFrame, valid: !!ok, p: ok ? [hit.x, hit.y, hit.z] : null, grip: mouse.down, source: 'mouse' };
  }

  root.CatchInput = { init, sample, sampleXR, stats, HAND_POINT_AHEAD };
})(typeof window !== 'undefined' ? window : globalThis);
