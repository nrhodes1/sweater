// One set of measurements and choices → finished dimensions and the flat shape of every knitted piece. All cm.
(function (G) {
  const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  // resample polyline to n segments, returns n+1 points
  function resample(p, n) {
    const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const T = L[L.length - 1], o = []; let k = 0;
    for (let i = 0; i <= n; i++) { const s = T * i / n; while (k < L.length - 2 && L[k + 1] < s) k++; const f = (s - L[k]) / ((L[k + 1] - L[k]) || 1); o.push([lerp(p[k][0], p[k + 1][0], f), lerp(p[k][1], p[k + 1][1], f)]) }
    return o;
  }
  const plen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s };
  const cut = (p, len) => { let s = 0; const a = [p[0]]; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s + d >= len) { const f = (len - s) / d, q = [lerp(p[i - 1][0], p[i][0], f), lerp(p[i - 1][1], p[i][1], f)]; return [a.concat([q]), [q].concat(p.slice(i))] } s += d; a.push(p[i]) } return [a, [p[p.length - 1], p[p.length - 1]]] };
  const bez = (a, b, c, d, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) });

  const NECK = { crew: [0, 7], boat: [9, 3.5], scoop: [5, 12], vee: [.5, 19] }; // each neckline's own width and depth
  const neckMin = O => ({ w: (/raglan|yoke/.test(O.construction) ? -4 : -2.5) - NECK[O.neck][0], d: Math.min(-1, 4 - NECK[O.neck][1]) }); // slider ends: snug at the base of the neck, whatever the neckline
  function dims(M, O) {
    const d = {}, B = M.bust + O.ease; d.B = B; d.hb = B / 4;
    const neckBase = NECK[O.neck];
    d.nw = cl(M.neck * .42 + 2.6 + neckBase[0] + O.neckW, Math.max(10.5, M.neck * .42 - (/raglan|yoke/.test(O.construction) ? 1.4 : 0)), Math.min(34, B / 2 - 14)); d.fD = neckBase[1] + Math.max(neckMin(O).d, O.neckD); d.bD = 2;
    d.yW = Math.max(0, O.length); // waist height above hem
    d.L = M.backLen + O.length + 1; d.cons = O.construction;
    const drop = d.cons === 'drop', rag = d.cons === 'raglan', yoke = d.cons === 'yoke', setin = d.cons === 'setin';
    d.ad = 9 + M.bust * .105 + O.ease * .12 + (rag || yoke ? 2.4 : setin ? 3.4 : 1.5) + O.armDepth;
    d.ad = Math.min(d.ad, d.L - 12); d.yU = d.L - d.ad;
    d.uf = drop ? 0 : setin ? Math.min(4.5, B * .032) : B * .03;
    d.wrist = M.wrist || M.upperArm * .55;
    d.up = M.upperArm + O.armEase;
    if (setin) { d.slope = 3.4; d.sx = cl(M.shoulderW / 2 + O.ease * .04, d.nw / 2 + 5, d.hb - 1.5) }
    if (drop) { d.slope = 2.4; d.sx = d.hb; d.up = 2 * (d.ad - d.slope) }
    if (rag || yoke) { d.T = cl(6.2 * Math.sqrt(M.bust / 91) - neckBase[0] * .15, 4, 8.5); d.ft = Math.max(4.5, d.nw / 2 - 1.4) }
    // sleeve
    const full = drop ? M.armLen - Math.max(0, d.hb - M.shoulderW / 2) + 1 : M.armLen - 8.5; d.SL = Math.max(3, full - (1 - O.sleeve) * M.armLen);
    d.cd = Math.min(O.cuffDepth, d.SL - 1.5);
    const f = 1 - cl(d.SL / full, 0, 1), natural = lerp(d.wrist + 4.5, d.up, f * .85);
    d.cw = O.sleeveShape === 'straight' ? Math.max(natural, d.up * .86) : O.sleeveShape === 'bell' ? d.up * 1.3 : natural;
    d.sw = y => { // sleeve width at height y above the cuff edge
      const t = cl((y - d.cd) / Math.max(1, d.SL - d.cd - 3), 0, 1);
      if (O.sleeveShape === 'balloon') { const top = d.up, big = d.up * 1.28; return y < d.cd ? d.cw : lerp(lerp(d.cw, big, cl((y - d.cd) / 1.2, 0, 1)), top, Math.pow(t, 1.6)) }
      if (O.sleeveShape === 'bell') return lerp(d.cw, d.up, cl(t * 1.7, 0, 1));
      return lerp(d.cw, d.up, t);
    };
    const hipE = O.ease * .7;
    d.hemW = O.shape === 'aline' ? d.hb * 1.16 : O.shape === 'shaped' ? Math.max(d.hb * .96, (lerp(M.waist, M.hip, cl(O.length / 20, 0, 1)) + hipE) / 4) : d.hb;
    d.waW = O.shape === 'shaped' ? Math.max(d.hb * .84, (M.waist + O.ease + 3) / 4) : null;
    d.hd = Math.min(O.hemDepth, d.yU - 3);
    d.bwAt = y => { // half-front width at height y
      if (y >= d.yU) return d.hb;
      if (d.waW && d.yW > d.hd + 4 && d.yW < d.yU - 4) return y < d.yW ? lerp(d.hemW, d.waW, cl((y - d.hd) / (d.yW - d.hd), 0, 1)) : lerp(d.waW, d.hb, cl((y - d.yW) / (d.yU - 4 - d.yW), 0, 1));
      return lerp(d.hemW, d.hb, cl((y - d.hd) / Math.max(1, d.yU - d.hd - 2), 0, 1));
    };
    d.card = O.body === 'cardigan'; d.bd = d.card ? O.bandW : 0; d.cx = d.bd / 2;
    d.neckLen = 0; return d;
  }

  // ---- mesh patches: 4-sided grids whose node positions are the knitted fabric's own coordinates
  function coons(b, t, l, r, nu, nv) {
    const P = new Float32Array((nu + 1) * (nv + 1) * 2);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; for (let c = 0; c < 2; c++) P[(j * (nu + 1) + i) * 2 + c] = (1 - v) * b[i][c] + v * t[i][c] + (1 - u) * l[j][c] + u * r[j][c] - ((1 - u) * (1 - v) * b[0][c] + u * (1 - v) * b[nu][c] + (1 - u) * v * t[0][c] + u * v * t[nu][c]) }
    return P;
  }
  // Winslow smoothing: evens out the grid without letting cells fold over at concave edges
  const relax = (P, nu, nv, n = 80) => { const w = 2 * (nu + 1); for (let k = 0; k < n; k++) for (let j = 1; j < nv; j++) for (let i = 1; i < nu; i++) { const a = j * w + i * 2, xu = (P[a + 2] - P[a - 2]) / 2, yu = (P[a + 3] - P[a - 1]) / 2, xv = (P[a + w] - P[a - w]) / 2, yv = (P[a + w + 1] - P[a - w + 1]) / 2, A = xv * xv + yv * yv, B = xu * xv + yu * yv, C = xu * xu + yu * yu, S = 2 * (A + C) || 1; for (let c = 0; c < 2; c++) { const q = a + c; P[q] = (A * (P[q - 2] + P[q + 2]) + C * (P[q - w] + P[q + w]) - B / 2 * (P[q + w + 2] - P[q - w + 2] - P[q + w - 2] + P[q - w - 2])) / S } } return P };
  function geometry(M, O, h = 1.45) {
    const d = dims(M, O), pat = [], welds = [], R = Math.round, drop = d.cons === 'drop', setin = d.cons === 'setin', rag = d.cons === 'raglan', yoke = d.cons === 'yoke';
    const nx = Math.max(8, R(d.hb / h)), nuf = drop ? 0 : Math.max(1, R(d.uf / h)), ns = Math.max(nuf + 4, R(d.up / 2 / h)), inner = nx - nuf;
    const add = (id, piece, nu, nv, P, x = {}) => { const p = { id, piece, nu, nv, P, ...x }; pat.push(p); return p };
    const node = (p, i, j) => [p.k, j * (p.nu + 1) + i]; let k = 0; const reg = p => (p.k = k++, p);
    const row = (p, j, a, b) => { const o = [], s = a <= b ? 1 : -1; for (let i = a; i !== b + s; i += s) o.push(node(p, i, j)); return o };
    const col = (p, i, a, b) => { const o = [], s = a <= b ? 1 : -1; for (let j = a; j !== b + s; j += s) o.push(node(p, i, j)); return o };
    const weld = (a, b) => { if (a.length !== b.length) throw Error('weld ' + a.length + '/' + b.length); a.forEach((x, i) => welds.push([x, b[i]])) };
    // sleeve cap / raglan edge in sleeve coordinates, y measured from cuff
    const Rd = d.ad - (rag ? 1.2 : 0), innerS = ns - nuf; let na, armPath = null, capSide, capTop, capH;
    if (rag) { na = R(Rd / h); capH = Rd; capSide = [[d.up / 2 - d.uf, d.SL], [d.T / 2, d.SL + Rd]]; capTop = [[0, d.SL + Rd], [d.T / 2, d.SL + Rd]] }
    if (setin) {
      const ySh = d.L - d.slope, bx = d.hb - d.uf; armPath = bez([bx, d.yU], [lerp(bx, d.sx, .85), d.yU + 1.5], [d.sx, lerp(d.yU, ySh, .3)], [d.sx, ySh]);
      const A = plen(armPath); d.up = Math.min(d.up, 2 * (A * .72 + d.uf)); const x0 = d.up / 2 - d.uf; const curve = H => bez([x0, 0], [x0 * .62, H * .25], [x0 * .75, H], [0, H], 40);
      let lo = 4, hi = A; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; plen(curve(m)) < A ? lo = m : hi = m } capH = lo;
      const c = curve(capH).map(q => [q[0], q[1] + d.SL]), topL = Math.min(A * .35, innerS * h * .75), [a, b] = cut(c, plen(c) - topL); capSide = a; capTop = b.slice().reverse(); d.armCurve = armPath; d.capCurve = c; na = R((A - topL) / h); d.capTopL = topL;
    }
    if (drop) { na = ns; armPath = [[d.hb, d.yU], [d.hb, d.L - d.slope]] }
    d.capH = capH || 0;
    const nyoke = yoke ? R(d.ad / h) : 0, naB = setin ? na + innerS : na;
    // body quarters
    const Q = {}; const back = { front: false, back: true };
    for (const side of ['front', 'back']) for (const s of [1, -1]) {
      const isB = back[side], cx = isB ? 0 : d.cx, D = isB ? d.bD : d.fD, yTopN = rag ? d.L - 1.2 : d.L, xN = rag ? d.ft : d.nw / 2, dep = rag ? Math.max(.6, D - (isB ? 1.4 : 1.6)) : D, ynb = yTopN - dep;
      const yD = isB || yoke ? d.yU : Math.max(d.hd + 5, Math.min(d.yU, ynb - 1.6)), ny = R(d.yU / h);
      const F = p => p.map(q => [q[0] * s, q[1]]);
      const top = resample([[cx, yD], [d.hb - d.uf, d.yU]], inner).concat(nuf ? resample([[d.hb - d.uf, d.yU], [d.hb, d.yU]], nuf).slice(1) : []);
      const sideE = Array.from({ length: ny + 1 }, (_, j) => { const y = d.yU * j / ny; return [d.bwAt(y), y] });
      const lowB = resample([[cx, 0], [d.bwAt(0), 0]], nx);
      const low = reg(add(side + 'L' + s, side, nx, ny, coons(F(lowB), F(top), F(resample([[cx, 0], [cx, yD]], ny)), F(sideE), nx, ny), { s, side }));
      let up = null, neck = null;
      if (!yoke) {
        const neckP = !isB && O.neck === 'vee' ? [[cx, ynb], [xN, yTopN]] : bez([cx, ynb], [lerp(cx, xN, .62), ynb], [xN, lerp(ynb, yTopN, isB ? .1 : .3)], [xN, yTopN]);
        let edge, topE, nn = inner;
        if (rag) { edge = resample([[d.hb - d.uf, d.yU], [xN, yTopN]], na); topE = resample(neckP, inner) }
        else {
          const sh = [[xN, d.L], [d.sx, d.L - d.slope]], ls = plen(sh); nn = Math.max(3, Math.min(inner - 2, R(inner * .5)));
          if (setin) { const [a, b] = cut(armPath, plen(armPath) - d.capTopL); edge = resample(a, na).concat(resample(b, innerS).slice(1)) } else edge = resample(armPath, na);
          topE = resample(neckP, nn).concat(resample(sh, inner - nn).slice(1));
        }
        up = reg(add(side + 'U' + s, side, inner, naB, relax(coons(F(top.slice(0, inner + 1)), F(topE), F(resample([[cx, yD], [cx, ynb]], naB)), F(edge), inner, naB), inner, naB), { s, side, upper: 1 }));
        weld(row(low, ny, 0, inner), row(up, 0, 0, inner)); neck = row(up, naB, 0, nn); up.nn = nn;
        if (!isB) d.neckFrontLen = plen(neckP); else d.neckBackLen = plen(neckP);
      }
      Q[side + s] = { low, up, neck, ny };
    }
    for (const s of [1, -1]) { const f = Q['front' + s], b = Q['back' + s]; weld(col(f.low, nx, 0, f.ny), col(b.low, nx, 0, b.ny)); if (setin || drop) weld(row(f.up, naB, f.up.nn, inner), row(b.up, naB, b.up.nn, inner).slice(0)) }
    const cen = (a, b) => { weld(col(a.low, 0, 0, a.ny), col(b.low, 0, 0, b.ny)); if (a.up) weld(col(a.up, 0, 0, naB), col(b.up, 0, 0, naB)) };
    cen(Q.back1, Q['back-1']); if (!d.card) cen(Q.front1, Q['front-1']);
    // sleeves: +x is the front half of the sleeve
    const S = {};
    for (const s of [1, -1]) {
      const nl = Math.max(3, R(d.SL / h)), W = 2 * ns, n2 = 2 * innerS, half = (y, m) => { const w = d.sw(y) / 2; return Array.from({ length: W + 1 }, (_, i) => [w * (i - ns) / ns, y]) };
      const topL = [].concat(nuf ? resample([[-d.up / 2, d.SL], [-d.up / 2 + d.uf, d.SL]], nuf).slice(0, -1) : [], resample([[-d.up / 2 + d.uf, d.SL], [d.up / 2 - d.uf, d.SL]], n2), nuf ? resample([[d.up / 2 - d.uf, d.SL], [d.up / 2, d.SL]], nuf).slice(1) : []);
      const eR = Array.from({ length: nl + 1 }, (_, j) => { const y = d.SL * j / nl; return [d.sw(y) / 2, y] }), eL = eR.map(q => [-q[0], q[1]]);
      const low = reg(add('sleeveL' + s, s > 0 ? 'sleeveL' : 'sleeveR', W, nl, coons(half(0), topL, eL, eR, W, nl), { s, sleeve: 1 }));
      weld(col(low, 0, 0, nl), col(low, W, 0, nl)); let cap = null; const f = Q['front' + s], b = Q['back' + s];
      if (nuf) { weld(row(f.low, f.ny, nx, inner), row(low, nl, W, W - nuf)); weld(row(b.low, b.ny, nx, inner), row(low, nl, 0, nuf)) }
      if (rag || setin) {
        const r = resample(capSide, na), l = r.map(q => [-q[0], q[1]]), tR = resample(capTop, innerS), tp = tR.slice(1).reverse().map(q => [-q[0], q[1]]).concat(tR);
        cap = reg(add('cap' + s, low.piece, n2, na, coons(topL.slice(nuf, nuf + n2 + 1), tp, l, r, n2, na), { s, sleeve: 1, upper: 1 }));
        weld(row(low, nl, nuf, nuf + n2), row(cap, 0, 0, n2)); weld(col(f.up, inner, 0, na), col(cap, n2, 0, na)); weld(col(b.up, inner, 0, na), col(cap, 0, 0, na));
        if (setin) { weld(col(f.up, inner, na, naB), row(cap, na, n2, innerS)); weld(col(b.up, inner, na, naB), row(cap, na, 0, innerS)) }
      }
      if (drop) { weld(col(f.up, inner, 0, na), row(low, nl, W, ns)); weld(col(b.up, inner, 0, na), row(low, nl, 0, ns)) }
      S[s] = { low, cap, nl };
    }
    // button bands
    let bandTop = [], bandL = null, bandR = null; const nb = 2;
    const frontEdge = s => { const q = Q['front' + s]; return col(q.low, 0, 0, q.ny).concat(q.up ? col(q.up, 0, 1, naB) : []) };
    const elen = () => { const q = Q.front1; let o = [0], P = q.low.P, y0 = 0; frontEdge(1).forEach(([kk, i], m) => { const y = pat[kk].P[i * 2 + 1]; if (m) o.push(y); else y0 = y }); return o };
    // yoke ring
    let yk = null, neckRing;
    if (yoke) {
      const seq = [].concat(row(Q.front1.low, Q.front1.ny, 0, inner), row(S[1].low, S[1].nl, ns * 2 - nuf, nuf), row(Q.back1.low, Q.back1.ny, inner, 0), row(Q['back-1'].low, Q['back-1'].ny, 0, inner), row(S[-1].low, S[-1].nl, nuf, ns * 2 - nuf), row(Q['front-1'].low, Q['front-1'].ny, inner, 0));
      // drop repeated corner nodes
      const lens = []; const pos = ([kk, i]) => [pat[kk].P[i * 2], pat[kk].P[i * 2 + 1]]; const ring = [seq[0]], cum = [0];
      const cuts = new Set([inner + 1, inner + 1 + 2 * innerS + 1, inner + 1 + 2 * innerS + 1 + inner + 1, 2 * (inner + 1) + 2 * innerS + 1 + inner + 1, 3 * (inner + 1) + 2 * (2 * innerS + 1)]);
      for (let i = 1; i < seq.length; i++) { if (cuts.has(i)) { welds.push([seq[i - 1], seq[i]]); continue } const a = pos(seq[i - 1]), b = pos(seq[i]); cum.push(cum[cum.length - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); ring.push(seq[i]) }
      const tot = cum[cum.length - 1], n = ring.length - 1, topW = Math.PI * (d.nw + (O.neck === 'crew' ? 0 : 1)) * .92 - (d.card ? d.bd : 0), P = new Float32Array((n + 1) * (nyoke + 1) * 2);
      d.yokeBot = tot; d.yokeTop = topW; const drop0 = Math.max(1.1, 2.6 + O.neckD * .5); // short rows raise the back neck
      d.yokeRise = drop0; d.yokeW = y => { const t = cl(y / d.ad, 0, 1); return lerp(tot, topW, Math.pow(t, 1.12)) };
      for (let j = 0; j <= nyoke; j++) for (let i = 0; i <= n; i++) { const u = cum[i] / tot, fr = Math.pow(.5 + .5 * Math.cos(2 * Math.PI * u), 1.3), yb = drop0 * fr; P[(j * (n + 1) + i) * 2] = u; P[(j * (n + 1) + i) * 2 + 1] = yb + (d.ad - yb) * j / nyoke }
      yk = reg(add('yoke', 'yoke', n, nyoke, P, { yoke: 1 })); weld(ring, row(yk, 0, 0, n)); if (!d.card) weld(col(yk, 0, 0, nyoke), col(yk, n, 0, nyoke)); neckRing = row(yk, nyoke, 0, n);
    } else {
      neckRing = []; const push = a => a.forEach((x, i) => { if (i || !neckRing.length) neckRing.push(x) }); const n2 = 2 * innerS;
      push(Q.front1.neck); if (rag) push(row(S[1].cap, na, n2, 0)); push(Q.back1.neck.slice().reverse()); push(Q['back-1'].neck); if (rag) push(row(S[-1].cap, na, 0, n2)); push(Q['front-1'].neck.slice().reverse());
    }
    if (d.card) {
      const eL = yoke ? frontEdge(1).concat(col(yk, 0, 1, nyoke)) : frontEdge(1), eR = yoke ? frontEdge(-1).concat(col(yk, yk.nu, 1, nyoke)) : frontEdge(-1), m = eL.length - 1;
      const ys = []; let base = 0; eL.forEach(([kk, i]) => { const p = pat[kk]; let y = p.P[i * 2 + 1]; if (p.yoke) { y = d.yU + y - d.yokeRise } ys.push(y) });
      const mk = (id, s) => { const P = new Float32Array((nb + 1) * (m + 1) * 2); for (let j = 0; j <= m; j++) for (let i = 0; i <= nb; i++) { P[(j * (nb + 1) + i) * 2] = d.bd * i / nb - d.bd / 2; P[(j * (nb + 1) + i) * 2 + 1] = ys[j] } return reg(add(id, id, nb, m, P, { band: 1, s })) };
      if (O.open) { bandL = mk('bandL', 1); bandR = mk('bandR', -1); weld(col(bandL, nb, 0, m), eL); weld(col(bandR, 0, 0, m), eR); neckRing = row(bandL, m, 0, nb - 1).concat(neckRing, row(bandR, m, 1, nb)) }
      else { bandR = mk('bandR', 0); weld(col(bandR, nb, 0, m), eL); weld(col(bandR, 0, 0, m), eR); neckRing = neckRing.concat(row(bandR, m, 0, nb).slice(1)) }
      d.bandLen = ys[m];
    }
    // collar strip on the neckline ring
    const closed = !(d.card && O.open), seg = [0]; const pos2 = ([kk, i]) => { const p = pat[kk]; return p.yoke ? [p.P[i * 2] * d.yokeTop, 0] : [p.P[i * 2], p.P[i * 2 + 1]] };
    for (let i = 1; i < neckRing.length; i++) { const a = neckRing[i - 1], b = neckRing[i]; let l; if (a[0] === b[0]) { const p = pos2(a), q = pos2(b); l = Math.hypot(p[0] - q[0], p[1] - q[1]) } else { // crossing a seam: find a's twin on b's patch
        const pb = pat[b[0]]; const p = pos2(b); const bi = b[1] % (pb.nu + 1), bj = (b[1] - bi) / (pb.nu + 1); let best = 1e9; for (const [di, dj] of [[1, 0], [-1, 0]]) { const ii = bi + di; if (ii < 0 || ii > pb.nu) continue; const q = pos2([b[0], bj * (pb.nu + 1) + ii]); best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1])) } l = best } seg.push(seg[i - 1] + l) }
    d.neckLen = seg[seg.length - 1];
    const cH = { band: O.collarH, fold: O.collarH, mock: O.collarH, turtle: O.collarH * 2, cowl: O.collarH * 2, roll: 2.2, icord: .9 }[O.collar]; d.collarTotal = cH;
    const n = neckRing.length - 1, nv = Math.max(2, 2 * Math.ceil(cH / 1.3 / 2)), CP = new Float32Array((n + 1) * (nv + 1) * 2); for (let j = 0; j <= nv; j++) for (let i = 0; i <= n; i++) { CP[(j * (n + 1) + i) * 2] = seg[i]; CP[(j * (n + 1) + i) * 2 + 1] = cH * j / nv }
    const collar = reg(add('collar', 'collar', n, nv, CP, { collar: O.collar, H: cH })); weld(neckRing, row(collar, 0, 0, n)); if (closed) weld(col(collar, 0, 0, nv), col(collar, n, 0, nv));
    return { d: Object.fromEntries(Object.entries(d).filter(([, v]) => typeof v !== 'function')), pat, welds, closed };
  }
  G.Draft = { dims, neckMin, geometry, resample };
})(typeof self !== 'undefined' ? self : globalThis);
