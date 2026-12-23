(function (G) {
  const FR = ['', '¼', '½', '¾']; let metric = false;
  const inch = cm => { const q = Math.round(cm / 2.54 * 4), w = Math.floor(q / 4), f = FR[q % 4]; return (w || !f ? w : '') + f };
  G.Units = { set metric(v) { metric = v }, get metric() { return metric }, inch, len: cm => metric ? (Math.round(cm * 2) / 2) + ' cm' : inch(cm) + ' in', needle: mm => metric ? mm + ' mm' : `US ${G.Yarns.US[mm]} (${mm} mm)`, yards: m => metric ? Math.round(m / 10) * 10 + ' m' : Math.round(m * 1.0936 / 10) * 10 + ' yd', gram: g => metric ? Math.ceil(g / 5) * 5 + ' g' : (Math.round(g / 28.35 * 10) / 10) + ' oz' };
})(typeof self !== 'undefined' ? self : globalThis);
