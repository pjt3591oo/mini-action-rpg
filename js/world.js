'use strict';
// 지도: 방(노드)과 길을 바탕으로 지형을 깎아 만든다. 방과 길은 land.js가 매번 새로 짠다. 같은 시드에서는 같은 지도가 나온다.
// 노드 경계까지의 거리 (음수면 안쪽)
function nodeDist(n, x, y) { return n.length === 4 ? Math.max(Math.abs(x - n[0]) - n[2], Math.abs(y - n[1]) - n[3]) : hyp(x - n[0], y - n[1]) - n[2]; }

// 지형만 계산한다 (DOM 불필요, 테스트에서도 사용)
function carve(id, D = MAPS[id]) {
  const { w, h, seed } = D, t = new Uint8Array(w * h), rnd = mulberry(seed), lib = D.style === 'library';
  const set = (x, y, v) => { if (x > 1 && y > 1 && x < w - 2 && y < h - 2) { const i = y * w + x; if (!(t[i] === 2 && v === 1)) t[i] = v; } };
  for (const k in D.nodes) {
    const n = D.nodes[k];
    const rx = n[2] + 2, ry = (n[3] || n[2]) + 2;
    for (let y = Math.max(0, Math.floor(n[1] - ry)); y < Math.min(h, n[1] + ry + 1); y++) for (let x = Math.max(0, Math.floor(n[0] - rx)); x < Math.min(w, n[0] + rx + 1); x++) { const d = nodeDist(n, x, y); if (lib ? d <= 0 : d < (vnoise(x / 2.5, y / 2.5, seed) - .4) * 1.8) set(x, y, 1); }
  }
  // 무너진 둘레와 방 안의 무더기 (land.js)
  const blob = (L, v, k) => { for (const [X, Y, r] of L || []) for (let y = Math.floor(Y - r - 1); y <= Y + r + 1; y++) for (let x = Math.floor(X - r - 1); x <= X + r + 1; x++) if (hyp(x - X, y - Y) < r + (vnoise(x / 2, y / 2, seed + 31) - .5) * k) set(x, y, v); }; blob(D.lobes, 1, 1.6); blob(D.clumps, 0, .8); for (const [x0, y0, x1, y1] of D.cuts || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, 0);
  const secrets = [];
  for (const [a, b, rad, sec] of D.links) {
    const A = D.nodes[a], B = D.nodes[b], pts = [];
    if (lib) { // 직각 복도
      const len = Math.abs(B[0] - A[0]) + Math.abs(B[1] - A[1]);
      for (let i = 0; i <= len; i++) { const dx = Math.min(i, Math.abs(B[0] - A[0])), dy = i - dx; pts.push([A[0] + Math.sign(B[0] - A[0]) * dx, A[1] + Math.sign(B[1] - A[1]) * dy]); }
    } else {
      const L = hyp(B[0] - A[0], B[1] - A[1]), bend = D.style === 'spire' ? 0 : (rnd() - .5) * L * (D.pcg ? .26 : .35), wob = D.pcg && D.style !== 'spire' ? Math.min(1.5, L * .05) : 0, ph = wob ? rnd() * 6 : 0, nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
      for (let i = 0; i <= L * 2; i++) { const u = i / (L * 2), o = Math.sin(u * Math.PI) * (bend + Math.sin(u * 9 + ph) * wob); pts.push([lerp(A[0], B[0], u) + nx * o, lerp(A[1], B[1], u) + ny * o]); }
    }
    for (const [x, y] of pts) for (let yy = Math.floor(y - rad - 1); yy <= y + rad + 1; yy++) for (let xx = Math.floor(x - rad - 1); xx <= x + rad + 1; xx++) {
      const d = hyp(xx - x, yy - y);
      if (lib ? Math.max(Math.abs(xx - x), Math.abs(yy - y)) <= rad : d <= rad + .3) set(xx, yy, !lib && d <= .9 ? 2 : 1);
    }
    if (sec) secrets.push({ a: A, b: B, pts });
  }
  const walk = (x, y) => x >= 0 && y >= 0 && x < w && y < h && t[y * w + x] > 0;
  // 보스 방 둘레를 감싸는 고리: 어떤 길로 와도 막힌다
  const gate = [];
  if (D.boss && !D.open) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = nodeDist(D.nodes.boss, x, y); if (walk(x, y) && d >= 1.4 && d < 3.1) gate.push([x, y]); }
  // 숨은 길: 부서지는 벽으로 막는다
  const breaks = [];
  for (const s of secrets) {
    const out = s.pts.filter(([x, y]) => nodeDist(s.a, x, y) > 1.6 && nodeDist(s.b, x, y) > 1.6); if (!out.length) continue; const [mx, my] = out[Math.floor(out.length * .3)];
    const i = s.pts.findIndex(p => p[0] === mx && p[1] === my), q = s.pts[Math.min(i + 2, s.pts.length - 1)], L = hyp(q[0] - mx, q[1] - my) || 1, ux = (q[0] - mx) / L, uy = (q[1] - my) / L;
    for (let y = Math.floor(my - 4); y <= my + 4; y++) for (let x = Math.floor(mx - 4); x <= mx + 4; x++) { const al = (x - mx) * ux + (y - my) * uy; if (walk(x, y) && Math.abs(al) <= .75) breaks.push([x, y]); }
  }
  // 특수 바닥(3): 물, 얼음, 달군 바닥. 길 한가운데와 중요한 자리는 비워 둔다
  const T = themeOf(id); if (T.sp) {
    const keep = Object.entries(D.nodes).filter(([k]) => /^(start|lamp|npc|cave|page|stairs|prize|sp)/.test(k)).map(([, n]) => n).concat((D.seals || []).map(k => D.nodes[k]));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (t[y * w + x] === 1 && vnoise(x / 4, y / 4, seed + 77) > T.sp.at + (D.wet || 0) && !(D.boss && nodeDist(D.nodes.boss, x, y) < 3.4) && !keep.some(n => hyp(x - n[0], y - n[1]) < 3.2)) t[y * w + x] = 3;
  }
  return { id, D, T, w, h, t, gate, breaks };
}

