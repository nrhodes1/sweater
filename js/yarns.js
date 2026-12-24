// Yarn shelf, gauge from yarn thickness, and colorwork charts. Generic yarn types, no brands.
(function (G) {
  // m = meters per 100 g · ply, twist, amp shape the strand · lump = slub or bouclé · halo = loose fiber · body = how round the strand sits
  const Y = {
    merinoF: { name: 'Merino fingering', w: 'Fingering', m: 400, ply: 3, twist: 3, amp: 1, halo: .1, sheen: .9, heather: .12, ball: 100 },
    shetland: { name: 'Shetland 2-ply', w: 'Fingering', m: 420, ply: 2, twist: 2, amp: 1, halo: .42, sheen: .5, heather: .75, ball: 25 },
    alpacaS: { name: 'Baby alpaca sport', w: 'Sport', m: 330, ply: 3, twist: 2, amp: .7, halo: .5, sheen: 1, heather: .25, ball: 50 },
    merinoDK: { name: 'Merino DK', w: 'DK', m: 230, ply: 4, twist: 3, amp: 1, halo: .1, sheen: .9, heather: .1, ball: 50 },
    cashmere: { name: 'Cashmere DK', w: 'DK', m: 220, ply: 4, twist: 2, amp: .55, halo: .55, sheen: 1.1, heather: .2, ball: 25 },
    cotton: { name: 'Cotton DK', w: 'DK', m: 210, ply: 5, twist: 3, amp: 1.15, halo: 0, sheen: .35, heather: 0, ball: 50, plant: 1 },
    linen: { name: 'Linen blend DK', w: 'DK', m: 260, ply: 3, twist: 2, amp: .9, lump: .35, halo: .04, sheen: .3, heather: .55, ball: 50, plant: 1 },
    silk: { name: 'Silk DK', w: 'DK', m: 240, ply: 2, twist: 3, amp: .8, halo: 0, sheen: 2, heather: .15, ball: 50, plant: 1 },
    worsted: { name: 'Wool worsted', w: 'Worsted', m: 200, ply: 4, twist: 2, amp: 1, halo: .24, sheen: .6, heather: .2, ball: 100 },
    lopi: { name: 'Icelandic unspun-style', w: 'Worsted', m: 200, ply: 1, twist: 1, amp: .4, lump: .25, halo: .75, sheen: .5, heather: .6, ball: 50 },
    tweed: { name: 'Donegal tweed aran', w: 'Aran', m: 170, ply: 2, twist: 2, amp: .9, lump: .25, halo: .35, sheen: .4, heather: .6, tweed: 1, ball: 50 },
    handdyed: { name: 'Hand-dyed merino', w: 'Worsted', m: 200, ply: 3, twist: 3, amp: 1, halo: .1, sheen: 1, heather: .2, vary: .85, ball: 100 },
    chunky: { name: 'Chunky wool', w: 'Chunky', m: 100, ply: 3, twist: 2, amp: 1, halo: .3, sheen: .6, heather: .25, ball: 100 },
    roving: { name: 'Bulky roving', w: 'Bulky', m: 65, ply: 1, twist: 1, amp: .35, lump: .3, halo: .6, sheen: .7, heather: .3, ball: 100 },
    boucle: { name: 'Bouclé', w: 'Aran', m: 160, ply: 2, twist: 1, amp: .5, lump: 1, halo: .45, sheen: .6, heather: .1, ball: 50 },
    mohair: { name: 'Mohair silk lace', w: 'Lace', m: 840, ply: 1, twist: 2, amp: .5, halo: 1.5, sheen: 1.5, heather: .1, ball: 25, thin: 1 },
    alpacaL: { name: 'Brushed alpaca lace', w: 'Lace', m: 600, ply: 1, twist: 1, amp: .4, halo: 1.2, sheen: 1, heather: .2, ball: 25, thin: 1 },
    merinoL: { name: 'Merino lace', w: 'Lace', m: 800, ply: 2, twist: 3, amp: 1, halo: .08, sheen: .9, heather: .1, ball: 50, thin: 1 }
  };
  for (const k in Y) Y[k].id = k;
  const COLORS = [['Oatmeal', '#d8ccb4'], ['Cream', '#efe7d6'], ['Natural gray', '#a39c92'], ['Charcoal', '#3b3a3c'], ['Bark', '#5b4030'], ['Camel', '#b78a55'], ['Mustard', '#c58d1f'], ['Marigold', '#df8a24'], ['Rust', '#a8482a'], ['Brick', '#8b2f28'], ['Poppy', '#c93a2c'], ['Cherry', '#b0202b'], ['Rose', '#c9808a'], ['Petal', '#e3bdb9'], ['Plum', '#5e2c49'], ['Heather', '#8c7698'], ['Fjord', '#3c5a78'], ['Navy', '#1f2b46'], ['Ice', '#b6cbd4'], ['Teal', '#1f6468'], ['Lichen', '#a3a77a'], ['Moss', '#5f6b35'], ['Pine', '#26463a'], ['Sage', '#8fa08a'], ['Ink', '#17181c']];
  const T = [[840, 31, 3], [600, 29, 3], [400, 27, 3.25], [330, 24.5, 3.75], [230, 22, 4], [200, 19, 5], [170, 17.5, 5], [130, 15.5, 6], [100, 13, 7], [65, 10, 9], [40, 7.5, 12]];
  const N = [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8, 9, 10, 12, 15], US = { 2: '0', 2.25: '1', 2.5: '1½', 2.75: '2', 3: '2½', 3.25: '3', 3.5: '4', 3.75: '5', 4: '6', 4.5: '7', 5: '8', 5.5: '9', 6: '10', 6.5: '10½', 7: '10¾', 8: '11', 9: '13', 10: '15', 12: '17', 15: '19' };
  const near = x => N.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
  function gauge(strands, tension = 0, own) { // tension −1 dense … 1 airy
    const m = 1 / strands.reduce((s, x) => s + 1 / Y[x.yarn].m, 0), l = Math.log(m); let i = 0; while (i < T.length - 2 && m < T[i + 1][0]) i++;
    const f = Math.max(0, Math.min(1, (l - Math.log(T[i][0])) / (Math.log(T[i + 1][0]) - Math.log(T[i][0])))), k = 1 - tension * .13, st = (T[i][1] + (T[i + 1][1] - T[i][1]) * f) * k, nd = near((T[i][2] + (T[i + 1][2] - T[i][2]) * f) * (1 + tension * .16));
    const sts = own && own.sts ? own.sts : Math.round(st * 2) / 2, rows = own && own.rows ? own.rows : Math.round(sts * 1.37 * 2) / 2, small = N[Math.max(0, N.indexOf(nd) - 2)];
    const names = [[700, 'lace'], [380, 'fingering'], [290, 'sport'], [215, 'DK'], [185, 'worsted'], [140, 'aran'], [85, 'chunky'], [0, 'bulky']];
    return { sts, rows, needle: nd, small, us: US[nd], usSmall: US[small], m, name: names.find(n => m >= n[0])[1] };
  }

  // ---- colorwork. Rows are listed top first, as you would look at them. Digits are color slots: 0 main, 1–4 contrast.
  const M = {
    lice: { name: 'Lice', rows: ['0000', '0100', '0000', '0001'] },
    peerie: { name: 'Peerie waves', rows: ['1000', '0101', '0010'] },
    zig: { name: 'Zigzag', rows: ['10001000', '01010101', '00100010'] },
    bold: { name: 'Bold zigzag', rows: ['110000100001', '100001110000', '000011111000', '000111111100', '001111011110', '011110001111', '111100000111', '111000000011'] },
    checks: { name: 'Checks', rows: ['1100', '1100', '0011', '0011'] },
    hounds: { name: 'Houndstooth', rows: ['1000', '1110', '0111', '0100'] },
    hearts: { name: 'Hearts', rows: ['00000000', '01101100', '11111110', '11111110', '01111100', '00111000', '00010000', '00000000'] },
    snow: { name: 'Snowflakes', rows: ['0000000000000000', '0000100100100000', '0010011111001000', '0001001110010000', '0100100100100100', '0110010101001100', '0011001110011000', '0111111111111100', '0011001110011000', '0110010101001100', '0100100100100100', '0001001110010000', '0010011111001000', '0000100100100000', '0000000000000000'].map(r => r.slice(0, 16)) },
    star: { name: 'Eight-point stars', rows: ['0000000000000000', '0001000000010000', '0001100000110000', '0001110001110000', '0001111011110000', '0111101010111100', '0011110101111000', '0001111011110000', '0000010101000000', '0001111011110000', '0011110101111000', '0111101010111100', '0001111011110000', '0001110001110000', '0001100000110000', '0001000000010000'] },
    trees: { name: 'Fir trees', rows: ['000100000000', '000100000000', '001110000000', '001110000000', '011111000000', '001110000000', '011111000000', '111111100000', '000100000000', '000100000000', '000000000000'] },
    diamond: { name: 'Diamonds', rows: ['00010000', '00121000', '01202100', '12000210', '01202100', '00121000', '00010000', '00000000'] },
    birds: { name: 'Little birds', rows: ['000000000000', '001100000000', '011110000010', '001111111110', '000111111100', '000011111000', '000001000000', '000011100000', '000000000000'] }
  };
  for (const k in M) { M[k].id = k; M[k].w = M[k].rows[0].length; M[k].h = M[k].rows.length }
  // Round yokes: three bands on 8, 6 and 4 stitch repeats with decreases between them.
  const YK = {
    none: { name: 'Plain' },
    icelandic: { name: 'Icelandic leaves', a: ['20000000', '22000002', '02200022', '00220220', '10022200', '11002001', '01100011', '30110110', '33011100', '03301003', '00330033', '00033300', '10003000', '01000001', '00100010', '00010100', '00001000'].map(r => r), b: ['200000', '220002', '022022', '102201', '110011', '011110', '301103', '330033', '033330', '003300'], c: ['1000', '1101', '0111', '2020', '0202'] },
    fairisle: { name: 'Fair Isle bands', a: ['11111111', '22222222', '20002000', '02020202', '00200020', '33333333', '10001000', '11011101', '01110111', '00100010', '33333333', '20202020', '22222222'], b: ['111111', '222222', '020020', '202202', '222222', '333333', '100100', '010010', '333333'], c: ['1111', '2020', '0202', '3333', '1010'] },
    nordic: { name: 'Nordic stars', a: ['10101010', '01010101', '00000000', '00010000', '10010010', '01010100', '00111000', '11101110', '00111000', '01010100', '10010010', '00010000', '00000000', '01010101', '10101010'], b: ['101010', '000000', '001000', '011100', '110110', '011100', '001000', '000000', '101010'], c: ['1010', '0000', '0100', '1110', '0100'] },
    petals: { name: 'Petals', a: ['00010000', '00111000', '00121000', '01121100', '01222100', '11222110', '11232110', '12232210', '12333210', '12232210', '01222100', '00121000', '00010000', '00010000', '01010100', '00111000', '00010000'], b: ['001000', '011100', '012100', '122210', '123210', '122210', '011100', '001000', '011100', '001000'], c: ['0100', '1110', '1210', '0100', '0100'] },
    ombre: { name: 'Snowfall fade', a: ['11101110', '10111011', '01010101', '10101010', '00010001', '01000100', '00000000', '00100000', '00000000', '00000010', '00000000'], b: ['222222', '222122', '122222', '221221', '121212', '112112', '111111', '111111'], c: ['3333', '3233', '2323', '2222', '2222'] }
  };
  const STRIPES = { none: { name: 'None' }, breton: { name: 'Breton', s: [[0, 6], [1, 2]] }, even: { name: 'Even', s: [[0, 6], [1, 6]] }, wide: { name: 'Wide', s: [[0, 16], [1, 16]] }, fine: { name: 'Two-row', s: [[0, 2], [1, 2]] }, college: { name: 'College', s: [[0, 22], [1, 6], [2, 6], [1, 6]] }, sunset: { name: 'Five-color', s: [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8]] }, block: { name: 'Color block', block: 1 } };
  G.Yarns = { Y, COLORS, gauge, M, YK, STRIPES, US };
})(typeof self !== 'undefined' ? self : globalThis);
