importScripts('figure.js', 'draft.js', 'sim.js');
let ready;
onmessage = async e => {
  const m = e.data;
  try {
    if (m.man) { ready = Figure.load(m.man, m.b64); await ready; postMessage({ ready: 1 }); return }
    await ready; const t0 = performance.now(), r = Figure.shape(m.sex, m.M), geo = Draft.geometry(m.M, m.O);
    const V = Float32Array.from(r.V), idx = Figure.data.index;
    postMessage({ id: m.id, figure: V, j: r.j, meas: r.m }, [V.buffer]);
    const out = Sim.run({ V: r.V, I: idx, j: r.j }, geo, { M: m.M, O: m.O, ribPull: m.rib, thick: m.thick, body3d: m.stiff || 1, levels: m.levels || 2 }, p => postMessage({ id: m.id, prog: p }));
    postMessage({ id: m.id, mesh: out, d: geo.d, index: idx.slice(), cover: r.cover, ms: performance.now() - t0 }, Object.values(out).flatMap(o => [o.p.buffer, o.n.buffer, o.a.buffer, o.i.buffer]));
  } catch (err) { postMessage({ id: m.id, error: String(err && err.stack || err) }) }
};