const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

function paintGround(m) {
  const { w, h, t, D, T } = m, W = w * TS, H = h * TS, c = mk(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, s = D.seed;
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : t[y * w + x];
  const put = (x, y, rgb) => { const i = (y * W + x) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255; };
  if (D.style === 'grass') {
    const P = T.pal, R = {}; for (const k in P) R[k] = P[k].map(hexRGB); const Q = T.sp && T.sp.col.map(hexRGB);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const jx = x + (vnoise(x / 8, y / 8, s) - .5) * 13, jy = y + (vnoise(x / 8, y / 8, s + 5) - .5) * 13, c0 = at(jx >> 4, jy >> 4), b = BAYER[y & 3][x & 3], hs = hash2(x, y, s);
      const ramp = c0 === 2 ? R.p : c0 === 1 ? R.g : R.d, n = vnoise(x / 22, y / 22, s + 9) * .75 + vnoise(x / 5, y / 5, s + 3) * .25;
      let k = Math.floor(n * ramp.length + (b - .5) * .7);
      if (c0 === 1 && hash2(x, y >> 1, s) > .965) k = ramp.length - 1;
      let col = ramp[clamp(k, 0, ramp.length - 1)];
      if (c0 === 3) { const wv = vnoise(x / 18, y / 5, s + 21); col = wv > .78 ? Q[3] : Q[clamp(Math.floor(n * 3 + (b - .5) * .6), 0, 2)]; }
      if (c0 === 1 && hs > .9985) col = R.fl[Math.floor(n * 9) % 3];
      put(x, y, col);
    }
  } else if (D.style === 'library') {
    const B = T.lib, F = B.F.map(hexRGB), G = hexRGB(B.G), SN = B.SN.map(hexRGB), V = B.V.map(hexRGB), C = B.C && B.C.map(hexRGB), Q = T.sp && T.sp.col.map(hexRGB), big = Object.values(D.nodes).filter(n => n[2] > 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cx = x >> 4, cy = y >> 4, u = x & 15, v = y & 15, b = BAYER[y & 3][x & 3], c0 = at(cx, cy);
      if (!c0) { put(x, y, V[hash2(x >> 1, y >> 1, s) > .9 ? 1 : 0]); continue; }
      if (c0 === 3) { const wv = vnoise(x / 18, y / 5, s + 21); put(x, y, wv > .76 ? Q[3] : Q[clamp(Math.floor(vnoise(x / 20, y / 20, s) * 3 + (b - .5) * .6), 0, 2)]); continue; }
      const snow = vnoise(x / 26, y / 26, s) * .8 + vnoise(x / 6, y / 6, s + 2) * .2;
      let col = (u === 0 || v === 0) ? G : F[clamp(Math.floor(hash2(cx, cy, s) * 3 + b * .8), 0, 3)], carpet = null;
      if (C) for (const n of big) { const e = Math.max(Math.abs(x / 16 - .5 - n[0]) - n[2] + 2, Math.abs(y / 16 - .5 - n[1]) - n[3] + 2); if (e < 0) carpet = e; }
      if (carpet !== null) col = carpet > -.14 || (carpet < -.3 && carpet > -.38) ? C[2] : C[(x + y) % 8 < 4 ? 0 : 1];
      if (snow + (b - .5) * .12 > .66) col = SN[snow > .73 ? 1 : 0];
      put(x, y, col);
    }
  } else if (D.style === 'rock') {
    const B = T.lib, F = B.F.map(hexRGB), SN = B.SN.map(hexRGB), V = B.V.map(hexRGB), Q = T.sp && T.sp.col.map(hexRGB);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c0 = at(x >> 4, y >> 4), b = BAYER[y & 3][x & 3]; if (!c0) { put(x, y, V[hash2(x >> 1, y >> 1, s) > .92 ? 1 : 0]); continue; }
      const n = vnoise(x / 20, y / 20, s + 9) * .7 + vnoise(x / 5, y / 5, s + 3) * .3;
      if (c0 === 3 && Q) { const wv = vnoise(x / 9, y / 9, s + 21); put(x, y, wv > .74 ? Q[3] : wv > .55 ? Q[2] : Q[clamp(Math.floor(n * 2 + b * .6), 0, 1)]); continue; }
      let col = F[clamp(Math.floor(n * 4 + (b - .5) * .8), 0, 3)]; if (hash2(x >> 1, y, s) > .975) col = F[0]; if (c0 === 2 && hash2(x >> 1, y >> 1, s + 1) > .8) col = SN[0]; if (hash2(x, y, s + 4) > .9975) col = SN[1]; put(x, y, col);
    }
  } else {
    const F = ['#5f5888', '#6f6898', '#8078a8', '#968eba'].map(hexRGB), G = hexRGB('#453e6a'), IN = hexRGB('#d8b86a');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cx = x >> 4, cy = y >> 4, c0 = at(cx, cy), u = x & 15, v = y & 15; if (!c0) continue;
      const row = cy & 1, uu = (x + row * 8) & 15;
      let col = (uu === 0 && v > 0) || v === 0 ? G : F[clamp(Math.floor(hash2((x + row * 8) >> 4, cy, s) * 3 + BAYER[y & 3][x & 3] * .9), 0, 3)];
      for (const k in D.nodes) { const n = D.nodes[k], r = hyp(x / 16 - .5 - n[0], y / 16 - .5 - n[1]), a = Math.atan2(y / 16 - .5 - n[1], x / 16 - .5 - n[0]), st = n[2] * .62; if (n[2] > 4.9 && (Math.abs(r - st) < .07 || Math.abs(r - st * (.62 + .3 * Math.cos(a * 5))) < .07)) col = IN; }
      if (hash2(x >> 2, y >> 2, s) > .985) col = G;
      put(x, y, col);
    }
  }
  g.putImageData(im, 0, 0);
  const rect = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
  if (T.lib) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (at(x, y)) continue; const X = x * TS, Y = y * TS, W1 = T.lib.W, kind = T.lib.wall;
    if (at(x, y + 1)) { // 벽 앞면: 책장, 벽돌, 바위, 집
      const top = Y - TS, q = hash2(Math.floor(x / 4), y, s);
      if (kind === 'shelf' && q > .38) {
        rect(X, top, 16, 32, '#3a2632'); const r = mulberry(x * 97 + y);
        for (let k = 0; k < 3; k++) { const sy = top + 3 + k * 10; rect(X, sy, 16, 8, '#1c1220'); let bx = X + 1; while (bx < X + 15) { const bw = 1 + Math.floor(r() * 3), bh = 5 + Math.floor(r() * 3); if (r() > .1) { rect(bx, sy + 8 - bh, Math.min(bw, X + 15 - bx), bh, ['#8a3a4c', '#3f6a7a', '#8a7a3c', '#5a4a8a', '#b8a888', '#4a7a5a'][Math.floor(r() * 6)]); } bx += bw + (r() > .7 ? 1 : 0); } rect(X, sy + 8, 16, 1, '#6a4650'); }
      } else if (kind === 'rock') {
        rect(X, top, 16, 32, W1[0]); for (let k = 0; k < 7; k++) { const a = hash2(x * 7 + k, y, 4), b = hash2(x * 5 + k, y, 5); rect(X + a * 13, top + b * 26, 3 + a * 5, 2 + b * 3, k % 3 ? W1[1] : W1[2]); } for (let k = 0; k < 16; k += 2) rect(X + k, top, 2, 2 + hash2(x * 8 + k, y, 6) * 4, W1[3]);
      } else {
        rect(X, top, 16, 32, W1[0]); for (let k = 0; k < 4; k++) { rect(X, top + k * 8, 16, 1, W1[1]); rect(X + (k & 1 ? 4 : 12), top + k * 8, 1, 8, W1[1]); rect(X, top + k * 8 + 1, 16, 1, W1[2]); }
        if (kind === 'city') { if (x % 3 === 0 && hash2(x, y, 8) > .3) { const on = hash2(x, y, 9) > .78; rect(X + 4, top + 8, 8, 12, W1[1]); rect(X + 5, top + 9, 6, 10, on ? '#e8b868' : '#1a1830'); rect(X + 8, top + 9, 1, 10, W1[1]); rect(X + 5, top + 13, 6, 1, W1[1]); } }
        else if (hash2(x, y, 4) > .6) rect(X + 4, top, 2, 6 + hash2(x, y, 5) * 10, '#b4dcf4');
      }
      if (kind !== 'rock') rect(X, top - 2, 16, 3, W1[3]); rect(X, Y + 16, 16, 3, 'rgba(8,8,24,.4)');
    } else { if (at(x, y - 1)) rect(X, Y, 16, 3, W1[2]); if (at(x - 1, y)) rect(X, Y, 3, 16, W1[1]); if (at(x + 1, y)) rect(X + 13, Y, 3, 16, W1[1]); }
  }
  if (D.style === 'spire') for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (at(x, y) || !at(x, y - 1)) continue; const X = x * TS, Y = y * TS, L = 12 + hash2(x, y, 1) * 14;
    for (let k = 0; k < 16; k += 2) { const l = L + hash2(x * 8 + k, y, 2) * 12; rect(X + k, Y, 2, l, '#3c3560'); rect(X + k, Y, 2, 3, '#6a6294'); rect(X + k, Y + l * .6, 2, l * .4, '#282244'); }
  }
  return c;
}

