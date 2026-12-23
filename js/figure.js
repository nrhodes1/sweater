// The human figure: Anny / MakeHuman body, morphed to measurements, then posed. Units: cm, y up, +z forward.
(function (G) {
  let D = null;
  const UP = 4; // bones per vertex
  async function load(man, b64) {
    const bin = atob(b64), a = new Uint8Array(bin.length);
    for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
    const buf = await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = man.n, t = {};
    for (const k in man.t) t[k] = { i: new Uint16Array(buf, man.t[k].i, man.t[k].c), d: new Int16Array(buf, man.t[k].d, man.t[k].c * 3) };
    const bi = {}; man.bones.forEach((b, i) => bi[b.n] = i);
    const isArm = man.bones.map(b => /arm|hand|index|middle|ring|pinky|thumb/.test(b.n));
    D = {
      n, t, bones: man.bones, bi, isArm, index: new Uint16Array(buf, man.index, man.tris * 3),
      si: new Uint8Array(buf, man.si, n * UP), sw: new Uint8Array(buf, man.sw, n * UP), head: new Uint8Array(buf, man.head, n),
      base: { female: new Float32Array(buf, man.sets.female, n * 3), male: new Float32Array(buf, man.sets.male, n * 3) }
    };
    D.armW = new Float32Array(n);
    for (let v = 0; v < n; v++) for (let k = 0; k < UP; k++) if (isArm[D.si[v * 4 + k]]) D.armW[v] += D.sw[v * 4 + k] / 255;
    return D;
  }
  const add = (V, name, w) => { const m = D.t[name]; if (!m || !w) return; for (let k = 0; k < m.i.length; k++) { const j = m.i[k] * 3; for (let c = 0; c < 3; c++) V[j + c] += w * m.d[k * 3 + c] / 1000 } };
  const signed = (V, k, w) => add(V, k + (w > 0 ? '-incr' : '-decr'), Math.abs(w));
  function hull(p) { // perimeter of the convex hull, which is what a tape measure reads
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = q => { const o = []; for (const r of q) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (r[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (r[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(r) } o.pop(); return o };
    const h = half(p).concat(half(p.slice().reverse())); let L = 0;
    for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; L += Math.hypot(a[0] - b[0], a[1] - b[1]) } return L;
  }
  // Slice by plane (point o, unit normal d); keep(v) filters vertices. Returns the perimeter.
  function slice(V, o, d, keep) {
    const ref = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let u = cr(ref, d); const l = Math.hypot(...u); u = u.map(x => x / l); const w = cr(d, u), p = [], I = D.index;
    const S = v => (V[v * 3] - o[0]) * d[0] + (V[v * 3 + 1] - o[1]) * d[1] + (V[v * 3 + 2] - o[2]) * d[2];
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2]; const sa = S(a), sb = S(b), sc = S(c);
      if ((sa > 0) === (sb > 0) && (sb > 0) === (sc > 0)) continue;
      if (!keep(a) || !keep(b) || !keep(c)) continue;
      for (const [i, j, si, sj] of [[a, b, sa, sb], [b, c, sb, sc], [c, a, sc, sa]]) if ((si > 0) !== (sj > 0)) {
        const k = si / (si - sj), q = [0, 1, 2].map(m => V[i * 3 + m] + (V[j * 3 + m] - V[i * 3 + m]) * k - o[m]);
        p.push([q[0] * u[0] + q[1] * u[1] + q[2] * u[2], q[0] * w[0] + q[1] * w[1] + q[2] * w[2]]);
      }
    }
    return p.length > 2 ? hull(p) : 0;
  }
  const height = V => { let a = 1e9, b = -1e9; for (let i = 1; i < V.length; i += 3) { if (V[i] < a) a = V[i]; if (V[i] > b) b = V[i] } return [a, b] };
  const trunk = v => D.armW[v] < .5;
  function band(V, lo, hi, f) { let best = f === Math.min ? 1e9 : 0, at = 0; for (let i = 0; i <= 8; i++) { const y = lo + (hi - lo) * i / 8 + .013, c = slice(V, [0, y, 0], [0, 1, 0], trunk); if (f(c, best) === c) { best = c; at = y } } return [best, at] }
  function joints(V) { return D.bones.map(b => { const o = b.o.slice(); b.v.forEach((v, k) => { for (let c = 0; c < 3; c++) o[c] += V[v * 3 + c] * b.w[k] }); return o }) }
  const sub = (a, b) => a.map((x, i) => x - b[i]), len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(x => x / l) };
  function armSlice(V, J, k) { const s = J[D.bi.upperarm_l], e = J[D.bi.lowerarm_l], d = sub(e, s); return slice(V, s.map((x, i) => x + d[i] * k), unit(d), v => D.armW[v] > .6 && V[v * 3] > 5) }
  function measure(V) {
    const [y0, y1] = height(V), H = y1 - y0, J = joints(V), b = D.bi;
    const [bust, yb] = band(V, y0 + .68 * H, y0 + .755 * H, Math.max), [waist, yw] = band(V, y0 + .58 * H, y0 + .67 * H, Math.min), [hip, yh] = band(V, y0 + .47 * H, y0 + .56 * H, Math.max);
    return { H, bust, waist, hip, yb, yw, yh, upperArm: armSlice(V, J, .42), armLen: len(sub(J[b.lowerarm_l], J[b.upperarm_l])) + len(sub(J[b.hand_l], J[b.lowerarm_l])), shoulderW: 2 * J[b.upperarm_l][0] + 3 };
  }
  const cache = new Map();
  function shape(sex, M) {
    const key = sex + JSON.stringify(M); if (cache.has(key)) return cache.get(key);
    const p = { h: 0, w: 0, bust: 0, waist: 0, hips: 0, ua: 0, len: 0, sh: 0 }; let V, m;
    const build = () => {
      V = Float32Array.from(D.base[sex]);
      add(V, sex + (p.h < 0 ? '-short' : '-tall'), Math.abs(p.h)); add(V, sex + (p.w < 0 ? '-thin' : '-heavy'), Math.abs(p.w));
      signed(V, 'bust-circ', p.bust); signed(V, 'waist-circ', p.waist); signed(V, 'hips-circ', p.hips); signed(V, 'upperarm-circ', p.ua);
      signed(V, 'upperarm-length', p.len); signed(V, 'lowerarm-length', p.len); signed(V, 'shoulder-dist', p.sh); m = measure(V);
      // Height left over after the morph is a small even scale.
    };
    const cl = (x, a) => Math.max(-a, Math.min(a, x)), slope = { h: 25, w: 9, bust: 15, waist: 9, hips: 18, ua: 6, len: 8, sh: 6 };
    const map = { h: ['height', 'H', 1.6], w: null, bust: ['bust', 'bust', 2.2], waist: ['waist', 'waist', 2.4], hips: ['hip', 'hip', 2], ua: ['upperArm', 'upperArm', 2], len: ['armLen', 'armLen', 1.6], sh: ['shoulderW', 'shoulderW', 1.5] };
    build();
    for (let it = 0; it < 9; it++) {
      const old = { ...p }, om = m;
      if (it < 3) p.w = cl(p.w + ((M.bust - m.bust) + (M.waist - m.waist) + (M.hip - m.hip)) / 3 / slope.w * .8, 1.9);
      for (const k in map) if (map[k] && (k === 'h' || it > 0)) p[k] = cl(p[k] + (M[map[k][0]] - m[map[k][1]]) / slope[k] * .85, map[k][2]);
      build();
    }
    const r = pose(V, m); cache.set(key, r); if (cache.size > 6) cache.delete(cache.keys().next().value); return r;
  }
  // rotation matrix taking unit a to unit b
  function rot(a, b) { const v = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], k = 1 / (1 + c); return [v[0] * v[0] * k + c, v[0] * v[1] * k - v[2], v[0] * v[2] * k + v[1], v[1] * v[0] * k + v[2], v[1] * v[1] * k + c, v[1] * v[2] * k - v[0], v[2] * v[0] * k - v[1], v[2] * v[1] * k + v[0], v[2] * v[2] * k + c] }
  const mv = (R, p) => [R[0] * p[0] + R[1] * p[1] + R[2] * p[2], R[3] * p[0] + R[4] * p[1] + R[5] * p[2], R[6] * p[0] + R[7] * p[1] + R[8] * p[2]];
  const mm = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o };
  function pose(V, m) {
    const J = joints(V), B = D.bones, I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], X = B.map(() => null), b = D.bi, want = {};
    for (const [s, g] of [['l', 1], ['r', -1]]) {
      want[b['upperarm_' + s]] = [b['lowerarm_' + s], unit([g * .45, -.89, -.03])];
      want[b['lowerarm_' + s]] = [b['hand_' + s], unit([g * .25, -.93, .2])];
    }
    const solve = i => {
      if (X[i]) return X[i]; const P = B[i].p < 0 ? { R: I3, t: [0, 0, 0] } : solve(B[i].p); let R = P.R; const head = mv(P.R, J[i]).map((x, k) => x + P.t[k]);
      if (want[i]) { const cur = unit(sub(J[want[i][0]], J[i])); R = rot(cur, want[i][1]) }
      const h = mv(R, J[i]); return X[i] = { R, t: head.map((x, k) => x - h[k]), head };
    };
    B.forEach((_, i) => solve(i)); const O = new Float32Array(V.length);
    for (let v = 0; v < D.n; v++) { const p = [V[v * 3], V[v * 3 + 1], V[v * 3 + 2]]; let W = 0; for (let k = 0; k < 4; k++) { const w = D.sw[v * 4 + k]; if (!w) continue; W += w; const x = X[D.si[v * 4 + k]], q = mv(x.R, p); for (let c = 0; c < 3; c++) O[v * 3 + c] += w * (q[c] + x.t[c]) } for (let c = 0; c < 3; c++) O[v * 3 + c] /= W }
    const full = under(O, X[b.neck_01].head[1], X[b.calf_l].head[1], D.armW);
    const j = {}; for (const k of ['upperarm', 'lowerarm', 'hand', 'thigh', 'calf']) j[k] = X[b[k + '_l']].head; j.neck = X[b.neck_01].head; j.head = X[b.head].head;
    return { V: O, m, j, cover: cover.slice(), lines: lines(O, m, j, full) };
  }
  // ---- where each measurement is taken, as smooth paths lying just off the surface of the posed figure
  function ring(V, o, d, keep, n = 64) {
    d = unit(d); const u = unit([d[1], -d[0], 0]), w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], S = v => (V[v * 3] - o[0]) * d[0] + (V[v * 3 + 1] - o[1]) * d[1] + (V[v * 3 + 2] - o[2]) * d[2], p = [], I = D.index;
    for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]], s = q.map(S); if ((s[0] > 0) === (s[1] > 0) && (s[1] > 0) === (s[2] > 0) || !q.every(keep)) continue;
      for (let e = 0; e < 3; e++) { const f = (e + 1) % 3; if ((s[e] > 0) === (s[f] > 0)) continue; const k = s[e] / (s[e] - s[f]), x = [0, 1, 2].map(m => V[q[e] * 3 + m] + (V[q[f] * 3 + m] - V[q[e] * 3 + m]) * k - o[m]); p.push([x[0] * u[0] + x[1] * u[1] + x[2] * u[2], x[0] * w[0] + x[1] * w[1] + x[2] * w[2]]) } }
    if (p.length < 3) return null; const c = [0, 1].map(k => (Math.min(...p.map(q => q[k])) + Math.max(...p.map(q => q[k]))) / 2);
    // a tape measure bridges hollows: at each angle, the edge of the convex outline
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = a => { const h = []; for (const q of a) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q) } h.pop(); return h }, H = half(p).concat(half(p.slice().reverse())), out = [];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a); let r = 0; for (let k = 0; k < H.length; k++) { const A = H[k], B = H[(k + 1) % H.length], ex = B[0] - A[0], ey = B[1] - A[1], den = x * ey - y * ex; if (Math.abs(den) < 1e-9) continue; const ax = A[0] - c[0], ay = A[1] - c[1], t = (ax * ey - ay * ex) / den, s = (ax * y - ay * x) / den; if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) r = Math.max(r, t) } r += .35; out.push([0, 1, 2].map(m => o[m] + u[m] * (c[0] + x * r) + w[m] * (c[1] + y * r))) } return out;
  }
  // the back of the figure at (x, y)
  function behind(V, x, y) { let z = 1e9; const I = D.index; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, d = (V[b + 1] - V[c + 1]) * (V[a] - V[c]) + (V[c] - V[b]) * (V[a + 1] - V[c + 1]); if (Math.abs(d) < 1e-9) continue; const u = ((V[b + 1] - V[c + 1]) * (x - V[c]) + (V[c] - V[b]) * (y - V[c + 1])) / d, v = ((V[c + 1] - V[a + 1]) * (x - V[c]) + (V[a] - V[c]) * (y - V[c + 1])) / d; if (u < 0 || v < 0 || u + v > 1) continue; z = Math.min(z, u * V[a + 2] + v * V[b + 2] + (1 - u - v) * V[c + 2]) } return z < 1e8 ? [x, y, z - .4] : null }
  function lines(V, m, j, full) {
    const at = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), S = j.upperarm, E = j.lowerarm, W = j.hand, arm = v => D.armW[v] > .6 && V[v * 3] > 5, L = {}, flat = y => ring(V, [0, y + .013, 0], [0, 1, 0], trunk);
    L.bust = flat(full || m.yb); L.waist = flat(m.yw); L.hip = flat(m.yh); L.upperArm = ring(V, at(S, E, .42), sub(E, S).map(x => -x), arm);
    L.wrist = ring(V, W, sub(E, W), v => arm(v) && Math.hypot(V[v * 3] - W[0], V[v * 3 + 1] - W[1], V[v * 3 + 2] - W[2]) < 7);
    L.neck = ring(V, [0, j.neck[1] + 1, j.neck[2]], [0, .93, .37], v => Math.abs(V[v * 3]) < 9 && V[v * 3 + 1] > j.neck[1] - 9);
    const side = [.8, 0, .6], reach = pts => { if (!pts) return null; const c = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length), f = p => ((p[0] - c[0]) * side[0] + (p[2] - c[2]) * side[2]) / Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); return pts.reduce((a, b) => f(b) > f(a) ? b : a) }, N = 24, len1 = len(sub(E, S)), len2 = len(sub(W, E)), path = [];
    for (let i = 0; i <= N; i++) { const s = i / N * (len1 + len2), up = s < len1, o = up ? at(S, E, s / len1) : at(E, W, (s - len1) / len2), q = reach(ring(V, o, up ? sub(S, E) : sub(E, W), v => D.armW[v] > .25 && V[v * 3] > 5 && Math.hypot(V[v * 3] - o[0], V[v * 3 + 1] - o[1], V[v * 3 + 2] - o[2]) < 11)); if (q) path.push(q) }
    for (let n = 0; n < 6; n++) { const q = path.map(p => p.slice()); for (let i = 1; i < q.length - 1; i++) for (let c = 0; c < 3; c++) path[i][c] = (q[i - 1][c] + 2 * q[i][c] + q[i + 1][c]) / 4 } L.armLen = path.map(p => [p[0] + side[0] * .25, p[1], p[2] + side[2] * .25]); const X = m.shoulderW / 2, nb = L.neck ? L.neck.reduce((a, b) => b[2] < a[2] ? b : a) : [0, j.neck[1] + 3, 0];
    L.shoulderW = Array.from({ length: 33 }, (_, i) => behind(V, -X + 2 * X * i / 32, S[1])).filter(Boolean); L.backLen = Array.from({ length: 33 }, (_, i) => behind(V, 0, nb[1] + (m.yw - nb[1]) * i / 32)).filter(Boolean);
    const [y0, y1] = height(V); let x = 0; for (let i = 0; i < V.length; i += 3) x = Math.max(x, V[i]); L.height = [[-x - 7, y0, 0], [-x - 7, y1, 0]]; return L;
  }
  // The base layer: a plain fitted top and leggings, made by smoothing the trunk and legs and lifting them slightly.
  let cover = null;
  function under(O, yN, yK, aw) {
    const n = D.n, I = D.index;
    const w = cover = new Float32Array(n), st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
    for (let v = 0; v < n; v++) w[v] = (1 - st(yN - 7.5, yN - 5, O[v * 3 + 1])) * (1 - st(.35, .75, aw[v])) * st(9, 12, O[v * 3 + 1]);
    // area-weighted blur in space, applied twice and sharpened once so the overall size is kept
    const A = new Float32Array(n), S = 2.7, R = 6.5, on = []; for (let v = 0; v < n; v++) if (w[v] > .01) on.push(v);
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, u = [0, 1, 2].map(k => O[b + k] - O[a + k]), q = [0, 1, 2].map(k => O[c + k] - O[a + k]), s = Math.hypot(u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]); A[I[t]] += s; A[I[t + 1]] += s; A[I[t + 2]] += s }
    const bin = new Map(), key = (x, y, z) => ((x + 40) * 97 + y) * 97 + z + 40, cell = v => [0, 1, 2].map(c => Math.floor(O[v * 3 + c] / R));
    for (let v = 0; v < n; v++) if (aw[v] < .8) { const k = key(...cell(v)); (bin.get(k) || bin.set(k, []).get(k)).push(v) }
    const near = on.map(v => { const [x, y, z] = cell(v), id = [], g = []; let s = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const q of bin.get(key(x + i, y + j, z + k)) || []) { const d = (O[v * 3] - O[q * 3]) ** 2 + (O[v * 3 + 1] - O[q * 3 + 1]) ** 2 + (O[v * 3 + 2] - O[q * 3 + 2]) ** 2; if (d < R * R) { const m = A[q] * Math.exp(-d / (2 * S * S)); id.push(q); g.push(m); s += m } } return [id, g.map(m => m / s)] });
    const blur = P => { const Q = P.slice(); on.forEach((v, m) => { const [id, g] = near[m]; let x = 0, y = 0, z = 0; for (let k = 0; k < id.length; k++) { x += P[id[k] * 3] * g[k]; y += P[id[k] * 3 + 1] * g[k]; z += P[id[k] * 3 + 2] * g[k] } Q[v * 3] = x; Q[v * 3 + 1] = y; Q[v * 3 + 2] = z }); return Q };
    const P0 = O.slice(), B1 = blur(P0), C1 = blur(B1); for (const v of on) for (let c = 0; c < 3; c++) { const i = v * 3 + c; O[i] = P0[i] + (2 * B1[i] - C1[i] - P0[i]) * w[v] }
    // a plain fitted top and leggings span the body softly
    const at = [1, -1].map(sd => { let k = -1, z = -1; for (const v of on) { const y = O[v * 3 + 1], e = P0[v * 3 + 2] - B1[v * 3 + 2]; if (P0[v * 3] * sd > 3 && P0[v * 3] * sd < 15 && y > yN - 38 && y < yN - 14 && w[v] > .8 && P0[v * 3 + 2] > 2 && e > z) { z = e; k = v } } return k }).filter(v => v >= 0);
    let low = 1e9; for (const v of on) if (Math.abs(P0[v * 3]) < 1 && P0[v * 3 + 1] > yK + 8) low = Math.min(low, P0[v * 3 + 1]); let mid = -1, mz = -1e9; for (const v of on) if (Math.abs(P0[v * 3]) < 1.5 && Math.abs(P0[v * 3 + 1] - low - 5) < 2 && P0[v * 3 + 2] > mz) { mz = P0[v * 3 + 2]; mid = v }
    for (let pass = 0; pass < 4; pass++) { const B2 = blur(O); for (const [q, r] of [...at.map(v => [v, 26]), ...(mid < 0 ? [] : [[mid, 40]])]) { const c = [0, 1, 2].map(k => O[q * 3 + k]); for (const v of on) { const d2 = (O[v * 3] - c[0]) ** 2 + (O[v * 3 + 1] - c[1]) ** 2 + (O[v * 3 + 2] - c[2]) ** 2, g = Math.exp(-d2 / r); if (g > .01) for (let k = 0; k < 3; k++) O[v * 3 + k] += (B2[v * 3 + k] - O[v * 3 + k]) * g } } }
    return at.length ? at.reduce((s, v) => s + O[v * 3 + 1], 0) / at.length : 0; // height of the fullest part
  }
  G.Figure = { load, shape, get data() { return D } };
})(typeof self !== 'undefined' ? self : globalThis);
