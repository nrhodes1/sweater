// Drapes the knitted pieces on the figure. Position-based dynamics on the welded mesh, then Catmull-Clark smoothing.
(function (G) {
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  // ---- signed distance field of the figure
  function field(V, I, y0, y1, h = 1.5) {
    const n = V.length / 3, N = new Float32Array(n * 3); let mx = 0, mz0 = 1e9, mz1 = -1e9;
    for (let i = 0; i < n; i++) if (V[i * 3 + 1] > y0 - 4 && V[i * 3 + 1] < y1 + 4) { mx = Math.max(mx, Math.abs(V[i * 3])); mz0 = Math.min(mz0, V[i * 3 + 2]); mz1 = Math.max(mz1, V[i * 3 + 2]) }
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, u = [0, 1, 2].map(k => V[b + k] - V[a + k]), v = [0, 1, 2].map(k => V[c + k] - V[a + k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += m[k] }
    for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l }
    const o = [-mx - 5, y0, mz0 - 5], nx = Math.ceil((2 * mx + 10) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((mz1 - mz0 + 10) / h) + 1, D = new Float32Array(nx * ny * nz).fill(99), r = h * 1.8;
    const at = (x, y, z) => x + nx * (y + ny * z);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; const lo = [], hi = []; let skip = false;
      for (let k = 0; k < 3; k++) { const m = Math.min(V[a + k], V[b + k], V[c + k]) - r, M = Math.max(V[a + k], V[b + k], V[c + k]) + r; lo.push(Math.max(0, Math.ceil((m - o[k]) / h))); hi.push(Math.min([nx, ny, nz][k] - 1, Math.floor((M - o[k]) / h))); if (lo[k] > hi[k]) skip = true }
      if (skip) continue;
      const ax = V[a], ay = V[a + 1], az = V[a + 2], ux = V[b] - ax, uy = V[b + 1] - ay, uz = V[b + 2] - az, vx = V[c] - ax, vy = V[c + 1] - ay, vz = V[c + 2] - az, uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, det = uu * vv - uv * uv || 1e-9;
      for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) {
        const px = o[0] + x * h - ax, py = o[1] + y * h - ay, pz = o[2] + z * h - az, du = px * ux + py * uy + pz * uz, dv = px * vx + py * vy + pz * vz; let s = (vv * du - uv * dv) / det, q = (uu * dv - uv * du) / det;
        if (s < 0 || q < 0 || s + q > 1) { // nearest edge
          let best = 1e9, bs = 0, bq = 0; const e1 = cl(du / uu, 0, 1), e2 = cl(dv / vv, 0, 1), wx = vx - ux, wy = vy - uy, wz = vz - uz, e3 = cl(((px - ux) * wx + (py - uy) * wy + (pz - uz) * wz) / (wx * wx + wy * wy + wz * wz || 1e-9), 0, 1);
          for (const [i, j] of [[e1, 0], [0, e2], [1 - e3, e3]]) { const dx = px - i * ux - j * vx, dy = py - i * uy - j * vy, dz = pz - i * uz - j * vz, d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; bs = i; bq = j } } s = bs; q = bq;
        }
        const dx = px - s * ux - q * vx, dy = py - s * uy - q * vy, dz = pz - s * uz - q * vz, d = Math.hypot(dx, dy, dz), id = at(x, y, z);
        if (d < Math.abs(D[id])) { const w = 1 - s - q, nn = dx * (w * N[a] + s * N[b] + q * N[c]) + dy * (w * N[a + 1] + s * N[b + 1] + q * N[c + 1]) + dz * (w * N[a + 2] + s * N[b + 2] + q * N[c + 2]); D[id] = nn < 0 ? -d : d }
      }
    }
    for (let pass = 0; pass < 4; pass++) { const f = pass % 2 === 0; for (let zz = 0; zz < nz; zz++) for (let yy = 0; yy < ny; yy++) for (let xx = 0; xx < nx; xx++) { const x = f ? xx : nx - 1 - xx, y = f ? yy : ny - 1 - yy, z = f ? zz : nz - 1 - zz, i = at(x, y, z); if (D[i] !== 99 && Math.abs(D[i]) <= r && pass === 0) continue; for (const [a, b, c] of f ? [[-1, 0, 0], [0, -1, 0], [0, 0, -1]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const q = D[at(X, Y, Z)]; if (q === 99) continue; const e = q < 0 ? q - h : q + h; if (Math.abs(e) < Math.abs(D[i])) D[i] = e } } }
    return { D, o, h, nx, ny, nz };
  }
  function sample(F, x, y, z, g) { // distance; g receives the outward gradient
    const h = F.h, fx = cl((x - F.o[0]) / h, 0, F.nx - 1.001), fy = cl((y - F.o[1]) / h, 0, F.ny - 1.001), fz = cl((z - F.o[2]) / h, 0, F.nz - 1.001), i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, c = fz - k, D = F.D, s = i + F.nx * (j + F.ny * k), X = 1, Y = F.nx, Z = F.nx * F.ny;
    const d000 = D[s], d100 = D[s + X], d010 = D[s + Y], d110 = D[s + X + Y], d001 = D[s + Z], d101 = D[s + X + Z], d011 = D[s + Y + Z], d111 = D[s + X + Y + Z];
    const e00 = d000 + (d100 - d000) * a, e10 = d010 + (d110 - d010) * a, e01 = d001 + (d101 - d001) * a, e11 = d011 + (d111 - d011) * a, f0 = e00 + (e10 - e00) * b, f1 = e01 + (e11 - e01) * b;
    if (g) { g[0] = ((d100 - d000) * (1 - b) + (d110 - d010) * b) * (1 - c) + ((d101 - d001) * (1 - b) + (d111 - d011) * b) * c; g[1] = (e10 - e00) * (1 - c) + (e11 - e01) * c; g[2] = f1 - f0; const l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l }
    return f0 + (f1 - f0) * c;
  }

  // the distance field depends only on the figure and the height range, so neighbouring drapes share it
  let FC = null; const fieldFor = (V, I, y0, y1) => { y0 = Math.floor(y0 / 12) * 12; if (!FC || FC.V !== V || FC.y1 !== y1 || FC.y0 > y0) FC = { V, y0, y1, F: field(V, I, y0, y1) }; return FC.F };
  // Position of a grid point of one part of an earlier drape. v is measured down from the part's top edge, in cm, so a longer or shorter piece keeps hanging from the same place.
  const along = (w, u, v, out) => { const at = (v, o) => { const x = u * w.nu, y = v * w.nv, i = Math.min(w.nu - 1, x | 0), j = Math.min(w.nv - 1, y | 0), a = x - i, b = y - j, s = (j * (w.nu + 1) + i) * 3, t = s + (w.nu + 1) * 3; for (let c = 0; c < 3; c++) o[c] = (w.p[s + c] * (1 - a) + w.p[s + 3 + c] * a) * (1 - b) + (w.p[t + c] * (1 - a) + w.p[t + 3 + c] * a) * b; return o };
    if (v >= 0) return at(v, out); const e = at(0, out), f = at(.2, [0, 0, 0]); for (let c = 0; c < 3; c++) e[c] += (f[c] - e[c]) * v / .2; return e };
  const tall = p => !p.yoke && !p.band && !p.upper ? p.P[p.P.length - 1] : 0; // body and sleeve tubes are measured from the hem or cuff up
  const warmFits = (geo, warm) => !!warm && geo.pat.every(p => p.collar || warm[p.id]) && Object.keys(warm).length === geo.pat.length - 1;

  // A generator, so the worker can stop a drape nobody is waiting for. O.warm: parts of an earlier drape to start from; O.keep receives this one's.
  function* steps(fig, geo, O) {
    const { pat, welds } = geo, d = { ...geo.d }, J = fig.j, S = J.upperarm, E = J.lowerarm, W = J.hand;
    // weld
    const off = []; let tot = 0; for (const p of pat) { off.push(tot); tot += (p.nu + 1) * (p.nv + 1) }
    const uf = new Int32Array(tot).map((_, i) => i), find = i => { while (uf[i] !== i) i = uf[i] = uf[uf[i]]; return i };
    for (const [a, b] of welds) { const x = find(off[a[0]] + a[1]), y = find(off[b[0]] + b[1]); if (x !== y) uf[Math.max(x, y)] = Math.min(x, y) }
    const id = new Int32Array(tot).fill(-1); let n = 0; for (let i = 0; i < tot; i++) { const r = find(i); if (id[r] < 0) id[r] = n++; id[i] = id[r] }
    // where the garment hangs
    const F = fieldFor(fig.V, fig.I, Math.max(4, S[1] - d.L - 14), J.head[1] + 24), yTop = J.neck[1] - 3.2, yB = yTop - d.L; // hem in world space
    const crossZ = y => { let a = 0, b = 0; for (let z = -24; z < 28; z += .7) { if (sample(F, 0, y, z) < 0) { if (!a) a = z; b = z } } return [a || -8, b || 10] };
    const P = new Float32Array(n * 3), cnt = new Float32Array(n), put = (i, x, y, z, w = 1) => { P[i * 3] += x * w; P[i * 3 + 1] += y * w; P[i * 3 + 2] += z * w; cnt[i] += w };
    const armDir = E.map((x, i) => x - S[i]), lU = Math.hypot(...armDir), foreDir = W.map((x, i) => x - E[i]), lF = Math.hypot(...foreDir), NK = [d.nw / 2 + 1, yTop + .5, S[2] - 1.5], shDir = S.map((x, i) => x - NK[i]), lS = Math.hypot(...shDir);
    const armStart = d.cons === 'drop' ? Math.max(0, d.hb - S[0]) + 2 : 9; // where the underarm line sits along the arm
    const place = (p, x, y, out) => {
      if (p.sleeve) {
        const D = armStart + (d.SL - y), hw = d.sw2(Math.min(y, d.SL)) / 2, psi = x / hw * Math.PI * (p.upper ? .92 : 1); let c, t;
        if (D < 0) { const f = Math.max(-1, D / Math.max(1, armStart > 0 ? d.capH - armStart : 1)); c = S.map((v, i) => v + (S[i] - NK[i]) * f * .98); t = shDir.map(v => v / lS) } else if (D < lU) { c = S.map((v, i) => v + armDir[i] * D / lU); t = armDir.map(v => v / lU) } else { const q = (D - lU) / lF; c = E.map((v, i) => v + foreDir[i] * q); t = foreDir.map(v => v / lF) }
        const r = Math.max(hw / Math.PI, 4.2) * (D < 0 ? lerp(1, .55, Math.min(1, -D / 12)) : 1) + .4; // up vector: away from the body, square to the arm
        const u = [t[1] * -1 * (t[0] >= 0 ? -1 : 1), t[0], 0], ul = Math.hypot(...u) || 1; let U = [Math.abs(u[0]) / ul, Math.abs(u[1]) / ul, 0]; const zz = [0, 0, 1];
        out[0] = (c[0] + U[0] * Math.cos(psi) * r) * p.s; out[1] = c[1] + U[1] * Math.cos(psi) * r; out[2] = c[2] + zz[2] * Math.sin(psi) * r; return;
      }
      const back = p.side === 'back' ? -1 : 1, wy = yB + y + (y > d.yU ? 0 : 0), t = cl((y - d.yU) / (d.L - d.yU), 0, 1), w = Math.max(6, d.bw2(y)), ph = cl(x / w, -1, 1) * Math.PI / 2, [z0, z1] = crossZ(Math.min(wy, S[1] - 6)), zc = (z0 + z1) / 2, asp = 1.35, per = w * 4, b = per / (Math.PI * (asp + 1)) * 1.02, a = b * asp, zd = Math.max(b, (z1 - z0) / 2 + 1.5);
      out[0] = lerp(a * Math.sin(ph), x, Math.min(1, t * 1.6)); out[1] = wy - (back > 0 ? 0 : 0); out[2] = lerp(zc, S[2] - 1, t) + back * zd * Math.pow(Math.max(0, Math.cos(ph)), .7) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.6)));
    };
    const D2 = G.Draft.dims(O.M, O.O); d.sw2 = D2.sw; d.bw2 = D2.bwAt; const q = [0, 0, 0];
    const warm = warmFits(geo, O.warm) ? O.warm : null; yield;
    if (warm) pat.forEach((p, k) => { if (p.collar) return; for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) put(id[off[k] + j * (p.nu + 1) + i], ...along(warm[p.id], i / p.nu, tall(p) ? 1 - (1 - j / p.nv) * tall(p) / warm[p.id].h : j / p.nv, q)) });
    else pat.forEach((p, k) => { if (p.yoke || p.collar || p.band) return; for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) { const a = j * (p.nu + 1) + i; place(p, p.P[a * 2], p.P[a * 2 + 1], q); put(id[off[k] + a], ...q) } });
    const mean = i => { if (cnt[i] > 0) { P[i * 3] /= cnt[i]; P[i * 3 + 1] /= cnt[i]; P[i * 3 + 2] /= cnt[i]; cnt[i] = -1 } }; for (let i = 0; i < n; i++) mean(i);
    pat.forEach((p, k) => { // yoke, then bands, start from what they are joined to
      const w = p.nu + 1;
      if (p.yoke && !warm) for (let i = 0; i < w; i++) { const b = id[off[k] + i], u = p.P[i * 2], th = u * 2 * Math.PI, r = d.nw / 2 + .6, tx = Math.sin(th) * r, tz = Math.cos(th) * r * .92 - .6, ty = yTop + .3 - Math.max(0, Math.cos(th)) * 4.2; for (let j = 1; j <= p.nv; j++) { const f = j / p.nv, g = Math.sin(f * Math.PI) * 3.4; put(id[off[k] + j * w + i], lerp(P[b * 3], tx, f) * (1 + g * .02), lerp(P[b * 3 + 1], ty, f) + g, lerp(P[b * 3 + 2], tz, f) * (1 + g * .03)) } }
    }); for (let i = 0; i < n; i++) mean(i);
    pat.forEach((p, k) => { if (!p.band || warm) return; const w = p.nu + 1; for (let j = 0; j <= p.nv; j++) { const r = off[k] + j * w, a = id[r], b = id[r + p.nu]; for (let i = 0; i < w; i++) { const m = id[r + i]; if (cnt[m] === -1) continue; const f = i / p.nu; if (p.s === 0) put(m, lerp(P[a * 3], P[b * 3], f), (P[a * 3 + 1] + P[b * 3 + 1]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2 + .3); else { const e = p.s > 0 ? b : a; put(m, P[e * 3] - p.s * d.bd * Math.abs(i - (p.s > 0 ? p.nu : 0)) / p.nu, P[e * 3 + 1], P[e * 3 + 2] + .2) } } } }); for (let i = 0; i < n; i++) mean(i);
    // constraints: [i, j, rest, stiffness when stretched, stiffness when squeezed]
    const ci = [], cr = [], phase = []; const ribF = O.ribPull;
    const con = (a, b, r, s, c) => { if (a === b || r < 1e-3) return; ci.push(a, b); cr.push(r, s, c) };
    let splitAt = 0;
    const build = only => pat.forEach((p, k) => {
      if (!!p.collar !== only) return; const w = p.nu + 1, I = (i, j) => id[off[k] + j * w + i], px = (i, j) => p.P[(j * w + i) * 2], py = (i, j) => p.P[(j * w + i) * 2 + 1];
      const sc = (x, y) => p.collar ? collarScale(y, p.H) : p.band ? 1 : p.sleeve ? (y < d.cd ? ribF.cuff : 1) : p.yoke ? 1 : y < d.hd ? ribF.hem : 1;
      const R = (i, j, a, b) => { let dx = px(i, j) - px(a, b); const y = (py(i, j) + py(a, b)) / 2; if (p.yoke) dx *= D2.yokeWidth(y); return Math.hypot(dx * sc(0, y), py(i, j) - py(a, b)) };
      const open = p.band && p.s;
      for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) {
        if (i < p.nu) con(I(i, j), I(i + 1, j), R(i, j, i + 1, j), .75, .5); if (j < p.nv) con(I(i, j), I(i, j + 1), R(i, j, i, j + 1), .85, .55);
        if (i < p.nu && j < p.nv) { con(I(i, j), I(i + 1, j + 1), R(i, j, i + 1, j + 1), .22, .16); con(I(i + 1, j), I(i, j + 1), R(i + 1, j, i, j + 1), .22, .16) }
        if (i < p.nu - 1) con(I(i, j), I(i + 2, j), R(i, j, i + 1, j) + R(i + 1, j, i + 2, j), .05, .14 * O.body3d); if (j < p.nv - 1) con(I(i, j), I(i, j + 2), R(i, j, i, j + 1) + R(i, j + 1, i, j + 2), .05, .14 * O.body3d);
      }
    });
    D2.yokeWidth = y => lerp(d.yokeBot, d.yokeTop, Math.pow(cl(y / d.ad, 0, 1), 1.12));
    // how a collar's circumference changes with height
    const collarScale = (y, H) => { const t = cl(y / H, 0, 1), c = geo.closed ? O.O.collar : 'band', neck = (O.M.neck + 5) / d.neckLen; if (c === 'band' || c === 'icord' || c === 'fold') return lerp(1, .84, t); if (c === 'roll') return 1; if (c === 'mock') return lerp(1, Math.min(1, neck), Math.min(1, t * 2)); if (c === 'cowl') return lerp(1, 1.18, t); return lerp(1, Math.min(1, neck), Math.min(1, Math.min(t, 1 - t * .82) * 4)) };
    build(false);
    const vel = new Float32Array(n * 3), Q = new Float32Array(n * 3), g = [0, 0, 0], movable = new Uint8Array(n).fill(1), collarNode = new Int32Array(n).fill(0); pat.forEach((p, k) => { if (p.collar) for (let a = p.nu + 1; a < (p.nu + 1) * (p.nv + 1); a++) collarNode[id[off[k] + a]] = 1 });
    // seam neighbours give smooth bending across welds
    const cloth = .55 + O.thick * .5;
    let fold = null;
    // The neck edge is picked up, cast on or bound off to a set length, so it hardly stretches. Holding it there makes a small neck ride up and sit close instead of being dragged out over the shoulders.
    const kn = pat.findIndex(p => p.collar), edge = Array.from({ length: pat[kn].nu + 1 }, (_, i) => id[off[kn] + i] * 3), edgeL = edge.slice(1).map((_, i) => pat[kn].P[(i + 1) * 2] - pat[kn].P[i * 2]);
    const holdNeck = () => { const m = edgeL.length; for (let t = 0; t < 40; t++) for (let q = 0; q < m; q++) { const c = t & 1 ? m - 1 - q : q, a = edge[c], b = edge[c + 1], dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L <= edgeL[c]) continue; const f = (L - edgeL[c]) / L * .5; P[a] += dx * f; P[a + 1] += dy * f; P[a + 2] += dz * f; P[b] -= dx * f; P[b + 1] -= dy * f; P[b + 2] -= dz * f } };
    const loop = function* (steps, ci, cr, act, grav, damp) {
      const m = cr.length / 3, dt = 1 / 60, on = Uint8Array.from({ length: n }, (_, i) => act(i) ? 1 : 0), A = new Int32Array(m), B = new Int32Array(m), R = new Float64Array(cr), W = Uint8Array.from({ length: m }, (_, c) => on[ci[c * 2]] + on[ci[c * 2 + 1]]); for (let c = 0; c < m; c++) { A[c] = ci[c * 2] * 3; B[c] = ci[c * 2 + 1] * 3 }
      for (let s = 0; s < steps; s++) {
        for (let i = 0; i < n; i++) if (on[i]) { const k = i * 3; vel[k + 1] -= grav * dt; for (let c = 0; c < 3; c++) { Q[k + c] = P[k + c]; P[k + c] += vel[k + c] * dt } }
        for (let it = 0; it < 6; it++) {
          for (let c0 = 0; c0 < m; c0++) { const c = (it + s) & 1 ? m - 1 - c0 : c0, ws = W[c]; if (!ws) continue; const a = A[c], b = B[c], dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, r = R[c * 3], f = (L - r) / L * (L > r ? R[c * 3 + 1] : R[c * 3 + 2]) / ws; if (ws === 2 || on[a / 3]) { P[a] += dx * f; P[a + 1] += dy * f; P[a + 2] += dz * f } if (ws === 2 || on[b / 3]) { P[b] -= dx * f; P[b + 1] -= dy * f; P[b + 2] -= dz * f } }
          if (act === main) holdNeck(); if (fold) fold();
          if (it % 2 === 1) for (let i = 0; i < n; i++) if (on[i]) { const k = i * 3, e = sample(F, P[k], P[k + 1], P[k + 2], g); if (e < cloth) { const u = Math.min(1.2, cloth - e); P[k] += g[0] * u; P[k + 1] += g[1] * u; P[k + 2] += g[2] * u; const fr = .35; for (let c = 0; c < 3; c++) P[k + c] -= (P[k + c] - Q[k + c]) * fr * (e < cloth ? .5 : 0) } }
        }
        for (let i = 0; i < n; i++) if (on[i]) { const k = i * 3; for (let c = 0; c < 3; c++) { vel[k + c] = cl((P[k + c] - Q[k + c]) / dt, -80, 80) * damp } }
        if (s % 4 === 3) yield;
      }
    };
    const main = i => !collarNode[i];
    if (warm) { const [a, b, c] = O.settle || [8, 40, 20]; yield* loop(a, ci, cr, main, 0, .5); yield* loop(b, ci, cr, main, 45, .93); yield* loop(c, ci, cr, main, 45, .8) }
    else { yield* loop(50, ci, cr, main, 0, .5); yield* loop(140, ci, cr, main, 45, .93); yield* loop(40, ci, cr, main, 45, .8) }
    if (O.keep) pat.forEach((p, k) => { if (p.collar) return; const m = (p.nu + 1) * (p.nv + 1), a = new Float32Array(m * 3); for (let i = 0; i < m; i++) a.set(P.subarray(id[off[k] + i] * 3, id[off[k] + i] * 3 + 3), i * 3); O.keep[p.id] = { h: tall(p), nu: p.nu, nv: p.nv, p: a } });
    // ---- collar: built on the settled neckline, then relaxed by itself
    const kc = pat.findIndex(p => p.collar), pc = pat[kc], wc = pc.nu + 1, C = O.O.collar, folded = C === 'turtle' || C === 'cowl', N = i => id[off[kc] + i];
    let mxz = 0, mzz = 0; for (let i = 0; i < wc; i++) { mxz += P[N(i) * 3]; mzz += P[N(i) * 3 + 2] } mxz /= wc; mzz /= wc; const cxz = [0, (mzz + J.neck[2]) / 2], neckR = (O.M.neck + 4) / (2 * Math.PI);
    const mid = Math.max(1, Math.round(pc.nv * .42));
    for (let i = 0; i < wc; i++) { const b = N(i) * 3; let dx = P[b] - cxz[0], dz = P[b + 2] - cxz[1]; const r0 = Math.hypot(dx, dz) || 1; dx /= r0; dz /= r0;
      const frontness = cl(dz, 0, 1), H = pc.H; let prev = [P[b], P[b + 1], P[b + 2]];
      for (let j = 1; j <= pc.nv; j++) { const step = H / pc.nv, up = !folded || j <= mid; let rad, ylift;
        const tgt = C === 'cowl' ? Math.max(neckR + 3, r0 * .96) : neckR + .6; const jj = up || !folded ? j : mid - (j - mid) * mid / (pc.nv - mid), s = jj * step;
        const slope = cl((r0 - tgt) / (s + 1e-3), 0, 1), run = Math.min(r0 - tgt, s * (C === 'mock' || C === 'turtle' ? .75 : C === 'cowl' ? .3 : .62)); rad = r0 - Math.max(0, run); ylift = Math.sqrt(Math.max(.05, s * s - run * run));
        if (C === 'roll') { const an = s / .8; rad = r0 - Math.sin(an) * .55; ylift = (1 - Math.cos(an)) * .55 }
        const o = up ? 0 : .7 + O.thick * .9 + (C === 'cowl' ? 1.1 : .15) * (j - mid) / 2; const m = N(j * wc + i); P[m * 3] = cxz[0] + dx * (rad + o); P[m * 3 + 1] = P[b + 1] + ylift * (up || jj ? 1 : 1) - (up ? 0 : .1); P[m * 3 + 2] = cxz[1] + dz * (rad + o) } }
    ci.length = 0; cr.length = 0; build(true); vel.fill(0);
    // the settled sweater near the neck, as points with outward normals, so a folded collar can rest on it
    const under = (() => { if (!folded) return null; let top = -1e9; for (let i = 0; i < wc; i++) top = Math.max(top, P[N(i) * 3 + 1]); const nr = new Float64Array(n * 3), use = new Uint8Array(n);
      pat.forEach((p, k) => { if (p.collar || p.band) return; const w = p.nu + 1; for (let j = 0; j < p.nv; j++) for (let i = 0; i < p.nu; i++) { const q = [j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i].map(a => id[off[k] + a]), [a, b, c, e] = q.map(v => v * 3), u = [0, 1, 2].map(z => P[c + z] - P[a + z]), v = [0, 1, 2].map(z => P[e + z] - P[b + z]); let x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; sample(F, P[a], P[a + 1], P[a + 2], g); if (x * g[0] + y * g[1] + z * g[2] < 0) { x = -x; y = -y; z = -z } for (const m of q) { nr[m * 3] += x; nr[m * 3 + 1] += y; nr[m * 3 + 2] += z; use[m] = 1 } } });
      const at = []; for (let i = 0; i < n; i++) if (use[i] && P[i * 3 + 1] > top - pc.H - 14) { const l = Math.hypot(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]) || 1; for (let z = 0; z < 3; z++) nr[i * 3 + z] /= l; at.push(i) } return { at, nr, near: new Int32Array((pc.nv + 1) * wc).fill(-1), tick: 0 } })();
    const rest = () => { const { at, nr, near } = under, fresh = under.tick++ % 48 === 0, gap = .5 + O.thick; for (let j = mid + 1; j <= pc.nv; j++) for (let i = 0; i < wc; i++) { const a = j * wc + i, o = N(a) * 3; if (fresh) { let e = 1e9; for (const m of at) { const x = P[m * 3] - P[o], y = P[m * 3 + 1] - P[o + 1], z = P[m * 3 + 2] - P[o + 2], q = x * x + y * y + z * z; if (q < e) { e = q; near[a] = m } } } const m = near[a] * 3; if (m < 0) continue; const e = gap - ((P[o] - P[m]) * nr[m] + (P[o + 1] - P[m + 1]) * nr[m + 1] + (P[o + 2] - P[m + 2]) * nr[m + 2]); if (e > 0) for (let z = 0; z < 3; z++) P[o + z] += nr[m + z] * Math.min(e, 1.5) } };
    if (folded) { const gap = .55 + O.thick; fold = () => { for (let j = mid + 1; j <= pc.nv; j++) for (let i = 0; i < wc; i++) { const o = N(j * wc + i) * 3, q = N(Math.max(0, Math.round(mid - (j - mid) * mid / (pc.nv - mid))) * wc + i) * 3; const dx = P[q] - cxz[0], dz = P[q + 2] - cxz[1], r = Math.hypot(dx, dz) || 1, ox = P[o] - cxz[0], oz = P[o + 2] - cxz[1], e = r + gap * Math.min(1, (j - mid) * .8) - (ox * dx + oz * dz) / r; if (e > 0) { P[o] += dx / r * e; P[o + 2] += dz / r * e } } rest() } }
    const colr = i => collarNode[i]; if (C !== 'roll') yield* loop(C === 'cowl' ? 90 : 60, ci, cr, colr, 30, .8);
    fold = null; yield;
    return finish(P, id, off, pat, n, d, O, F, cloth);
  }

  // ---- smooth subdivision; positions share seams, fabric coordinates do not
  function finish(P, id, off, pat, n, d, O, F, cloth) {
    let pos = P, cnt = n, gr = pat.map((p, k) => { const w = p.nu + 1, N = w * (p.nv + 1), ids = id.slice(off[k], off[k] + N), at = new Float32Array(N * 3); for (let a = 0; a < N; a++) { const x = p.P[a * 2], y = p.P[a * 2 + 1]; at[a * 3] = x; at[a * 3 + 1] = y; at[a * 3 + 2] = p.sleeve ? edgeS(d, x, y) : p.yoke || p.collar || p.band ? 99 : edgeB(d, x, y) } return { p, nu: p.nu, nv: p.nv, ids, at } });
    const flip = p => (p.yoke ? 0 : p.collar ? +/turtle|cowl/.test(p.collar) : p.band ? 0 : p.sleeve ? (p.s > 0 ? 1 : 0) : (p.side === 'back' ? 1 : 0) ^ (p.s < 0 ? 1 : 0));
    for (let lev = 0; lev < O.levels; lev++) {
      const faces = []; for (const g of gr) { const w = g.nu + 1; for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) { const a = j * w + i; faces.push(g.ids[a], g.ids[a + 1], g.ids[a + w + 1], g.ids[a + w]) } }
      const nf = faces.length / 4, em = new Map(), ea = [], eb = [], ef = [], ec = [], fp = new Float32Array(nf * 3), fe = new Int32Array(nf * 4), K = cnt;
      for (let f = 0; f < nf; f++) for (let c = 0; c < 4; c++) { const a = faces[f * 4 + c], b = faces[f * 4 + (c + 1) % 4]; for (let q = 0; q < 3; q++) fp[f * 3 + q] += pos[a * 3 + q] / 4; const key = a < b ? a * K + b : b * K + a; let e = em.get(key); if (e === undefined) { e = ea.length; em.set(key, e); ea.push(a); eb.push(b); ef.push(0, 0, 0); ec.push(0) } fe[f * 4 + c] = e }
      for (let f = 0; f < nf; f++) for (let c = 0; c < 4; c++) { const e = fe[f * 4 + c]; ec[e]++; for (let q = 0; q < 3; q++) ef[e * 3 + q] += fp[f * 3 + q] }
      const ne = ea.length, out = new Float32Array((cnt + ne + nf) * 3), val = new Float32Array(cnt), fs = new Float32Array(cnt * 3), es = new Float32Array(cnt * 3), bc = new Float32Array(cnt), bs = new Float32Array(cnt * 3), fv = new Float32Array(cnt);
      for (let e = 0; e < ne; e++) { const a = ea[e], b = eb[e], bd = ec[e] < 2; for (let q = 0; q < 3; q++) { const m = (pos[a * 3 + q] + pos[b * 3 + q]) / 2; out[(cnt + e) * 3 + q] = bd ? m : m / 2 + ef[e * 3 + q] / ec[e] / 2; es[a * 3 + q] += m; es[b * 3 + q] += m; if (bd) { bs[a * 3 + q] += m; bs[b * 3 + q] += m } } val[a]++; val[b]++; if (bd) { bc[a]++; bc[b]++ } }
      for (let f = 0; f < nf; f++) for (let c = 0; c < 4; c++) { const a = faces[f * 4 + c]; fv[a]++; for (let q = 0; q < 3; q++) fs[a * 3 + q] += fp[f * 3 + q] }
      for (let v = 0; v < cnt; v++) for (let q = 0; q < 3; q++) { const m = val[v], x = pos[v * 3 + q]; out[v * 3 + q] = bc[v] >= 2 ? x * .5 + bs[v * 3 + q] / bc[v] * .5 : m && fv[v] ? (fs[v * 3 + q] / fv[v] + 2 * es[v * 3 + q] / m + (m - 3) * x) / m : x }
      for (let f = 0; f < nf; f++) for (let q = 0; q < 3; q++) out[(cnt + ne + f) * 3 + q] = fp[f * 3 + q];
      let f0 = 0; gr = gr.map(g => { const U = g.nu * 2, Vv = g.nv * 2, w = g.nu + 1, W = U + 1, ids = new Int32Array(W * (Vv + 1)), at = new Float32Array(W * (Vv + 1) * 3);
        for (let j = 0; j <= g.nv; j++) for (let i = 0; i <= g.nu; i++) ids[2 * j * W + 2 * i] = g.ids[j * w + i];
        for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) { const f = f0 + j * g.nu + i, a = 2 * j * W + 2 * i; ids[a + 1] = cnt + fe[f * 4]; ids[a + 2 + W] = cnt + fe[f * 4 + 1]; ids[a + 1 + 2 * W] = cnt + fe[f * 4 + 2]; ids[a + W] = cnt + fe[f * 4 + 3]; ids[a + 1 + W] = cnt + ne + f } f0 += g.nu * g.nv;
        for (let j = 0; j <= Vv; j++) for (let i = 0; i <= U; i++) for (let c = 0; c < 3; c++) { const x0 = i >> 1, y0 = j >> 1, x1 = (i + 1) >> 1, y1 = (j + 1) >> 1; at[(j * W + i) * 3 + c] = (g.at[(y0 * w + x0) * 3 + c] + g.at[(y0 * w + x1) * 3 + c] + g.at[(y1 * w + x0) * 3 + c] + g.at[(y1 * w + x1) * 3 + c]) / 4 }
        return { p: g.p, nu: U, nv: Vv, ids, at } });
      pos = out; cnt += ne + nf;
    }
    // keep the smoothed cloth out of the body, then normals
    const g = [0, 0, 0]; for (let i = 0; i < cnt; i++) { const e = sample(F, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], g), m = cloth * .8; if (e < m) for (let c = 0; c < 3; c++) pos[i * 3 + c] += g[c] * (m - e) }
    const N = new Float32Array(cnt * 3), res = {}; const tri = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z } };
    for (const g of gr) { const w = g.nu + 1, f = flip(g.p); for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) { const a = g.ids[j * w + i], b = g.ids[j * w + i + 1], c = g.ids[(j + 1) * w + i + 1], e = g.ids[(j + 1) * w + i]; if (f) { tri(a, c, b); tri(a, e, c) } else { tri(a, b, c); tri(a, c, e) } } }
    for (let i = 0; i < cnt; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l }
    const by = {}; for (const g of gr) (by[g.p.piece] = by[g.p.piece] || []).push(g);
    for (const k in by) { let nv = 0, ni = 0; for (const g of by[k]) { nv += (g.nu + 1) * (g.nv + 1); ni += g.nu * g.nv * 6 } const p = new Float32Array(nv * 3), m = new Float32Array(nv * 3), at = new Float32Array(nv * 3), ix = new Uint32Array(ni); let b = 0, q = 0;
      for (const g of by[k]) { const w = g.nu + 1, N2 = w * (g.nv + 1), f = flip(g.p); at.set(g.at, b * 3); for (let a = 0; a < N2; a++) for (let c = 0; c < 3; c++) { p[(b + a) * 3 + c] = pos[g.ids[a] * 3 + c]; m[(b + a) * 3 + c] = N[g.ids[a] * 3 + c] } for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) { const a = b + j * w + i, A = f ? [a, a + w + 1, a + 1, a, a + w, a + w + 1] : [a, a + 1, a + w + 1, a, a + w + 1, a + w]; ix.set(A, q); q += 6 } b += N2 }
      let g0 = 0; res[k] = { p, n: m, a: at, i: ix, parts: by[k].map(g => { const o = { id: g.p.id, nu: g.nu, nv: g.nv, at: g0 }; g0 += (g.nu + 1) * (g.nv + 1); return o }) } }
    return res;
  }
  const edgeB = (d, x, y) => { const ax = Math.abs(x); if (y <= d.yU || d.cons === 'drop') return 99; if (d.cons === 'raglan') { const t = (y - d.yU) / (d.L - 1.2 - d.yU); return Math.max(0, lerp(d.hb - d.uf, d.ft, t) - ax) } return 99 };
  const edgeS = (d, x, y) => { const ax = Math.abs(x); if (y <= d.SL) return Math.max(0, d.sw2(y) / 2 - ax) ; if (d.cons === 'raglan') return Math.max(0, lerp(d.up / 2 - d.uf, d.T / 2, (y - d.SL) / d.capH) - ax); return 99 };
  const run = (fig, geo, O) => { const g = steps(fig, geo, O); let r; while (!(r = g.next()).done); return r.value };
  G.Sim = { run, steps, warmFits };
})(typeof self !== 'undefined' ? self : globalThis);
