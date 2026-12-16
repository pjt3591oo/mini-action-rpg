'use strict';
// 도트 그래픽: 전부 코드로 생성한다
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const INK = '#12101f';

class Px {
  constructor(w, h) { this.c = mk(w, h); this.g = this.c.getContext('2d', { willReadFrequently: true }); this.w = w; this.h = h; }
  p(x, y, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), 1, 1); return this; }
  r(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), w, h); return this; }
  ball(cx, cy, rx, ry, ramp, flat = 0) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry;
      if (nx * nx + ny * ny > 1) continue;
      const l = .52 - nx * .28 - ny * .42 + (BAYER[y & 3][x & 3] - .5) * (flat ? 0 : .22);
      this.p(x, y, ramp[clamp(Math.floor(l * ramp.length), 0, ramp.length - 1)]);
    }
    return this;
  }
  poly(pts, c) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      let ins = false; const X = x + .5, Y = y + .5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) ins = !ins;
      }
      if (ins) this.p(x, y, typeof c === 'function' ? c(x, y) : c);
    }
    return this;
  }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.r(x0 + (x1 - x0) * i / n - (w - 1) / 2, y0 + (y1 - y0) * i / n - (w - 1) / 2, w, w, c);
    return this;
  }
  // 왼쪽 절반을 오른쪽으로 뒤집어 복사
  mirror() {
    const h = this.w >> 1, half = mk(h, this.h); half.getContext('2d').drawImage(this.c, 0, 0);
    this.g.clearRect(h, 0, this.w - h, this.h);
    this.g.save(); this.g.translate(this.w, 0); this.g.scale(-1, 1); this.g.drawImage(half, 0, 0); this.g.restore(); return this;
  }
  out(col = INK) {
    const d = this.g.getImageData(0, 0, this.w, this.h).data, a = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && d[(y * this.w + x) * 4 + 3] > 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) this.p(x, y, col);
    return this;
  }
}
function ascii(rows, pal) {
  const w = Math.max(...rows.map(r => r.length)), p = new Px(w, rows.length);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) p.p(x, y, pal[ch]); }));
  return p.c;
}
const _tint = new WeakMap();
function tint(src, col) {
  let m = _tint.get(src); if (!m) _tint.set(src, m = {});
  if (!m[col]) {
    const c = mk(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); m[col] = c;
  }
  return m[col];
}

// ── 인물 ──
const BODY = {
  down: ['....kkkk', '...klccck', '..klcccCCk', '..kcssssCk', '..ksssssSk', '..ksessesk', '..kCssssCk', '...krrrrk', '..klcrccCk', '.klccccccCk', '.kscccccCsk', '.kkcccccCkk', '..kccccCCk', '..kCCCCCCk'],
  up: ['....kkkk', '...klccck', '..klcccCCk', '..kccccCCk', '..kccccCCk', '..kccccCCk', '..kCcccCCk', '...krrrrk', '..klccrcCk', '.klcccrccCk', '.kscccccCsk', '.kkcccccCkk', '..kccccCCk', '..kCCCCCCk'],
  side: ['....kkkk', '...klccck', '..klccccck', '..kcccsssk', '..kccssssk', '..kccssesk', '..kCcssssk', '...krrrrk', '..rrccccck', '.r.kcccccck', '...kcccsCk', '...kcccCCk', '...kccccCk', '...kCCCCCk'],
};
const LEGS = {
  down: [['..kbbkkbbk', '...kk..kk'], ['..kbbkkkk', '...kk'], ['..kbbkkbbk', '...kk..kk'], ['...kkkbbk', '......kk']],
  side: [['...kbbkbbk', '....kk.kk'], ['..kbbk.kbbk', '...kk...kk'], ['...kbbkbbk', '....kk.kk'], ['....kbbbk', '.....kkk']],
};
function person(pal, extra) {
  const P = Object.assign({ k: INK, s: '#f0c7a0', S: '#cf9a78', e: '#1d1830', b: '#4a3550' }, pal), o = {};
  for (const d of ['down', 'up', 'side']) o[d] = LEGS[d === 'side' ? 'side' : 'down'].map((lg, i) => {
    const c = ascii(BODY[d].concat(lg).map(r => r.padEnd(12, '.')), P), p = new Px(16, 22), bob = i & 1;
    p.g.drawImage(c, 0, 14, 12, 2, 2, 20, 12, 2);
    p.g.drawImage(c, 0, 0, 12, 14, 2, 6 + bob, 12, 14);
    if (extra) extra(p, d, 6 + bob);
    return p.c;
  });
  return o;
}

