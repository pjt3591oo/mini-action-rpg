'use strict';
// 절차적 지형 생성: 마을을 떠날 때마다 아홉 땅 열여덟 장이 새로 짜인다.
// 손으로 만든 지도(MAPS)는 방의 종류, 수, 크기만 빌려주는 본보기이고, 만들기에 거듭 실패했을 때의 대비책이다.
// 방 이름(lamp1, cave, a …)은 그대로라서 켠 등과 연 상자는 지형이 바뀌어도 이어진다.
const LAND = {
  base: {}, fails: 0, tries: 0,
  // 땅마다 방이 놓이는 모양이 다르다. 값이 클수록 그 자리에 방이 잘 놓인다 (u, v: 0~1, s: 이번 지도의 무작위 값)
  SHAPE: {
    wild: () => 0,
    ring: (u, v, s) => -Math.abs(hyp((u - .5) * 1.15, v - .5) - .36) * 26,
    river: (u, v, s) => -Math.abs(v - .5 - Math.sin(u * 5 + s * 6) * .26) * 16,
    shaft: (u, v, s) => -Math.min(Math.abs(u - .3 - s * .4), Math.abs(v - .25), Math.abs(v - .75)) * 34,
    coast: (u, v, s) => -Math.abs(v - (s < .5 ? .25 + u * .5 : .75 - u * .5)) * 14,
    climb: (u, v, s) => -Math.abs(u - .5 - Math.sin(v * 8 + s * 6) * .32) * 18,
    spiral: (u, v, s) => { const r = hyp(u - .5, v - .5), a = Math.atan2(v - .5, u - .5) + s * TAU; return -Math.abs((((r * 3.4 - a / TAU) % 1) + 1) % 1 - .5) * 18; },
  },
  KIND: { forest: ['wild', 'river'], marsh: ['river', 'ring'], mine: ['shaft', 'wild'], harbor: ['coast', 'river'], dune: ['ring', 'wild'], snow: ['climb', 'river'], spire: ['spiral', 'ring'] },
  LOOPS: { wild: 3, ring: 2, river: 2, shaft: 4, coast: 2, climb: 1, spiral: 1 },
  init() {
    for (const z of LAMP_ZONES) {
      const D = this.base[z] = MAPS[z], ex = D.exits[0], leaf = Object.keys(D.nodes).filter(k => !D.big.includes(k) && !/^(start|boss|lamp[123])$/.test(k));
      D.leaf = leaf; D.side = !ex ? null : ex.w > ex.h ? 'south' : ex.x < 10 ? 'west' : 'east';
    }
  },
  roll() { S.land = randi(1, 2147483646); S.out = 0; S.rm = {}; S.seen = S.seen.hub ? { hub: S.seen.hub } : {}; },
  seedOf(z) { return ((Math.imul(S.land | 0, 1103515245) ^ Math.imul(LAMP_ZONES.indexOf(z) + 1, 805459861)) >>> 1) % 1e9 + 1; },
  // 들어갈 땅의 지도를 준비한다. 위층과 아래층은 서로의 자리를 알아야 하므로 함께 만든다
  ready(zone) { if (!LAMP_ZONES.includes(zone)) return; const r = regOf(zone); for (const z of [r, r + '2']) { const s = this.seedOf(z); if (MAPS[z].land !== s) MAPS[z] = this.make(z, s); } },
  make(z, seed) {
    for (let k = 0; k < 80; k++) { const D = this.attempt(z, seed + k * 7919); this.tries++; if (D && this.check(z, D)) { D.land = seed; return D; } }
    this.fails++; return Object.assign({}, this.base[z], { land: seed });
  },
  attempt(z, seed) {
    const B = this.base[z], rnd = mulberry(seed), ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), lib = B.style === 'library';
    const D = { w: B.w + ri(-4, 6), h: B.h + ri(-4, 6), seed, pcg: 1, style: B.style, theme: B.theme, boss: B.boss, lamps: B.lamps, chests: B.chests, big: B.big, exits: [], nodes: {}, links: [], lobes: [], clumps: [] };
    // 특별한 방 (rooms.js)
    const sp = D.sp = ROOM.roll(mulberry(seed + 4001)); D.leaf = B.leaf.concat(sp.map((_, i) => 'sp' + i));
    const side = B.side || ['west', 'east', 'south', 'north'][ri(0, 3)], V = lib ? this.rooms(B, D, side, rnd, ri) : this.scatter(z, B, D, side, rnd, ri); if (!V) return null;
    this.roles(B, D, V, rnd); const n = D.nodes.start;
    if (B.side) D.exits = [side === 'south' ? { x: n[0] - (lib ? 3 : 4), y: D.h - (lib ? 5 : 4), w: lib ? 7 : 9, h: lib ? 2 : 3, to: 'hub', at: [23, 6] } : side === 'west' ? { x: 1, y: n[1] - 4, w: 3, h: 9, to: 'hub', at: [39, 18] } : { x: D.w - 4, y: n[1] - 4, w: lib ? 2 : 3, h: 9, to: 'hub', at: [7, 18] }];
    if (regOf(z) === 'spire' && D.exits[0]) D.exits[0].at = [7, 18];
    D.wet = (rnd() - .5) * .16; if (lib) this.furnish(D, rnd); else this.texture(D, rnd);
    D.spawn = z === 'forest' ? B.spawn : autoSpawn(D, z, REG[regOf(z)].mob.concat(z === 'forest2' ? ['rooter', 'moth'] : []), z.endsWith('2') ? 1.12 : 1);
    return D;
  },
  // 시작하는 방의 자리
  door(D, side, rnd, r) { const X = Math.round(D.w * (.2 + rnd() * .6)), Y = Math.round(D.h * (.2 + rnd() * .6)); return side === 'west' ? [6, Y, r] : side === 'east' ? [D.w - 7, Y, r] : side === 'south' ? [X, D.h - 6, r] : [X, 6, r]; },

  // ── 들판, 동굴, 허공: 서로 겹치지 않게 방을 흩뿌린다 ──
  scatter(z, B, D, side, rnd, ri) {
    const { w, h } = D, ks = this.KIND[regOf(z)], kind = D.kind = ks[rnd() < .65 ? 0 : 1], f = this.SHAPE[kind], s = rnd(), V = [], R = k => k.startsWith('sp') ? 5.4 : B.nodes[k][2];
    const gap = (x, y, r) => { let g = 99; for (const n of V) g = Math.min(g, hyp(x - n.x, y - n.y) - r - n.r - (n.t === 'boss' ? 2.4 : 0)); return g; };
    const put = (t, r, min, score, m = 3) => {
      for (let q = 0; q < 5; q++, r = Math.max(3, r * .93)) { let best = null, bs = -1e9; for (let i = 0; i < 70; i++) { const x = ri(Math.ceil(r + m), Math.floor(w - 1 - r - m)), y = ri(Math.ceil(r + m), Math.floor(h - 1 - r - m)), g = gap(x, y, r); if (g < min) continue; const v = score(x, y, g); if (v > bs) { bs = v; best = [x, y]; } } if (best) { V.push({ t, x: best[0], y: best[1], r }); return true; } } return false;
    };
    const d = this.door(D, side, rnd, R('start')); V.push({ t: 'start', x: d[0], y: d[1], r: d[2] });
    if (!put('boss', R('boss'), 20, (x, y) => Math.min(hyp(x - d[0], y - d[1]), hyp(w, h) * .62) + rnd() * 14, 4)) return null;
    const rs = B.big.concat('lamp1', 'lamp2', 'lamp3').map(R).sort((a, b) => b - a);
    for (const r of rs) if (!put('mid', r, 2.4, (x, y, g) => f(x / w, y / h, s) + Math.min(g, 7) * .55 + rnd() * 5)) return null;
    for (const k of D.leaf) if (!put(k, R(k), 2.2, (x, y, g) => -Math.abs(g - 4) + rnd() * 6)) return null;
    // 곧은 길이 다른 방을 지나가지 않는 짝만 잇는다
    const E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
      const a = V[i], b = V[j], L = hyp(b.x - a.x, b.y - a.y); let ok = true;
      for (const n of V) { if (n === a || n === b) continue; const u = clamp(((n.x - a.x) * (b.x - a.x) + (n.y - a.y) * (b.y - a.y)) / (L * L), 0, 1), q = hyp(a.x + (b.x - a.x) * u - n.x, a.y + (b.y - a.y) * u - n.y); if (q < n.r + (n.t === 'boss' ? 4.6 : n.t === 'lamp4' ? 2.6 : .8)) { ok = false; break; } }
      if (ok) E.push([i, j, (L - a.r - b.r) * (.75 + rnd() * .5)]);
    }
    return this.graph(V, E, rnd, this.LOOPS[kind] + ri(0, 1), 24);
  },

  // ── 실내: 네모를 거듭 잘라 방을 나눈다 (BSP) ──
  rooms(B, D, side, rnd, ri) {
    const { w, h } = D, bn = B.nodes.boss, bw = bn[2] * 2 + 9, bh = bn[3] * 2 + 8, want = Object.keys(B.nodes).length + D.sp.length, far = side === 'west' ? 1 : side === 'east' ? 0 : ri(0, 1);
    // 주인의 방을 문에서 먼 쪽에 먼저 떼어 둔다
    const X0 = 2, Y0 = 2, X1 = w - 2, Y1 = h - 2, bx = far ? X1 - bw : X0, by = side === 'south' ? Y0 + ri(0, 3) : side === 'north' ? Y1 - bh - ri(0, 3) : ri(Y0, Y1 - bh);
    const C = [], add = (x0, y0, x1, y1) => { if (x1 - x0 < 8 || y1 - y0 < 8) return; C.push([x0, y0, x1, y1]); }; add(far ? X0 : X0 + bw, Y0, far ? X1 - bw : X1, Y1); add(bx, Y0, bx + bw, by); add(bx, by + bh, bx + bw, Y1);
    let guard = 0; while (C.length < want - 1 && guard++ < 200) {
      let m = -1, ma = 0; C.forEach((c, i) => { const cw = c[2] - c[0], ch = c[3] - c[1], a = cw * ch * (.8 + rnd() * .4); if (Math.max(cw, ch) >= 18 && a > ma) { ma = a; m = i; } }); if (m < 0) return null;
      const [a, b, c, e] = C[m], cw = c - a, ch = e - b, v = cw >= 18 && (ch < 18 || cw * (.8 + rnd() * .4) > ch), L = v ? cw : ch, at = Math.round(clamp(L * (.36 + rnd() * .28), 9, L - 9)); C.splice(m, 1, v ? [a, b, a + at, e] : [a, b, c, b + at], v ? [a + at, b, c, e] : [a, b + at, c, e]);
    }
    if (C.length !== want - 1) return null;
    const V = C.map(([a, b, c, e]) => { const hx = Math.min(8, Math.floor((c - a - 4) / 2)), hy = Math.min(6, Math.floor((e - b - 4) / 2)); return { t: 'mid', x: Math.floor((a + c) / 2), y: Math.floor((b + e) / 2), r: Math.max(2, hx - (hx > 4 ? ri(0, 1) : 0)), ry: Math.max(2, hy - (hy > 4 ? ri(0, 1) : 0)), c: [a, b, c, e] }; });
    const edge = v => side === 'west' ? v.c[0] <= X0 : side === 'east' ? v.c[2] >= X1 : side === 'south' ? v.c[3] >= Y1 : v.c[1] <= Y0, door = V.filter(edge).filter(v => hyp(v.x - bx - bw / 2, v.y - by - bh / 2) > 34); if (!door.length) return null;
    const st = door[ri(0, door.length - 1)]; st.t = 'start'; st.r = st.ry = 3; if (side === 'west') st.x = 6; if (side === 'east') { st.x = w - 7; st.r = 4; } if (side === 'south') st.y = h - 7; if (side === 'north') st.y = 6; if (side === 'west' || side === 'east') st.ry = st.r = 4, st.y = clamp(st.y, 8, h - 9); else st.x = clamp(st.x, 8, w - 9);
    V.push({ t: 'boss', x: Math.round(bx + bw / 2), y: Math.round(by + bh / 2), r: bn[2], ry: bn[3], c: [bx, by, bx + bw, by + bh] });
    const E = []; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const p = V[i].c, q = V[j].c, ox = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), oy = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); if (ox >= 0 && oy >= 5 || oy >= 0 && ox >= 5) E.push([i, j, (Math.abs(V[i].x - V[j].x) + Math.abs(V[i].y - V[j].y)) * (.6 + rnd() * .8)]); }
    // 외딴 방으로 쓸 곳: 작고, 빼도 나머지가 이어지는 방
    const mids = () => V.map((v, i) => i).filter(i => /mid|start/.test(V[i].t)), joined = L => { const on = new Set(L), q = [L[0]], s = new Set(q); while (q.length) { const a = q.pop(); for (const [i, j] of E) { const b = i === a ? j : j === a ? i : -1; if (b >= 0 && on.has(b) && !s.has(b)) { s.add(b); q.push(b); } } } return s.size === L.length; };
    if (!joined(mids())) return null;
    for (const k of D.leaf.slice().reverse()) { const big = k.startsWith('sp'), c = mids().filter(i => V[i].t === 'mid').sort((a, b) => V[a].r * V[a].ry - V[b].r * V[b].ry); if (big) c.reverse(); const i = c.find(i => joined(mids().filter(j => j !== i)) && E.some(([a, b]) => (a === i || b === i) && /mid/.test(V[a === i ? b : a].t))); if (i === undefined) return null; V[i].t = k; V[i].r = Math.min(V[i].r, big ? 7 : 4); V[i].ry = Math.min(V[i].ry, big ? 5 : 3); if (big && (V[i].r < 4 || V[i].ry < 3)) return null; }
    return this.graph(V, E, rnd, 3 + ri(0, 2), 99);
  },

  // ── 길 잇기: 가장 짧은 나무 하나에 고리 몇 개를 더한다 ──
  graph(V, E, rnd, loops, maxL) {
    const mid = i => V[i].t === 'mid' || V[i].t === 'start', par = V.map((_, i) => i), find = i => par[i] === i ? i : par[i] = find(par[i]), adj = V.map(() => []), L = [], link = (i, j, sec) => { L.push([i, j, sec]); if (!sec) { adj[i].push(j); adj[j].push(i); } };
    E.sort((a, b) => a[2] - b[2]); const M = E.filter(([i, j]) => mid(i) && mid(j));
    for (const [i, j] of M) if (find(i) !== find(j)) { par[find(i)] = find(j); link(i, j); }
    const st = V.findIndex(v => v.t === 'start'), root = find(st); if (V.some((v, i) => mid(i) && find(i) !== root)) return null;
    const hops = a => { const d = V.map(() => -1), q = [a]; d[a] = 0; for (let h = 0; h < q.length; h++) for (const b of adj[q[h]]) if (d[b] < 0) { d[b] = d[q[h]] + 1; q.push(b); } return d; };
    for (const [i, j, c] of M) { if (loops <= 0) break; if (c < maxL && !adj[i].includes(j) && hops(i)[j] >= 4 && rnd() < .8) { link(i, j); loops--; } }
    const d = hops(st), to = (k, n, f) => { const c = E.filter(([i, j]) => i === k && V[j].t === 'mid' || j === k && V[i].t === 'mid').map(([i, j, l]) => [i === k ? j : i, l]).sort((a, b) => f(a) - f(b)).slice(0, n); for (const [m] of c) link(m, k, V[k].t === 'lamp4'); return c.length; };
    const bi = V.findIndex(v => v.t === 'boss'); V.forEach((v, i) => v.hop = d[i]);
    for (let i = 0; i < V.length; i++) if (!mid(i) && i !== bi && !to(i, 1, c => c[1])) return null;
    if (!to(bi, 1 + (rnd() < .45 ? 1 : 0), c => c[1] - d[c[0]] * 3)) return null;
    return { V, L };
  },
  // ── 방에 할 일을 나눠 준다: 등 셋은 서로 멀리, 나머지는 가까운 순서로 ──
  roles(B, D, { V, L }, rnd) {
    const mids = V.filter(v => v.t === 'mid'), st = V.find(v => v.t === 'start'), C = [], dd = (a, b) => hyp(a.x - b.x, a.y - b.y);
    for (let a = 0; a < mids.length; a++) for (let b = a + 1; b < mids.length; b++) for (let c = b + 1; c < mids.length; c++) { const T = [mids[a], mids[b], mids[c]]; C.push([Math.min(dd(T[0], T[1]), dd(T[0], T[2]), dd(T[1], T[2]), dd(T[0], st) * 1.4, dd(T[1], st) * 1.4, dd(T[2], st) * 1.4) + rnd() * 9, T]); }
    const by = (a, b) => a.hop - b.hop || dd(a, st) - dd(b, st); C.sort((a, b) => b[0] - a[0])[0][1].sort(by).forEach((v, i) => v.t = 'lamp' + (i + 1)); mids.filter(v => v.t === 'mid').sort(by).forEach((v, i) => v.t = B.big[i]);
    for (const k of Object.keys(B.nodes).concat(D.leaf.filter(k => k.startsWith('sp')))) { const v = V.find(v => v.t === k); D.nodes[k] = v.ry ? [v.x, v.y, v.r, v.ry] : [v.x, v.y, v.r]; }
    const lib = D.style === 'library'; D.links = L.map(([i, j, sec]) => { const p = rnd() < .5 && !sec ? [V[j].t, V[i].t] : [V[i].t, V[j].t]; return sec ? [...p, 1, 'secret'] : [...p, lib ? 1 : 1.2 + rnd() * .5]; });
  },
  // 둥근 방의 둘레를 무너뜨리고, 넓은 방에는 덤불이나 바위 무더기를 둔다
  texture(D, rnd) {
    for (const k in D.nodes) {
      const [x, y, r] = D.nodes[k]; if (['boss', 'lamp4', 'start', 'stairs', 'prize'].includes(k) || k.startsWith('sp')) continue; const n = Math.floor(rnd() * 3) + (r > 5 ? 1 : 0);
      for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r * (.28 + rnd() * .22); D.lobes.push([x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95, q]); }
      if (D.big.includes(k) && r > 5.3 && rnd() < .6) { const a = rnd() * TAU, m = rnd() < .4 ? 2 : 1; for (let i = 0; i < m; i++) D.clumps.push([x + Math.cos(a + i * Math.PI) * r * .56, y + Math.sin(a + i * Math.PI) * r * .56, .9 + rnd() * .6]); }
    }
  },

  // 네모난 방의 모서리를 깎거나 기둥을 세운다. 가운데와 상자 자리는 비워 둔다
  furnish(D, rnd) {
    D.cuts = []; for (const k in D.nodes) {
      const [x, y, rx, ry] = D.nodes[k]; if (!D.big.includes(k) && !/^lamp[123]$/.test(k) || rx < 5 || ry < 4) continue; const q = rnd(), put = (a, b, w = 0, h = 0) => D.cuts.push([x + a, y + b, x + a + w, y + b + h]);
      if (q < .28) for (const a of [-1, 1]) for (const b of [-1, 1]) put(a * (rx - 2), b * (ry - 2)); // 기둥 넷
      else if (q < .46) { for (const [a, b] of rnd() < .5 ? [[0, 0], [1, 1]] : [[1, 0], [0, 1]]) put(a ? rx - 2 : -rx, b ? ry - 1 : -ry, 2, 1); } // 마주 보는 모서리
      else if (q < .62) for (const a of [0, 1]) for (const b of [0, 1]) put(a ? rx - 1 : -rx, b ? ry - 1 : -ry, 1, 1); // 네 모서리
      else if (q < .76) { const s = rnd() < .5 ? -1 : 1; put(s * (rx - 2), -ry + 2, 0, ry - 2); } // 한쪽 칸막이
    }
  },

  // 한 방에서 걸어서 닿는 거리. shut에 mask가 걸린 칸은 막힌 것으로 본다
  reach({ w, h, t }, n, mask, shut) { const d = new Int16Array(w * h).fill(-1), q = [n[1] * w + n[0]]; d[q[0]] = 0; for (let i = 0; i < q.length; i++) for (const j of [q[i] + 1, q[i] - 1, q[i] + w, q[i] - w]) if (d[j] < 0 && t[j] && !(mask && shut[j] & mask)) { d[j] = d[q[i]] + 1; q.push(j); } return d; },
  // ── 검사: 길이 이어지고, 막혀야 할 곳은 막혀 있는가 ──
  check(z, D) {
    const m = carve(z, D), { w, h, t } = m, N = D.nodes, shut = new Uint8Array(w * h); if (!m.breaks.length || m.breaks.length > 16 || m.gate.length < 2 || m.gate.length > (D.style === 'library' ? 26 : 46)) return false;
    for (const [x, y] of m.gate) shut[y * w + x] |= 1; for (const [x, y] of m.breaks) shut[y * w + x] |= 2;
    const flood = mask => this.reach(m, N.start, mask, shut);
    const back = this.reach(m, N.boss, 0), at = (d, k) => d[N[k][1] * w + N[k][0]], A = flood(3), O = flood(0);
    for (const k in N) if (k === 'boss' || k === 'lamp4' ? at(A, k) >= 0 || at(O, k) < 0 : at(A, k) < 0) return false;
    if (at(flood(1), 'lamp4') < 0 || at(flood(2), 'boss') < 0) return false; const e = D.exits[0]; if (e) { let ok = 0; for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) if (A[y * w + x] >= 0) ok = 1; if (!ok) return false; }
    D.len = at(O, 'boss'); D.walk = ['lamp1', 'lamp2', 'lamp3'].map(k => at(A, k)); const bl = ['lamp1', 'lamp2', 'lamp3'].map(k => at(back, k)); D.near = Math.min(...bl); if (D.near > 62 || Math.max(...bl) > 170) return false; return D.len >= 42 && D.len <= 190 && Math.min(...D.walk) >= 12;
  },
};
LAND.init();
