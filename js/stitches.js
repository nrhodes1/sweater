// Stitch library. Rows are listed from the bottom up, each drawn as seen on the right side, left to right.
// k knit · p purl · t twisted knit · q twisted purl · o yarn over · / k2tog · \ ssk · ^ centered double decrease · b bobble · s slipped · K knit one below
(function (G) {
  const rep = (a, n) => a.repeat(n), X = (r, c, l, m, dir, purl) => ({ r, c, l, m, dir, purl: !!purl }); // cross: at row r, starting column c, l sts on the left trade places with m on the right; dir = lean of the front strand
  const rope = (n, h, dir, edge = 2) => ({ w: 2 * n + 2 * edge, h, rows: Array(h).fill(rep('p', edge) + rep('k', 2 * n) + rep('p', edge)), cross: [X(2 * Math.floor(h / 4), edge, n, n, dir)] });
  const kp = rows => ({ w: rows[0].length, h: rows.length, rows, cross: [] });
  const P = {
    stockinette: { name: 'Stockinette', cat: 'Plain', ...kp(['kk', 'kk']) },
    reverse: { name: 'Reverse stockinette', cat: 'Plain', ...kp(['pp', 'pp']) },
    garter: { name: 'Garter', cat: 'Plain', rf: .74, ...kp(['kk', 'pp']) },
    twisted: { name: 'Twisted stockinette', cat: 'Plain', sf: .97, ...kp(['tt', 'tt']) },
    seed: { name: 'Seed', cat: 'Knit and purl', rf: .92, ...kp(['kp', 'pk']) },
    moss: { name: 'Moss', cat: 'Knit and purl', rf: .95, ...kp(['kp', 'kp', 'pk', 'pk']) },
    broken: { name: 'Broken rib', cat: 'Knit and purl', ...kp(['kp', 'kk']) },
    waffle: { name: 'Waffle', cat: 'Knit and purl', sf: .95, ...kp(['kpp', 'kpp', 'kkk', 'ppp']) },
    basket: { name: 'Basketweave', cat: 'Knit and purl', ...kp(['kkkkpppp', 'kkkkpppp', 'kkkkpppp', 'kkkkpppp', 'ppppkkkk', 'ppppkkkk', 'ppppkkkk', 'ppppkkkk']) },
    chevron: { name: 'Purl chevron', cat: 'Knit and purl', ...kp(['pkkkkkkk', 'kpkkkkkp', 'kkpkkkpk', 'pkkpkpkk', 'kpkkpkkp', 'kkpkkkpk', 'kkkpkpkk', 'kkkkpkkk']) },
    diamonds: { name: 'Purl diamonds', cat: 'Knit and purl', ...kp(['kkkkpkkkk', 'kkkpkpkkk', 'kkpkkkpkk', 'kpkkkkkpk', 'pkkkkkkkp', 'kpkkkkkpk', 'kkpkkkpkk', 'kkkpkpkkk'].map(s => s.slice(0, 8))) },
    rib1: { name: '1×1 rib', cat: 'Rib', sf: .86, ...kp(['kp', 'kp']) },
    rib2: { name: '2×2 rib', cat: 'Rib', sf: .84, ...kp(['kkpp', 'kkpp']) },
    rib31: { name: '3×1 rib', cat: 'Rib', sf: .92, ...kp(['kkkp', 'kkkp']) },
    ribtw: { name: 'Twisted rib', cat: 'Rib', sf: .85, ...kp(['tp', 'tp']) },
    fisherman: { name: 'Fisherman’s rib', cat: 'Rib', sf: 1.12, rf: .62, ...kp(['Kp', 'kp']) },
    rope4: { name: 'Rope cables', cat: 'Cables', sf: .88, ...rope(2, 6, 'R') },
    rope6: { name: 'Wide rope cables', cat: 'Cables', sf: .86, ...rope(3, 8, 'L') },
    braid: { name: 'Braids', cat: 'Cables', sf: .86, w: 10, h: 8, rows: Array(8).fill('pp' + rep('k', 6) + 'pp'), cross: [X(2, 2, 2, 2, 'R'), X(6, 4, 2, 2, 'L')] },
    honeycomb: { name: 'Honeycomb', cat: 'Cables', sf: .82, w: 8, h: 8, rows: Array(8).fill(rep('k', 8)), cross: [X(2, 0, 2, 2, 'R'), X(2, 4, 2, 2, 'L'), X(6, 0, 2, 2, 'L'), X(6, 4, 2, 2, 'R')] },
    diamondcable: { name: 'Diamond cable', cat: 'Cables', sf: .88, ...(() => {
      const w = 16, rows = [], cross = []; const path = [6, 5, 4, 3, 2, 1, 1, 2, 3, 4, 5, 6]; // left strand column; right strand mirrors it
      path.forEach((c, i) => { const a = Array(w).fill('p'), r = w - 2 - c; a[c] = a[c + 1] = a[r] = a[r + 1] = 'k'; for (let q = c + 2; q < r; q++) a[q] = (q + (i >> 1)) % 2 ? 'k' : 'p'; rows.push(a.join(''), a.join('')) });
      for (let i = 1; i < path.length; i++) { const d = path[i] - path[i - 1], r = i * 2; if (d < 0) { cross.push(X(r, path[i], 1, 2, 'L', 1), X(r, w - 2 - path[i - 1], 2, 1, 'R', 1)) } else if (d > 0) { cross.push(X(r, path[i - 1], 2, 1, 'R', 1), X(r, w - 2 - path[i], 1, 2, 'L', 1)) } }
      cross.push(X(0, 6, 2, 2, 'R')); return { w, h: rows.length, rows, cross } })() },
    aran: { name: 'Aran panel', cat: 'Cables', sf: .86, ...(() => { // rope, honeycomb, rope
      const w = 24, h = 8, rows = Array(h).fill('ppkkkkpp' + rep('k', 8) + 'ppkkkkpp'); return { w, h, rows, cross: [X(0, 2, 2, 2, 'R'), X(4, 2, 2, 2, 'R'), X(0, 18, 2, 2, 'L'), X(4, 18, 2, 2, 'L'), X(2, 8, 2, 2, 'R'), X(2, 12, 2, 2, 'L'), X(6, 8, 2, 2, 'L'), X(6, 12, 2, 2, 'R')] } })() },
    bobbles: { name: 'Bobbles', cat: 'Cables', sf: .95, w: 8, h: 12, rows: ['kkkkkkkk', 'kkkkkkkk', 'kkbkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkbk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk'], cross: [] },
    eyelet: { name: 'Eyelets', cat: 'Lace', sf: 1.03, ...kp(['kkkkkkkk', 'kkkkkkkk', 'k/okkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kkkkk/ok', 'kkkkkkkk']) },
    mesh: { name: 'Lace mesh', cat: 'Lace', sf: 1.12, ...kp(['/o/o', 'kkkk', 'o\\o\\', 'kkkk']) },
    leaf: { name: 'Leaf lace', cat: 'Lace', sf: 1.08, ...kp(['ko\\kkk/okk', 'kkkkkkkkkk', 'kko\\k/okkk', 'kkkkkkkkkk', 'kkko^okkkk', 'kkkkkkkkkk', 'kkkkkkkko\\', 'kkkkkkkkkk']) },
    chevlace: { name: 'Chevron lace', cat: 'Lace', sf: 1.05, ...kp(['kkkko\\kkkk', 'kkkkkkkkkk', 'kk/oko\\kkk', 'kkkkkkkkkk', 'k/okkko\\kk', 'kkkkkkkkkk', '/okkkkko\\k', 'kkkkkkkkkk']) },
    linen: { name: 'Slip-stitch linen', cat: 'Slipped', sf: .9, rf: .78, ...kp(['kf', 'kk', 'fk', 'kk']) }
  };
  for (const k in P) { P[k].id = k; P[k].sf = P[k].sf || 1; P[k].rf = P[k].rf || 1 }

  // Tessa's way of knitting. mirror: worked left to right · twist: every stitch crossed · inside: wrong side worn out
  const flipSym = { '/': '\\', '\\': '/' };
  function transform(p, mode) {
    if (!mode || mode === 'off') return p;
    const q = { ...p, rows: p.rows.slice(), cross: p.cross.map(c => ({ ...c })), id: p.id + '~' + mode };
    if (mode === 'mirror' || mode === 'inside') { q.rows = q.rows.map(r => [...r].reverse().map(c => flipSym[c] || c).join('')); q.cross = q.cross.map(c => ({ ...c, c: p.w - c.c - c.l - c.m, l: c.m, m: c.l, dir: c.dir === 'R' ? 'L' : 'R' })) }
    if (mode === 'inside') { const s = { k: 'p', p: 'k', t: 'q', q: 't', K: 'p', f: 'k', b: 'p' }; q.rows = q.rows.map(r => [...r].map(c => s[c] || c).join('')); q.cross = q.cross.map(c => ({ ...c, dir: c.dir === 'R' ? 'L' : 'R', hidden: 1 })) }
    if (mode === 'twist') q.rows = q.rows.map(r => r.replace(/k/g, 't').replace(/p/g, 'q'));
    return q;
  }

  // ---- yarn centerlines for one repeat (with a margin so it tiles). Units: x in stitches, y in rows, z in stitch widths.
  const N = 30, isP = c => c === 'p' || c === 'q', sg = c => isP(c) ? -1 : 1;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  function loops(p, opt = {}) {
    const { w, h } = p, at = (i, j) => p.rows[((j % h) + h) % h][((i % w) + w) % w], mg = 3, out = [];
    // columns of knit stand forward of columns of purl, and squeeze them
    const coh = (i, j) => { let s = 0, m = 0; for (let k = -2; k <= 2; k++) { s += sg(at(i, j + k)); m++ } return s / m };
    const pull = p.cat === 'Rib' ? 1 : p.cat === 'Cables' ? .75 : .45, mix = p.rows.join('').match(/[pq]/) && p.rows.join('').match(/[^pq]/);
    const colX = [], colZ = []; for (let j = 0; j < h; j++) { const wd = [], z = []; for (let i = 0; i < w; i++) { const c = mix ? coh(i, j) * pull : 0; wd.push(1 + .3 * c); z.push(.2 * c) } const s = wd.reduce((a, b) => a + b, 0), cx = [0]; for (let i = 0; i < w; i++) cx.push(cx[i] + wd[i] * w / s); colX.push(cx); colZ.push(z) }
    const cX = (i, j) => { const J = ((j % h) + h) % h, k = Math.floor(i / w); return colX[J][i - k * w] + k * w }, cZ = (i, j) => colZ[((j % h) + h) % h][((i % w) + w) % w];
    // cable crossings bend whole columns, front strand over back strand
    const bends = []; for (const c of p.cross) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) bends.push({ ...c, r: c.r + a * h, c: c.c + b * w });
    const orphan = []; // [row below a yarn over, column, direction to the decrease that uses it]
    for (let j = 0; j < h; j++) { const used = new Map(); for (let i = 0; i < w; i++) if (at(i, j) === 'o') { let best = null; for (let d = 1; d < w && best === null; d++) for (const s of [1, -1]) { const q = at(i + s * d, j), k = ((i + s * d) % w + w) % w, cap = q === '^' ? 2 : /[\/\\]/.test(q) ? 1 : 0; if ((used.get(k) || 0) < cap) { used.set(k, (used.get(k) || 0) + 1); best = s * d; break } } if (best !== null) for (let m = 0; m < Math.abs(best); m++) orphan.push([j, ((i + Math.sign(best) * m) % w + w) % w, Math.sign(best)]) } }
    const inCross = i => p.cross.some(c => i >= c.c && i < c.c + c.l + c.m);
    const bend = (i, y) => { let dx = 0, dz = 0;
      for (const c of bends) { const n = c.l + c.m, S = Math.max(1.5, n * .55); if (i < c.c || i >= c.c + n || Math.abs(y - c.r) > S) continue; const k = i - c.c, t = (y - c.r) / S; let to, fr; // before the crossing column k heads for its new place; after it, column k has come from its old one
        const f = .5 * (1 - ss(0, 1, Math.abs(t))) ; let front;
        if (y < c.r) { const L = k < c.l; to = L ? k + c.m : k - c.l; dx += (to - k) * f; front = (c.dir === 'R') === L } else { const L = k >= c.m; fr = L ? k - c.m : k + c.l; dx += (fr - k) * f; front = (c.dir === 'R') === L }
        const a = y < c.r ? c.l : c.m, g = k < a ? [0, a] : [a, n - a]; dx += (k + .5 - g[0] - g[1] / 2) * .5 * f * 2; // strands spread as they cross
        dz += (front ? .62 : -.4) * Math.pow(1 - Math.abs(t), .6) * (c.hidden ? .4 : 1) + .1 }
      for (const c of bends) { const n = c.l + c.m, S = Math.max(1.5, n * .55), e = i < c.c ? c.c - 1 - i : i - c.c - n; if ((i >= c.c && i < c.c + n) || e > 2 || Math.abs(y - c.r) > S) continue; const ic = inCross((i % w + w) % w); dx += (i < c.c ? 1 : -1) * n * (ic ? .2 : .105) * (1 - e / (ic ? 5 : 3)) * (1 - ss(0, 1, Math.abs(y - c.r) / S)); if (!ic) dz -= .05 } // neighbors are drawn in
      const J = ((Math.floor(y) % h) + h) % h, I = ((i % w) + w) % w;
      for (const [r, c, s] of orphan) if (c === I) { let d = y - r; d -= Math.round(d / h) * h; if (d < .35 && d > -2.4) dx += s * .62 * ss(-2.4, -.2, d) }
      return [dx, dz] };
    const bob = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (at(i, j) === 'b') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) bob.push([i + .5 + a * w, j + .6 + b * h]);
    const asp = opt.aspect || .74, mode = opt;
    const key = { // t, x, y(rows)
      k: [[0, 0, -.42], [.1, .24, -.33], [.17, .335, .02], [.3, .205, .62], [.4, .2, 1.05], [.5, .5, 1.36]],
      t: [[0, 0, -.42], [.08, .3, -.44], [.16, .66, -.1], [.28, .4, .45], [.39, .19, 1.02], [.5, .5, 1.36]],
      o: [[0, 0, -.1], [.1, .06, .1], [.2, .1, .4], [.3, .14, .75], [.4, .24, 1.12], [.5, .5, 1.36]],
      f: [[0, 0, .2], [.1, .16, .2], [.2, .3, .22], [.3, .38, .22], [.4, .45, .22], [.5, .5, .22]]
    };
    for (const n in key) { const K = key[n], a = K[1], z = K[K.length - 2]; K.unshift([-a[0], -a[1], a[2]]); K.push([1 - z[0], 1 - z[1], z[2]]) } // mirror past each end so loops round over smoothly
    const cat = (K, t) => { let i = 1; while (i < K.length - 3 && K[i + 1][0] < t) i++; const a = K[i - 1], b = K[i], c = K[i + 1], d = K[i + 2], u = (t - b[0]) / (c[0] - b[0]); return [1, 2].map(m => { const m0 = (c[m] - a[m]) / ((c[0] - a[0]) || 1) * (c[0] - b[0]), m1 = (d[m] - b[m]) / ((d[0] - b[0]) || 1) * (c[0] - b[0]); return (2 * u * u * u - 3 * u * u + 1) * b[m] + (u * u * u - 2 * u * u + u) * m0 + (-2 * u * u * u + 3 * u * u) * c[m] + (u * u * u - u * u) * m1 }) };
    const D = .3;
    for (let j = -mg; j < h + mg; j++) { const line = [];
      for (let i = -mg; i < w + mg; i++) { const c = at(i, j), up = at(i, j + 1), K = c === 't' || c === 'q' ? key.t : c === 'o' ? key.o : c === 'f' || c === 's' ? key.f : key.k, tall = up === 'f' || up === 's' || up === 'K' ? 1 : 0, deep = c === 'K' ? 1 : 0;
        const S0 = c === 'f' ? 1 : -sg(c), Sl = at(i - 1, j) === 'f' ? 1 : -sg(at(i - 1, j)), Sr = at(i + 1, j) === 'f' ? 1 : -sg(at(i + 1, j)), L = sg(c), H = -sg(up === 'f' || up === 'K' ? at(i, j + 2) : up);
        for (let q = 0; q < N; q++) { const t = q / N, m = t <= .5 ? t : 1 - t; let [x, y] = cat(K, m); if (t > .5) x = 1 - x;
          if (tall && K !== key.f) y += ss(.15, .5, m) * .95; if (deep) y -= ss(.3, .0, m) * 0 + (1 - ss(.02, .3, m)) * .5;
          const wl = Math.pow(Math.sin(2 * Math.PI * t), 2), rest = 1 - wl; let z;
          if (K === key.f) z = c === 'f' ? .95 : -1.2; else { const side = t < .5 ? Sl : Sr, a = ss(0, .12, m), sink = side * (1 - a) / 2 + S0 * (1 + a) / 2; z = wl * L + rest * (m > .25 ? H : sink) }
          z *= D; if (K === key.t) z += (t < .5 ? 1 : -1) * .13 * (1 - Math.abs(m - .19) / .19) * (m < .38 ? 1 : 0) * L; if (/[\/\\^]/.test(c)) z += .1;
          const cx0 = cX(i, j), cx1 = cX(i + 1, j), hx = m > .25 ? 1 : 0; let X0 = cx0 + (cx1 - cx0) * x, Y = j + y, bA = bend(i, Y), nb = t < .5 ? i - 1 : i + 1, bB = bend(nb, Y), k = .5 * (1 - ss(0, .14, m)), dx = bA[0] * (1 - k) + bB[0] * k, dz = bA[1] * (1 - k) + bB[1] * k, zc = cZ(i, j) * (1 - k) + cZ(nb, j) * k;
          if (c === '/' || c === '\\') X0 += (c === '/' ? 1 : -1) * .16 * (m - .15) * (c === '/' ? 1 : 1);
          let Z = z + dz + zc; X0 += dx;
          for (const [bx, by] of bob) { const rx = (X0 - bx) / 1.25, ry = (Y - by) * asp / 1.25, r2 = rx * rx + ry * ry; if (r2 < 1) { const g = Math.sqrt(1 - r2); Z += 1.25 * g; X0 += rx * .25 * g; Y += ry * .25 * g } }
          line.push(X0, Y, Z, i, j, t) } }
      out.push(line) }
    return { lines: out, per: N };
  }
  G.Stitches = { P, transform, loops, N };
})(typeof self !== 'undefined' ? self : globalThis);