const ART = { eyes: {} };
function buildArt() {
  ART.hero = person({ c: '#4d6fa8', C: '#34497c', l: '#7fa4d4', r: '#e0603f' });
  // 직업마다 다른 옷
  ART.heroes = {
    watch: person({ c: '#5f7590', C: '#41536c', l: '#94aac4', r: '#d8a04a' }, (p, d, y) => { p.r(3, y + 8, 2, 2, '#c8d2e2').r(11, y + 8, 2, 2, '#98a6bc'); }),
    runner: person({ c: '#5f8f5a', C: '#416a44', l: '#93c07e', r: '#f0d060' }, (p, d, y) => { if (d === 'side') p.r(1, y + 8, 4, 1, '#f0d060').r(0, y + 9, 3, 1, '#c8a840'); else p.r(d === 'up' ? 7 : 4, y + 8, 2, 4, '#f0d060'); }),
    stoker: person({ c: '#a8503c', C: '#7a3630', l: '#d88058', r: '#4a3040' }, (p, d, y) => { if (d !== 'up') p.r(d === 'side' ? 7 : 6, y + 10, 4, 4, '#5a3a34').r(d === 'side' ? 7 : 6, y + 10, 4, 1, '#ffb04a'); }),
    wall: person({ c: '#cfd6e2', C: '#97a2b8', l: '#ffffff', r: '#4a6aa0' }, (p, d, y) => { p.r(3, y + 8, 2, 3, '#e8b84a').r(11, y + 8, 2, 3, '#b8862a'); if (d !== 'up') p.r(d === 'side' ? 8 : 7, y + 9, 2, 5, '#4a6aa0'); }),
    torch: person({ c: '#8a3440', C: '#5e2234', l: '#c85a50', r: '#ffb04a' }, (p, d, y) => { p.r(6, y - 1, 1, 1, '#ff8a3a').r(8, y - 2, 1, 2, '#ffc85a').r(10, y - 1, 1, 1, '#ff8a3a').r(3, y + 8, 2, 2, '#e8b84a').r(11, y + 8, 2, 2, '#a8702a'); }),
    shadow: person({ c: '#2f4a58', C: '#1f3240', l: '#4f7484', r: '#8ff0dc' }, (p, d, y) => { if (d === 'down') p.r(5, y + 6, 6, 1, '#1f3240'); if (d === 'side') p.r(7, y + 6, 4, 1, '#1f3240').r(1, y + 8, 4, 1, '#8ff0dc').r(0, y + 9, 2, 1, '#5ab8a8'); }),
    dancer: person({ c: '#e8c8d8', C: '#b88aa8', l: '#ffffff', r: '#e0508a' }, (p, d, y) => { p.r(4, y + 12, 8, 1, '#e0508a'); if (d === 'side') p.r(1, y + 11, 3, 1, '#e0508a').r(0, y + 12, 2, 1, '#a83a68'); else p.r(11, y + 12, 2, 2, '#e0508a'); }),
    star: person({ c: '#333c80', C: '#222858', l: '#5a68b8', r: '#ffd86a' }, (p, d, y) => { p.p(5, y + 11, '#ffe9a0').p(9, y + 12, '#ffe9a0').p(8, y + 9, '#fff6d8').r(7, y - 2, 2, 2, '#ffd86a'); }),
    soul: person({ c: '#4a8a8c', C: '#2f6068', l: '#8fd0c4', r: '#e8fff8' }, (p, d, y) => { p.p(5, y + 10, '#c8fff0').p(10, y + 12, '#c8fff0').r(5, y + 13, 6, 1, '#8ff0dc'); }),
  };
  ART.shade = person({ c: '#2b2244', C: '#1b1530', l: '#4a3a70', r: '#7a2f5c', s: '#120e20', S: '#120e20', e: '#ff5a6a', b: '#1b1530' });
  ART.master = person({ c: '#d8cfe0', C: '#9a8db4', l: '#ffffff', r: '#8a3f5a', s: '#e0b898', S: '#b98a74', e: '#2a1d3a', b: '#4d4066' }, (p, d, y) => {
    if (d === 'down') p.r(6, y + 6, 4, 3, '#eee9f2').p(7, y + 9, '#eee9f2').p(8, y + 9, '#cfc6da');
    if (d === 'side') p.r(8, y + 6, 3, 3, '#eee9f2').p(9, y + 9, '#cfc6da');
  });
  ART.npc = {
    moran: person({ c: '#d9d4dd', C: '#b4adbe', l: '#ffffff', r: '#a5527a' }, (p, d, y) => { p.r(6, y - 1, 4, 2, '#e8e4ea').r(7, y - 2, 2, 1, INK).r(5, y + 9, 6, 4, '#8a5a8f').r(5, y + 12, 6, 1, '#6a4372'); }),
    soedol: person({ c: '#5b3b32', C: '#412822', l: '#7b5446', r: '#412822' }, (p, d, y) => { if (d !== 'up') p.r(6, y + 6, 4, 3, '#5b3b32').r(6, y + 9, 4, 1, '#412822'); p.r(5, y + 10, 6, 4, '#a8794c').r(5, y + 10, 6, 1, '#c99a66'); }),
    dambi: person({ c: '#c98a3c', C: '#9a6428', l: '#eeb768', r: '#3f7a68' }, (p, d, y) => { p.r(2, y + 2, 12, 1, '#7a4a22').r(5, y - 1, 6, 3, '#9a6428').r(5, y + 1, 6, 1, '#3f7a68'); }),
    bori: person({ c: '#6fae6a', C: '#4b8550', l: '#9ad48a', r: '#f0d060' }),
    seoyeon: person({ c: '#3b3350', C: '#282238', l: '#5a4f78', r: '#d8d0b8' }, (p, d, y) => {
      p.r(5, y + 8, 6, 6, '#5d7f9e').r(5, y + 8, 1, 6, '#7fa4c0');
      if (d === 'down') p.r(5, y + 5, 2, 2, '#b9d9ea').r(9, y + 5, 2, 2, '#b9d9ea').p(6, y + 5, '#1d1830').p(9, y + 5, '#1d1830');
    }),
  };
  const fur = ['#1b1728', '#2c2640', '#413a5a'];
  ART.cat = new Px(15, 13).ball(6, 8, 4.5, 3.5, fur).ball(9.5, 5, 3, 3, fur).p(7, 2, fur[1]).p(11, 2, fur[1]).line(1, 8, 1, 4, fur[1]).p(8, 5, '#ffd84a').p(10, 5, '#ffd84a').out().c;
  ART.eyes.cat = [[8, 5], [10, 5]];

  // ── 적 (두 프레임) ──
  const two = f => [f(0), f(1)];
  ART.soot = two(i => {
    const p = new Px(18, 16), y = i ? 10 : 9;
    p.ball(9, y, i ? 7 : 6, i ? 4.5 : 5.5, ['#171228', '#2a2246', '#443a6a', '#6a5c98']);
    p.line(8, y - 6, 9, y - 8 + i, '#2a2246').line(11, y - 5, 13, y - 7 + i, '#2a2246');
    return p.p(6, y - 1, '#ffcf5a').p(6, y, '#ff9a3a').p(11, y - 1, '#ffcf5a').p(11, y, '#ff9a3a').out().c;
  });
  ART.eyes.soot = [[6, 9], [11, 9]];
  ART.moth = two(i => {
    const p = new Px(20, 16), w = ['#5a4660', '#8a6d84', '#c4a5a8', '#ecd8c4'];
    p.ball(5, i ? 10 : 6, 4.5, i ? 3 : 4.5, w).ball(6, i ? 12 : 11, 2.6, 2.4, w).p(4, i ? 10 : 6, '#e0603f').p(5, i ? 10 : 6, '#2a1d2a').mirror();
    p.r(9, 5, 2, 8, '#463650').line(8, 3, 6, 1, '#8a6d84').line(11, 3, 13, 1, '#8a6d84').p(9, 5, '#ff6a5a').p(10, 5, '#ff6a5a');
    return p.out().c;
  });
  ART.eyes.moth = [[9, 5], [10, 5]];
  ART.rooter = two(i => {
    const p = new Px(22, 24);
    p.line(4, 22, 9, 16, '#5b4030', 2).line(18, 22, 13, 16, '#4a3326', 2).r(8, 12, 6, 10, '#6b4c38').r(8, 12, 2, 10, '#8a6548');
    p.ball(11, 9 - i, 7, 6 + i, ['#2f4a34', '#47703f', '#6f9a4a', '#a8c860']).ball(11, 10, 3.5, 2 + i * 1.4, ['#1a1020', '#2a1428'], 1);
    return p.p(6, 7, '#ffe070').p(16, 7, '#ffe070').line(11, 3, 13, 1, '#6f9a4a').out().c;
  });
  ART.nest = two(i => new Px(24, 20).ball(12, 12, 9 + i * .6, 7 + i * .5, ['#14122c', '#241d46', '#382c64', '#584690']).r(3, 14, 3, 5, '#241d46').r(18, 14, 3, 5, '#241d46').r(7, 3 + i, 2, 6, '#382c64').r(15, 2 + i, 2, 7, '#382c64').r(11, 1 + i, 2, 5, '#584690').out().c);
  ART.eyes.nest = [[8, 10], [12, 12], [15, 9]];
  ART.eyes.rooter = [[6, 7], [16, 7]];
  ART.book = two(i => {
    const p = new Px(22, 16), d = i ? 3 : 0;
    p.poly([[1, 4 + d], [11, 6], [11, 14], [1, 11 + d]], '#7a3348').poly([[2, 3 + d], [11, 5], [11, 12], [2, 9 + d]], (x, y) => (y + (x >> 2)) % 3 ? '#e8dcc0' : '#b9a98c').mirror();
    return p.r(10, 5, 2, 9, '#5a2438').ball(11, 7, 3, 2.4, ['#f4f0e4', '#ffffff'], 1).r(10, 6, 2, 3, '#b02848').out().c;
  });
  ART.eyes.book = [[10, 7], [11, 7]];
  ART.wraith = two(i => {
    const p = new Px(22, 26), R = ['#0e1226', '#182246', '#28386c', '#4a62a0'];
    p.poly([[5, 8], [11, 4], [17, 8], [19, 20], [16, 23 - i * 2], [13, 20], [11, 24 - i], [8, 20], [5, 23 - i], [3, 19]], (x, y) => R[clamp(Math.floor((1 - x / 22) * 3 + BAYER[y & 3][x & 3] - .3), 0, 3)]);
    p.ball(11, 7, 5, 5, R).ball(11, 8, 3.2, 3, ['#05060e', '#0a0c18'], 1).p(9, 8, '#8fe8ff').p(13, 8, '#8fe8ff');
    return p.line(3, 13 + i, 1, 16, R[2]).line(19, 13 + i, 20, 16, R[1]).out('#05060e').c;
  });
  ART.eyes.wraith = [[9, 8], [13, 8]];
  ART.knight = two(i => {
    const p = new Px(26, 26), R = ['#3a4a6a', '#5a7096', '#8aa4c4', '#d0e4f4'];
    p.r(8, 20 + i, 3, 4 - i, '#3a4a6a').r(14, 20, 3, 4, '#3a4a6a').ball(13, 15, 6, 6.5, R).ball(13, 7, 5, 5, R).r(10, 7, 7, 2, '#0a0e1a').line(13, 2, 16, 1, '#9adfff').p(12, 7, '#9adfff').p(15, 7, '#9adfff');
    p.ball(20, 14 + i, 4, 6, ['#2a3a5a', '#4a6a94', '#b0d4ec']).r(19, 10 + i, 2, 9, '#d0e4f4');
    return p.line(4, 20, 4, 6 + i, '#c4d4e4').p(4, 5 + i, '#ffffff').out().c;
  });
  ART.eyes.knight = [[12, 7], [15, 7]];
  ART.imp = two(i => {
    const p = new Px(20, 20), R = ['#7a2a5a', '#b8447a', '#f07a8a', '#ffd0a0'];
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + k * TAU / 5 + i * .3;
      p.poly([[10 + Math.cos(a) * 8.5, 10 + Math.sin(a) * 8.5], [10 + Math.cos(a + 1) * 4.5, 10 + Math.sin(a + 1) * 4.5], [10 + Math.cos(a - 1) * 4.5, 10 + Math.sin(a - 1) * 4.5]], k < 2 ? R[2] : R[1]);
    }
    return p.ball(10, 10, 5, 5, R).r(7, 9, 2, 2, '#2a0a20').r(11, 9, 2, 2, '#2a0a20').r(9, 12, 2, 1, '#2a0a20').out('#2a0a20').c;
  });
  ART.eyes.imp = [[7, 9], [12, 9]];
  ART.bellman = two(i => {
    const p = new Px(34, 36), R = ['#4a3420', '#7a5a30', '#b88c48', '#f0cc7c'];
    p.r(9, 30 + i, 5, 5 - i, '#33263a').r(20, 30, 5, 5, '#33263a');
    p.poly([[9, 10], [25, 10], [30, 30], [4, 30]], (x, y) => R[clamp(Math.floor((1 - x / 34) * 3.4 + BAYER[y & 3][x & 3] - .4), 0, 3)]);
    p.ball(17, 10, 8, 6, R).r(3, 28, 28, 3, '#b88c48').r(3, 28, 28, 1, '#f0cc7c').r(10, 14, 14, 8, '#1a1220').r(12, 16, 3, 3, '#ff9a4a').r(19, 16, 3, 3, '#ff9a4a').r(15, 2, 4, 4, '#7a5a30');
    return p.line(5, 18, 2, 24 + i, '#33263a', 3).line(29, 18, 31, 24, '#33263a', 3).out().c;
  });
  ART.eyes.bellman = [[13, 17], [20, 17]];

  // ── 보스 ──
  ART.thorn = two(i => {
    const p = new Px(76, 72), B = ['#2a1a26', '#452a34', '#6a4340', '#94684e'], L = ['#1c3430', '#2c5540', '#4a7c4a', '#86ac58'];
    for (let k = 0; k < 4; k++) { const sx = 22 - k * 4, sy = 60 - k * 5; p.line(34, 52, sx, sy + i, B[1], 5).line(sx, sy + i, sx - 5, 68 - k * 3, B[k & 1 ? 2 : 1], 3); }
    p.ball(38, 46, 17, 19, B).ball(24, 26, 13, 11 + i, L).ball(38, 18, 14, 13, L).ball(13, 34 + i, 7, 6, L);
    [[12, 24], [20, 12], [30, 7], [8, 33], [26, 38]].forEach(([x, y]) => p.line(x, y, x - 4, y - 5, '#d8c49a').p(x - 4, y - 5, '#ffffff'));
    [[22, 24], [31, 12], [16, 33]].forEach(([x, y]) => p.ball(x, y, 3, 3, ['#8a2848', '#d04a68', '#ff9aa0']));
    p.mirror().ball(38, 38, 11, 9, ['#0c0814', '#170e20'], 1);
    [[32, 36], [43, 36]].forEach(([x, y]) => p.r(x, y, 3, 3, '#ffcf5a'));
    for (let k = 0; k < 6; k++) p.r(31 + k * 3, 43, 1, 2 + (k + i) % 2 * 2, '#d8c49a');
    return p.out().c;
  });
  ART.eyes.thorn = [[32, 36], [33, 37], [34, 37], [43, 37], [44, 37], [45, 36], [33, 38], [44, 38]];
  ART.libr = two(i => {
    const p = new Px(52, 56), R = ['#161430', '#252250', '#3c3a7c', '#6866b4'];
    p.poly([[26, 14], [12, 24], [6, 46], [10, 52 - i * 2], [15, 46], [20, 54 - i], [26, 48]], (x, y) => R[clamp(Math.floor(x / 26 * 2.4 + BAYER[y & 3][x & 3] - .2), 0, 3)]);
    p.poly([[12, 24], [2, 34 + i], [5, 38 + i], [16, 30]], R[2]).r(1, 35 + i, 4, 4, '#e8e4f0');
    p.ball(26, 13, 9, 9, ['#8a84a4', '#c8c2d8', '#f4f0f8'], 1).r(25, 22, 1, 28, '#c9a24a').r(17, 25, 6, 1, '#c9a24a').r(14, 34, 9, 1, '#c9a24a').line(17, 8, 12, 2, R[2], 2).line(21, 4, 19, 1, R[2], 2);
    p.mirror().r(19, 10, 14, 5, '#1a1030').line(22, 18, 30, 18, '#5a5070');
    [22, 23, 28, 29].forEach(x => p.p(x, 12, '#9adfff'));
    return p.out('#090818').c;
  });
  ART.eyes.libr = [[22, 12], [23, 12], [28, 12], [29, 12]];

  // ── 사물 ──
  ART.lamp = [0, 1].map(on => {
    const p = new Px(16, 36);
    p.r(6, 32, 5, 3, '#3a3850').r(7, 14, 2, 19, '#5a5674').r(7, 14, 1, 19, '#7d799a').r(4, 30, 8, 2, '#4a4662').poly([[8, 1], [13, 5], [3, 5]], '#5a5674');
    p.r(4, 5, 8, 8, on ? '#ffd27a' : '#2a2a44').r(5, 6, 6, 6, on ? '#fff0c0' : '#34365a').r(4, 5, 1, 8, '#5a5674').r(11, 5, 1, 8, '#5a5674').r(3, 13, 10, 1, '#7d799a');
    if (on) p.r(7, 8, 2, 4, '#ff9a3a'); else p.p(6, 7, '#5a5f8a').p(6, 8, '#5a5f8a');
    return p.out().c;
  });
  ART.chest = [0, 1].map(o => {
    const p = new Px(18, 16);
    p.r(2, 7, 14, 8, '#7a4c30').r(2, 7, 14, 1, '#a87048').r(2, 11, 14, 1, '#5a3422').r(3, 7, 2, 8, '#c9a24a').r(13, 7, 2, 8, '#c9a24a');
    if (o) p.r(2, 2, 14, 3, '#5a3422').r(2, 5, 14, 3, '#1a1020');
    else p.r(2, 3, 14, 5, '#94603c').r(2, 3, 14, 1, '#c08858').r(3, 3, 2, 5, '#e8c46a').r(13, 3, 2, 5, '#e8c46a').r(8, 7, 2, 3, '#ffe9a0');
    return p.out().c;
  });
  const tree = (s, R) => {
    const r = mulberry(s), p = new Px(44, 56);
    p.r(19, 36, 6, 17, '#4a3440').r(19, 36, 2, 17, '#6a4c50').line(18, 53, 14, 54, '#4a3440', 2).line(25, 53, 29, 54, '#4a3440', 2);
    for (let k = 0; k < 9; k++) p.ball(22 + (r() - .5) * 16, 32 - k * 2.4, 13 - k * .9, 9 - k * .5, R);
    const d = p.g.getImageData(0, 0, 44, 56).data;
    for (let k = 0; k < 40; k++) { const x = 8 + r() * 28 | 0, y = 4 + r() * 32 | 0; if (d[(y * 44 + x) * 4 + 3]) p.p(x, y, R[3]); }
    return p.out('#0f1a22').c;
  };
  const G1 = ['#1d3a3c', '#2a544a', '#3f7456', '#68985e'], G2 = ['#1e3344', '#2a4c5a', '#3e6c6c', '#6a9a84'], G3 = ['#3a2a44', '#5a3c54', '#8a5660', '#c08470'];
  ART.tree = [tree(1, G1), tree(2, G1), tree(3, G2), tree(4, G2), tree(5, G3)];
  ART.bush = [G1, G2].map((R, i) => {
    const p = new Px(22, 18); p.ball(7, 11, 6, 5, R).ball(14, 10, 6.5, 6, R).ball(10, 7, 5, 5, R);
    if (i) p.p(8, 8, '#f08a9a').p(14, 11, '#f08a9a').p(12, 6, '#f08a9a');
    return p.out('#0f1a22').c;
  });
  ART.rock = new Px(20, 16).ball(10, 9, 8, 5.5, ['#3a3a54', '#56587a', '#7c80a0', '#acb0c8']).out().c;
  ART.shroom = [0, 1].map(i => {
    const A = i ? ['#2a7a8a', '#5ac8c8', '#c0fff0'] : ['#6a3a8a', '#a868d0', '#f0c0ff'];
    return new Px(14, 14).r(4, 8, 2, 5, '#d8d4c4').r(9, 10, 1, 3, '#d8d4c4').ball(5.5, 6, 4, 3, A).ball(10, 9, 2.5, 2, A).out().c;
  });
  ART.pot = new Px(14, 16).ball(7, 9, 5.5, 5, ['#5a3a3a', '#8a5a48', '#b8805c', '#e0b080']).r(4, 2, 6, 2, '#b8805c').r(5, 4, 4, 1, '#5a3a3a').out().c;
  const bp = new Px(18, 16);
  [['#7a3348', 2, 12, 14], ['#3f6a7a', 3, 9, 12], ['#8a7a3c', 4, 6, 11], ['#5a4a7a', 3, 3, 10]].forEach(([c, x, y, w]) => bp.r(x, y, w, 3, c).r(x + w - 2, y + 1, 2, 1, '#e8dcc0'));
  ART.books = bp.out().c;
  ART.candle = new Px(12, 18).r(4, 7, 4, 9, '#e8dcc0').r(4, 7, 1, 9, '#ffffff').r(2, 15, 8, 2, '#7a6a4a').p(5, 6, '#5a4a3a').out().c;
  ART.pillar = new Px(20, 42).r(4, 6, 12, 31, '#7a7498').r(4, 6, 3, 31, '#aaa4c4').r(13, 6, 3, 31, '#565074').r(2, 36, 16, 4, '#8a84a8').r(2, 2, 16, 4, '#9a94b8').r(2, 2, 16, 1, '#c8c4dc').line(9, 14, 12, 22, '#565074').out().c;
  ART.ruin = new Px(20, 23).r(4, 8, 12, 12, '#7a7498').r(4, 8, 3, 12, '#aaa4c4').poly([[4, 8], [8, 4], [11, 7], [16, 3], [16, 9], [4, 9]], '#8a84a8').r(2, 18, 16, 3, '#8a84a8').out().c;
  ART.crystal = new Px(18, 22).poly([[5, 20], [2, 10], [6, 4], [9, 10], [8, 20]], '#7a8ae0').poly([[9, 20], [9, 8], [13, 1], [16, 9], [13, 20]], '#a8b8ff').line(12, 4, 11, 18, '#e8f0ff').line(5, 7, 5, 17, '#b8c4ff').out('#1a1a44').c;
  ART.note = new Px(14, 13).poly([[2, 2], [11, 1], [12, 10], [3, 11]], '#efe3c8').line(4, 4, 9, 4, '#8a7a5a').line(4, 6, 10, 6, '#8a7a5a').line(5, 8, 8, 8, '#8a7a5a').out().c;
  ART.brazier = new Px(20, 22).r(8, 12, 4, 7, '#4a4662').r(5, 18, 10, 3, '#5a5674').poly([[2, 6], [18, 6], [14, 13], [6, 13]], '#7d799a').r(2, 6, 16, 1, '#b4b0cc').out().c;
  ART.coin = new Px(8, 8).ball(4, 4, 3, 3, ['#a8702a', '#e8b84a', '#fff0a0']).out().c;
  ART.oild = new Px(8, 10).poly([[4, 1], [7, 6], [4, 9], [1, 6]], '#ffb04a').p(3, 5, '#fff0c0').p(3, 6, '#fff0c0').out('#5a2a10').c;
  ART.heart = new Px(10, 9).ball(3, 3, 2, 2, ['#c83a58', '#ff7a88']).ball(7, 3, 2, 2, ['#c83a58', '#ff7a88']).poly([[1, 3], [9, 3], [5, 8]], '#d84a64').out('#3a0a1a').c;
  ART.shardi = new Px(10, 12).poly([[5, 1], [9, 6], [5, 11], [1, 6]], '#b8c8ff').line(4, 4, 4, 7, '#ffffff').out('#1a1a44').c;
  const gate = (a, b, hi) => {
    const p = new Px(20, 26), r = mulberry(7);
    for (let k = 0; k < 9; k++) p.line(2 + r() * 15, 24, 2 + r() * 15, 3 + r() * 9, k & 1 ? a : b, 2);
    for (let k = 0; k < 9; k++) p.p(3 + r() * 14, 5 + r() * 17, hi);
    return p.out().c;
  };
  ART.gate = { forest: gate('#5a3a44', '#7a5048', '#e8d0a0'), library: gate('#5a8ac0', '#9ac8ec', '#ffffff'), spire: gate('#5a3a8a', '#9a6ad0', '#ffe0ff') };

  // ── 마을 ──
  const house = (W, roof, w = 66) => {
    const p = new Px(w, 64), c = w / 2;
    p.r(6, 30, w - 12, 31, W[1]).r(6, 30, 3, 31, W[2]).r(w - 9, 30, 3, 31, W[0]);
    for (let y = 34; y < 60; y += 6) for (let x = 8; x < w - 14; x += 9) p.r(x + (y % 12 ? 4 : 0), y, 5, 1, W[0]);
    p.r(6, 30, w - 12, 2, '#3a2834').r(c - 6, 44, 12, 17, '#3a2834').r(c - 5, 45, 10, 16, '#7a5038').r(c - 5, 45, 1, 16, '#a87850').p(c + 3, 53, '#ffd27a');
    [12, w - 22].forEach(x => p.r(x, 40, 10, 10, '#3a2834').r(x + 1, 41, 8, 8, '#ffcf7a').r(x + 4, 41, 1, 8, '#7a5038').r(x + 1, 44, 8, 1, '#7a5038'));
    p.poly([[12, 6], [w - 12, 6], [w - 1, 32], [1, 32]], (x, y) => { const row = (y - 6) % 5; return row === 4 || (x + ((y - 6) / 5 | 0) * 4) % 8 === 0 ? roof[0] : row === 0 ? roof[2] : roof[1]; });
    p.r(12, 4, w - 24, 2, roof[2]).r(w - 22, 1, 7, 9, '#56506e').r(w - 23, 1, 9, 2, '#7d799a');
    return p.out().c;
  };
  ART.house = [
    house(['#8a7a78', '#b4a094', '#d8c8b4'], ['#5a2c44', '#8a4250', '#b8625c']),
    house(['#5a5468', '#7c748a', '#a49cb0'], ['#26344c', '#3a5070', '#5a7898'], 74),
    house(['#8a7058', '#b8946c', '#e0c090'], ['#2c4a44', '#44705a', '#6a9a70']),
    house(['#80708a', '#a894ac', '#d0c0d0'], ['#4a3a6a', '#6a5490', '#9478b4']),
  ];
  const S3 = ['#3a3850', '#565474', '#7d799a', '#aaa6c4'];
  ART.great = new Px(60, 92).r(4, 80, 52, 10, S3[1]).r(4, 80, 52, 2, S3[3]).r(10, 72, 40, 8, S3[2]).r(10, 72, 40, 2, S3[3]).r(22, 50, 16, 22, S3[1]).r(22, 50, 4, 22, S3[2]).r(16, 46, 28, 5, S3[2]).r(16, 46, 28, 1, S3[3])
    .r(17, 18, 26, 28, '#2a2c4a').r(19, 20, 22, 24, '#363a62').r(17, 18, 3, 28, S3[1]).r(40, 18, 3, 28, S3[0]).r(29, 18, 2, 28, S3[0]).poly([[30, 3], [48, 18], [12, 18]], x => x < 27 ? S3[2] : S3[1]).r(28, 1, 4, 4, '#c9a24a').line(23, 23, 21, 38, '#5a5f8a').out().c;
  ART.well = new Px(28, 30).r(4, 16, 20, 11, '#56587a').r(4, 16, 20, 2, '#acb0c8').r(6, 18, 16, 3, '#1a2040').r(5, 5, 2, 12, '#6a4c50').r(21, 5, 2, 12, '#6a4c50').poly([[14, 1], [26, 8], [2, 8]], '#8a4250').out().c;
  const table = new Px(40, 24).r(2, 8, 36, 8, '#94603c').r(2, 8, 36, 2, '#c08858').r(4, 16, 3, 6, '#5a3422').r(33, 16, 3, 6, '#5a3422');
  for (let k = 0; k < 8; k++) table.r(4 + k * 4, 5 + (k & 1) * 5, 3, 2, '#efe8dc').r(4 + k * 4, 4 + (k & 1) * 5, 3, 1, '#ffffff');
  ART.table = table.out().c;
  ART.forge = new Px(34, 30).r(3, 8, 28, 20, '#56506e').r(3, 8, 28, 2, '#8a84a8').r(9, 15, 16, 12, '#1a1020').r(11, 20, 12, 7, '#e0603f').r(13, 22, 8, 5, '#ffcf5a').r(12, 1, 10, 8, '#3a3850').out().c;
  const stall = new Px(46, 38).r(4, 22, 38, 13, '#7a5038').r(4, 22, 38, 2, '#b8804c').r(5, 8, 2, 15, '#5a3422').r(39, 8, 2, 15, '#5a3422');
  for (let k = 0; k < 11; k++) stall.r(1 + k * 4, 2, 4, 9 + (k & 1), k & 1 ? '#efe3c8' : '#c98a3c');
  ['#e0603f', '#ffb04a', '#8fe07a', '#9adfff', '#ffb04a'].forEach((c, k) => stall.r(8 + k * 7, 17, 4, 5, c).r(9 + k * 7, 15, 2, 2, '#efe3c8'));
  ART.stall = stall.out().c;
  ART.fence = new Px(16, 15).r(2, 2, 3, 11, '#6a4c50').r(11, 2, 3, 11, '#6a4c50').r(0, 5, 16, 2, '#8a6a64').r(0, 9, 16, 2, '#8a6a64').out().c;
}

