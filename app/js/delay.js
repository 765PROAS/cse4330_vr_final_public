// Catch latency experiment - delay line for the hand (implementation plan §3.2).
// Plain JS without three.js, so that selftest.js can check it in node too.
//
// Every frame hand.js pushes the raw hand sample {t, valid, p:[x,y,z], q:[x,y,z,w]|null, grip}.
// at(tq) returns the hand as it was at time tq (= now - delay):
//   position     linear interpolation between the two samples around tq
//   orientation  slerp between the same two samples (when both have q)
//   grip         NOT interpolated: the value of the older sample (a button is a step;
//                interpolating it would blur the press time)
//   tq earlier than the oldest sample -> the oldest POSITION, grip 0 (start-up or after clear():
//                the state at tq is unknown; showing the oldest grip would make a press that
//                happened at the start appear without any delay)
//   tq later than the newest sample   -> the newest sample (delay 0)
// predictAt(tq, horizonMs) adds the velocity of the last k samples before tq times the horizon:
//   p_hat = p(tq) + v * horizon   (constant-velocity prediction, the predict step of a Kalman
//   filter with a constant-velocity model; the M7 extension, plan §10)

(function (root) {
  const lerp3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

  function slerp(qa, qb, u) {
    let [ax, ay, az, aw] = qa, [bx, by, bz, bw] = qb;
    let cos = ax * bx + ay * by + az * bz + aw * bw;
    if (cos < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; cos = -cos; }   // shortest path
    let ka, kb;
    if (cos > 0.9995) { ka = 1 - u; kb = u; }                               // nearly equal: lerp
    else {
      const th = Math.acos(cos), s = Math.sin(th);
      ka = Math.sin((1 - u) * th) / s; kb = Math.sin(u * th) / s;
    }
    const q = [ax * ka + bx * kb, ay * ka + by * kb, az * ka + bz * kb, aw * ka + bw * kb];
    const n = Math.hypot(q[0], q[1], q[2], q[3]);
    return q.map(v => v / n);
  }

  class DelayLine {
    constructor(capacity = 256) {   // 256 samples = about 2.8 s at 90 Hz
      this.buf = new Array(capacity);
      this.cap = capacity;
      this.head = 0;                // next write position
      this.len = 0;
    }

    clear() { this.head = 0; this.len = 0; }

    // sample: {t, p, q, grip}; only valid samples are pushed (tracking loss frames are skipped)
    push(s) {
      if (this.len && s.t <= this.get(this.len - 1).t) return;   // keep times increasing
      this.buf[this.head] = s;
      this.head = (this.head + 1) % this.cap;
      this.len = Math.min(this.len + 1, this.cap);
    }

    // i = 0 oldest ... len-1 newest
    get(i) { return this.buf[(this.head - this.len + i + this.cap) % this.cap]; }

    at(tq) {
      if (!this.len) return { valid: false, t: tq, p: null, q: null, grip: 0, srcT: null };
      const newest = this.get(this.len - 1), oldest = this.get(0);
      if (tq >= newest.t) return { valid: true, t: tq, p: newest.p.slice(), q: newest.q ? newest.q.slice() : null, grip: newest.grip, srcT: newest.t };
      if (tq < oldest.t) return { valid: true, t: tq, p: oldest.p.slice(), q: oldest.q ? oldest.q.slice() : null, grip: 0, srcT: oldest.t, early: true };
      if (tq === oldest.t) return { valid: true, t: tq, p: oldest.p.slice(), q: oldest.q ? oldest.q.slice() : null, grip: oldest.grip, srcT: oldest.t };
      let i = this.len - 2;
      while (i > 0 && this.get(i).t > tq) i--;               // newest-first search: the delay is short
      const a = this.get(i), b = this.get(i + 1);
      const u = (tq - a.t) / (b.t - a.t);
      return {
        valid: true, t: tq, p: lerp3(a.p, b.p, u),
        q: a.q && b.q ? slerp(a.q, b.q, u) : (a.q ? a.q.slice() : null),
        grip: a.grip, srcT: a.t,
      };
    }

    // least-squares velocity (m/s) of the last k samples at or before tq
    velocityAt(tq, k = 3) {
      const pts = [];
      for (let i = this.len - 1; i >= 0 && pts.length < k; i--) { const s = this.get(i); if (s.t <= tq) pts.push(s); }
      if (pts.length < 2) return [0, 0, 0];
      const n = pts.length, tm = pts.reduce((u, s) => u + s.t, 0) / n;
      let den = 0;
      for (const s of pts) den += (s.t - tm) ** 2;
      if (den === 0) return [0, 0, 0];
      const v = [0, 0, 0];
      for (let d = 0; d < 3; d++) {
        const pm = pts.reduce((u, s) => u + s.p[d], 0) / n;
        let num = 0;
        for (const s of pts) num += (s.t - tm) * (s.p[d] - pm);
        v[d] = (num / den) * 1000;   // per ms -> per s
      }
      return v;
    }

    predictAt(tq, horizonMs, k = 3) {
      const s = this.at(tq);
      if (!s.valid || horizonMs <= 0) return s;
      const v = this.velocityAt(tq, k), h = horizonMs / 1000;
      s.p = [s.p[0] + v[0] * h, s.p[1] + v[1] * h, s.p[2] + v[2] * h];
      s.predicted = true;
      return s;
    }
  }

  root.DelayLine = DelayLine;
  root.DelayMath = { slerp, lerp3 };
})(typeof window !== 'undefined' ? window : globalThis);