const _maps = {};
function buildMap(id) {
  const m = carve(id), { D, T, w, h, t } = m, rnd = mulberry(D.seed + 99);
  if (D.dyn) m.ground = paintGround(m); else { const gk = id + D.seed; m.ground = _maps[gk] || paintGround(m); delete _maps[gk]; _maps[gk] = m.ground; const ks = Object.keys(_maps); if (ks.length > 5) delete _maps[ks[0]]; }
  m.solid = new Uint8Array(w * h); // 0 통과, 1 벽, 2 허공(투사체는 통과)
  for (let i = 0; i < w * h; i++) m.solid[i] = t[i] ? 0 : D.style === 'spire' ? 2 : 1;
  m.props = []; m.lamps = []; m.chests = []; m.npcs = []; m.notes = []; m.lights = []; m.pots = []; m.spawns = []; m.exits = D.exits || []; m.ways = []; m.candles = []; m.foes = () => G.ents.some(e => e.guard && e.hp > 0);
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? t[y * w + x] : 0, C = v => v * TS + 8;
  const prop = (img, cx, cy, o = {}) => { const p = Object.assign({ img, x: C(cx) + (o.ox || 0), y: C(cy) + 7 + (o.oy || 0) }, o); m.props.push(p); return p; };
  const block = (x, y, ww = 1, hh = 1) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) m.solid[(y + j) * w + x + i] = 1; };
  const used = new Set(), key = (x, y) => x + ',' + y, reserve = (x, y, r = 1) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) used.add(key(x + i, y + j)); };
  const freeIn = (n, f = .8) => { for (let k = 0; k < 80; k++) { const rx = n[2] * f, ry = (n[3] || n[2]) * f, x = Math.round(n[0] + (rnd() * 2 - 1) * rx), y = Math.round(n[1] + (rnd() * 2 - 1) * ry); if (at(x, y) && !used.has(key(x, y)) && nodeDist(n, x, y) < -.4) return [x, y]; } return [n[0], n[1]]; };

  if (id === 'hub') buildHub(m, prop, block, reserve);
  for (const k in D.lamps || {}) { const n = D.nodes[k]; m.lamps.push({ secret: k === 'lamp4', id: id + '.' + k, x: C(n[0]), y: C(n[1]) + 7, name: D.lamps[k] }); block(n[0], n[1]); reserve(n[0], n[1], 2); }
  for (const k in D.chests || {}) { const n = D.nodes[k], x = Math.round(n[0] + (D.lamps && D.lamps[k] ? 2 : 0)), y = Math.round(n[1] - (n[3] || n[2]) * .55); m.chests.push({ id: id + '.c.' + k, x: C(x), y: C(y) + 7, loot: D.chests[k] }); block(x, y); reserve(x, y); }
  if (D.nodes.page) m.notes.push({ id, x: C(D.nodes.page[0]), y: C(D.nodes.page[1]) + 4 });
  if (D.nodes.cat) m.cat = { x: C(D.nodes.cat[0]), y: C(D.nodes.cat[1]) };
  if (D.nodes.start) reserve(D.nodes.start[0] | 0, D.nodes.start[1] | 0, 3);
  // 다른 지도로 이어지는 곳
  const way = (k, o) => { const n = D.nodes[k], w0 = Object.assign({ x: C(Math.round(n[0])), y: C(Math.round(n[1])) }, o); if (o.dy) w0.y += o.dy; m.ways.push(w0); reserve(Math.round(n[0]), Math.round(n[1]), 2); };
  if (LAMP_ZONES.includes(id)) {
    const r = regOf(id), deep = id !== r, B = MAPS[r].nodes.boss;
    if (deep) way('start', { back: 1, dy: -30, to: r, at: [Math.round(B[0]), Math.round(B[1]) + 2] }); else way('boss', { deep: 1, to: r + '2', show: () => S.bosses[id] });
    way('cave', { cave: 1, zone: id }); if (NPC_AT[id]) { const n = D.nodes.npc; m.npcs.push({ id: NPC_AT[id], rescue: 1, x: C(n[0]), y: C(n[1]) + 4, dir: 'down' }); reserve(n[0], n[1], 2); }
  }
  if (D.dyn) { way('start', { leave: 1, dy: -26 }); if (D.stairs) way(D.stairs, { down: 1 }); if (D.nodes.prize) way('prize', { prize: 1 }); for (const k of D.seals) { const n = D.nodes[k]; m.candles.push({ x: C(Math.round(n[0])), y: C(Math.round(n[1])) + 6, on: false }); reserve(Math.round(n[0]), Math.round(n[1]), 1); } }
  for (const k in D.spawn || {}) { const l = D.spawn[k]; for (let i = 0; i < l.length; i += 2) for (let j = 0; j < l[i + 1]; j++) { const [x, y] = freeIn(D.nodes[k]); m.spawns.push({ type: l[i].replace('*', ''), elite: l[i].endsWith('*'), guard: (k === 'prize' || k === D.keyAt) && l[i].endsWith('*'), mod: pick2(Object.keys(MODS), rnd), x: C(x), y: C(y) }); } }
  if (D.boss) {
    const n = D.nodes.boss; m.arena = { n, x: C(n[0]), y: C(n[1]) };
    if (D.boss === 'master' || D.boss === 'night') m.braziers = [[-5, -4], [5, -4], [-5, 4], [5, 4]].map(([a, b]) => ({ x: C(n[0] + a), y: C(n[1] + b) + 4 }));
  }
  m.center = C;

  // 꾸밈
  const LIT = { shroom: [26, '140,90,170', -2], crystal: [34, '90,110,200', -4], candle: [40, '230,150,80', -8], ore: [30, '210,120,60', -4], glassy: [30, '90,180,180', -4], post: [34, '120,100,170', -24] };
  if (T.deco) for (const k in D.nodes) {
    if (['boss', 'start', 'prize', 'stairs'].includes(k) || k.startsWith('sp')) continue; const n = D.nodes[k], cnt = Math.round(n[2] * .9);
    for (let i = 0; i < cnt; i++) {
      const [x, y] = freeIn(n, 1); if (nodeDist(n, x, y) < -(n[3] || n[2]) * .62 || at(x, y) === 2 || used.has(key(x, y))) continue;
      const kind = pick2(T.deco, rnd), A = ART[kind], img = Array.isArray(A) ? pick2(A, rnd) : A; prop(img, x, y, { flip: rnd() > .5 }); reserve(x, y, 1);
      const q = LIT[kind]; if (q) m.lights.push({ x: C(x), y: C(y) + q[2], r: q[0], c: kind === 'shroom' && img === ART.shroom[1] ? '70,160,160' : q[1], flame: kind === 'candle' ? 1 : 0 });
      if (!['shroom', 'bush', 'candle', 'reed'].includes(kind) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => at(x + a, y + b)).length >= 3) block(x, y);
    }
    for (let i = 0; i < 2; i++) { const [x, y] = freeIn(n, .95); if (!used.has(key(x, y)) && at(x, y) !== 2) { m.pots.push({ x: C(x), y: C(y) + 4 }); reserve(x, y, 0); } }
  }
  if (D.style === 'grass') {
    const E = ART.edge[D.theme || 'hub'], near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (at(x + i, y + j)) return true; return false; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!at(x, y) && near(x, y, 3) && !m.exits.some(e => x >= e.x - 2 && x < e.x + e.w + 2 && y >= e.y && y < e.y + e.h && near(x, y, 1))) {
      const edge = near(x, y, 1), hv = hash2(x, y, D.seed);
      if ((x + y) % 2 === 0) prop(E.t[hv < .06 ? E.t.length - 1 : Math.floor(hv * (E.t.length - 1))], x, y, { ox: (hash2(x, y, 3) - .5) * 8, oy: -hash2(x, y, 4) * 5, tree: 1, flip: hv > .5 });
      else if (edge) prop(E.b[Math.floor(hv * E.b.length)], x, y, { ox: (hash2(x, y, 3) - .5) * 4, flip: hv > .5 });
    }
  }
  m.props.sort((a, b) => a.y - b.y);
  m.seen = new Uint8Array(w * h);
  const ex = S && !D.dyn && S.seen[id]; if (ex && ex.length === w * h) for (let i = 0; i < ex.length; i++) m.seen[i] = ex.charCodeAt(i) - 48;
  // 켠 등 둘레는 땅이 바뀌어도 지도에 보인다
  if (S && D.pcg) for (const l of m.lamps) if (S.lamps[l.id]) { const X = l.x >> 4, Y = l.y >> 4; for (let y = Math.max(0, Y - 7); y <= Math.min(h - 1, Y + 7); y++) for (let x = Math.max(0, X - 8); x <= Math.min(w - 1, X + 8); x++) if (hyp(x - X, y - Y) < 7.5) m.seen[y * w + x] = 1; }
  return m;
}

