importScripts('figure.js', 'draft.js', 'sim.js');
// One job at a time, newest first: a new request stops the drape in progress. When an earlier drape has the same pieces, the sweater
// is first adjusted from that one (quick), then draped from scratch so the result never depends on the order of the changes.
let ready, latest = 0, next = null, running = false; const kept = new Map();
const ch = new MessageChannel(); let wake; ch.port1.onmessage = () => wake(); const breathe = () => new Promise(r => { wake = r; ch.port2.postMessage(0) });
onmessage = async e => {
  const m = e.data;
  if (m.man) { try { ready = Figure.load(m.man, m.b64); await ready; postMessage({ ready: 1 }) } catch (err) { fail(m, err) } return }
  latest = m.id; next = m.stop ? null : m; if (running) return; running = true;
  while (next) { const j = next; next = null; try { await ready; await knit(j) } catch (err) { fail(j, err) } } running = false;
};
const fail = (m, err) => postMessage({ id: m.id, error: String(err && err.stack || err) });
async function drive(g, id) { for (let t = performance.now(); ;) { const r = g.next(); if (r.done) return r.value; if (performance.now() - t > 24) { await breathe(); if (id !== latest) return null; t = performance.now() } } }
async function knit(m) {
  const r = Figure.shape(m.sex, m.M), geo = Draft.geometry(m.M, m.O), I = Figure.data.index, base = kept.get(m.from), from = base && base.sex === m.sex && Sim.warmFits(geo, base.parts) ? base.parts : null;
  const look = { body: JSON.stringify([m.sex, m.M]), meas: r.m, lines: r.lines, cover: r.cover }; postMessage({ id: m.id, bodyOnly: 1, figure: Float32Array.from(r.V), index: I.slice(), ...look }); await breathe(); if (m.id !== latest) return;
  const run = async (warm, fine) => {
    const parts = {}, out = await drive(Sim.steps({ V: r.V, I, j: r.j }, geo, { M: m.M, O: m.O, ribPull: m.rib, thick: m.thick, body3d: 1, levels: m.levels || 2, warm, keep: parts, settle: [6, 34, 16] }), m.id); if (!out) return false;
    kept.delete(m.key); kept.set(m.key, { sex: m.sex, parts }); if (kept.size > 12) kept.delete(kept.keys().next().value);
    postMessage({ id: m.id, key: m.key, mesh: out, fine, d: geo.d, figure: Float32Array.from(r.V), index: I.slice(), ...look }, Object.values(out).flatMap(o => [o.p.buffer, o.n.buffer, o.a.buffer, o.i.buffer])); return true };
  if (from && !m.quiet) { if (!await run(from, false)) return; await breathe(); if (m.id !== latest) return }
  await run(null, true);
}