// ── 빛: 디더링한 동심 단계 ──
const _light = new Map();
function lightSprite(r, col) {
  r = Math.max(8, Math.round(r / 4) * 4);
  const key = r + '|' + col; let c = _light.get(key); if (c) return c;
  if (_light.size > 160) _light.clear();
  c = mk(r * 2, r * 2);
  const g = c.getContext('2d'), im = g.createImageData(r * 2, r * 2), [cr, cg, cb] = col.split(',').map(Number), N = 9;
  for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
    const d = hyp(x + .5 - r, (y + .5 - r) * 1.12) / r; if (d >= 1) continue;
    const q = clamp(Math.floor(Math.pow(1 - d, .85) * N + BAYER[y & 3][x & 3] * .9) / N, 0, 1), i = (y * r * 2 + x) * 4;
    im.data[i] = cr; im.data[i + 1] = cg; im.data[i + 2] = cb; im.data[i + 3] = q * 255;
  }
  g.putImageData(im, 0, 0); _light.set(key, c); return c;
}

// ── 3x5 숫자 ──
const GLY = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', '+': '000010111010000', '!': '010010010000010', '-': '000000111000000' };
function drawNum(g, s, x, y, col) {
  s = String(s); x = Math.round(x - s.length * 2); y = Math.round(y);
  for (const pass of [1, 0]) [...s].forEach((ch, n) => {
    const m = GLY[ch]; if (!m) return; g.fillStyle = pass ? INK : col;
    for (let i = 0; i < 15; i++) if (m[i] === '1') { const px = x + n * 4 + i % 3, py = y + (i / 3 | 0); pass ? g.fillRect(px - 1, py - 1, 3, 3) : g.fillRect(px, py, 1, 1); }
  });
}