function buildHub(m, prop, block, reserve) {
  const C = v => v * TS + 8, house = (i, x, y) => { const img = ART.house[i], cw = Math.round(img.width / 16); prop(img, x, y, { oy: 0 }); block(x - (cw >> 1), y - 1, cw, 2); m.lights.push({ x: C(x), y: C(y) - 10, r: 54, c: '190,120,60' }); };
  house(0, 14, 11); house(1, 32, 11); house(2, 14, 26); house(3, 32, 26);
  prop(ART.great, 23, 17, { great: 1 }); block(22, 16, 3, 2); m.great = { x: C(23), y: C(17) + 7 };
  prop(ART.forge, 37, 14); block(36, 14, 2, 1); m.lights.push({ x: C(37), y: C(14), r: 56, c: '240,110,50', flame: 0 });
  prop(ART.stall, 13, 15); block(12, 15, 3, 1); m.lights.push({ x: C(13), y: C(14), r: 44, c: '230,160,80' });
  prop(ART.table, 20, 26); block(19, 26, 2, 1); m.lights.push({ x: C(20), y: C(25), r: 36, c: '220,150,80' });
  prop(ART.well, 28, 27); block(27, 27, 2, 1);
  [[18, 10], [28, 10], [17, 22], [29, 22]].forEach(([x, y]) => { prop(ART.lamp[1], x, y); block(x, y); m.lights.push({ x: C(x), y: C(y) - 18, r: 62, c: '230,160,90', flame: 1, fy: 0 }); });
  [[18, 16], [27, 19], [20, 24], [35, 17]].forEach(([x, y], i) => prop(ART.shroom[i & 1], x, y));
  m.ways.push({ well: 1, x: C(28), y: C(28) + 6, show: () => seeds() >= 2 });
  m.npcs = [['moran', 20, 21], ['soedol', 35, 15], ['dambi', 13, 17], ['bori', 27, 24], ['seoyeon', 30, 14], ['catnpc', 26, 25], ['garam', 33, 21], ['dori', 11, 21], ['yeondu', 16, 28], ['makswoe', 36, 20], ['pado', 33, 28], ['sara', 24, 30], ['hanbyeol', 17, 8], ['child', 21, 28]].map(([id, x, y]) => ({ id, x: C(x), y: C(y) + 4, dir: 'down' }));
}
