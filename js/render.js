'use strict';
// 그리기: 바닥 → 사물·인물(y 정렬) → 어둠(곱하기) → 스스로 빛나는 것
let cv, g, LC, lg;
function initRender() { cv = document.getElementById('game'); g = cv.getContext('2d'); LC = mk(8, 8); lg = LC.getContext('2d'); resize(); addEventListener('resize', resize); }
function resize() {
  const s = G.scale = Math.max(2, Math.round(Math.min(innerHeight / 235, innerWidth / 340)));
  G.W = Math.ceil(innerWidth / s); G.H = Math.ceil(innerHeight / s);
  cv.width = LC.width = G.W; cv.height = LC.height = G.H; cv.style.width = G.W * s + 'px'; cv.style.height = G.H * s + 'px';
  g.imageSmoothingEnabled = lg.imageSmoothingEnabled = false;
}
const R = Math.round;
function spr(img, x, y, flip, alpha = 1) {
  if (alpha < 1) g.globalAlpha = alpha;
  if (flip) { g.save(); g.translate(R(x) + img.width, R(y)); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); } else g.drawImage(img, R(x), R(y));
  g.globalAlpha = 1;
}
function shadow(x, y, w) { g.fillStyle = 'rgba(8,8,26,.38)'; x = R(x); y = R(y); g.fillRect(x - w, y - 1, w * 2, 3); g.fillRect(x - w + 2, y - 2, w * 2 - 4, 5); }
function flame(x, y, s, c1 = '#ff8a3a', c2 = '#ffd27a', c3 = '#fff6d8', seed = 0) {
  x = R(x); y = R(y); const t = G.t * 9 + seed, h = s * (1.5 + .3 * Math.sin(t * 1.3));
  for (let i = 0; i < h; i++) { const u = i / h, w = Math.max(1, R(s * (1 - u) * (1 + .25 * Math.sin(t + i)))), o = R(Math.sin(t * .8 + i * .7) * u * 1.5); g.fillStyle = c1; g.fillRect(x - (w >> 1) + o, y - i, w, 1); if (w > 2 && u < .7) { g.fillStyle = c2; g.fillRect(x - (w >> 2) + o, y - i, Math.max(1, w >> 1), 1); } if (u < .35 && w > 3) { g.fillStyle = c3; g.fillRect(x + o, y - i, Math.max(1, w >> 2), 1); } }
}
function ringPx(x, y, r, c, sq = .8, step = 1) { if (r <= 0) return; g.fillStyle = c; const n = Math.ceil(r * TAU / step); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.fillRect(R(x + Math.cos(a) * r), R(y + Math.sin(a) * r * sq), 1, 1); } }
function heroSet(who) { return who === 'shade' ? ART.shade : who === 'master' ? ART.master : ART.heroes[S.job] || ART.hero; }
const onScr = (x, y, m = 60) => x > -m && y > -m && x < G.W + m && y < G.H + m;

function drawEnemy(e, ox, oy) {
  const x = e.x - ox, y = e.y - oy; if (!onScr(x, y, 80)) return;
  if (e.prop) {
    if (e.type === 'pot') { shadow(x, y, 5); spr(ART.pot, x - 7, y - 13); }
    if (e.type === 'wall') { const T = G.map.T, i = T.style === 'spire' ? ART.crystal : T.style === 'rock' ? ART.rock : T.style === 'library' ? (T.lib.wall === 'shelf' ? ART.books : ART.crate) : ART.edge[G.map.D.theme].b[0]; spr(i, x - (i.width >> 1), y - i.height + 4, (e.cx + e.cy) & 1); }
    if (e.type === 'brazier') { shadow(x, y, 8); spr(ART.brazier, x - 10, y - 19); } return;
  }
  if (e.gone) { shadow(x, y, e.def.boss ? 14 : 7); g.fillStyle = '#6a5040'; for (let i = 0; i < 7; i++) { const a = i * 2.4 + G.t * 3, q = (e.def.boss ? 14 : 7) * (.4 + hash2(i, G.t * 8 | 0) * .7); g.fillRect(R(x + Math.cos(a) * q), R(y + Math.sin(a) * q * .6 - 2), 2, 2); } e._s = null; return; }
  const person = e.type === 'shade' || e.type === 'master'; let img;
  if (person) { const set = heroSet(e.type), mv2 = e.s === 'idle' || e.s === 'dash'; img = set[e.dir === 'up' ? 'up' : e.dir === 'down' ? 'down' : 'side'][mv2 ? (e.anim * 7 | 0) & 3 : 0]; }
  else { const sp = (e.def.fps || 3) * (e.s === 'charge' || e.s === 'dash' || e.s === 'flee' ? 3 : 1); img = ART[e.type][(e.anim * sp | 0) & 1]; if (e.type === 'rooter') img = ART.rooter[e.s === 'wind' ? 1 : 0]; if (e.type === 'soot') img = ART.soot[e.s === 'hop' ? 0 : (e.anim * 3 | 0) & 1]; if (e.type === 'knight') img = ART.knight[e.s === 'walk' ? (e.anim * 4 | 0) & 1 : 0]; }
  const k = e.wanted ? 1.9 : e.elite ? 1.35 : e.small ? .7 : 1, w = img.width * k, h = img.height * k; let sx = x - w / 2, sy = y - h + 3 - e.z;
  if ((e.s === 'wind' || e.s === 'fuse') && !(e.freeze > 0)) sx += Math.sin(G.t * 60) * .8;
  let al = 1; if (e.type === 'wraith' && e.s !== 'wind' && e.s !== 'rest') al = clamp(1.25 - hyp(e.x - G.p.x, e.y - G.p.y) / 95, .12, .9);
  e._s = { sx, sy, img, k, w, flip: e.flip && e.type !== 'thorn' };
  shadow(x, y, e.def.boss ? Math.round(e.r * (e.type === 'thorn' ? 1.4 : .9)) : Math.max(4, e.r));
  const dr = (im, a2) => { g.globalAlpha = a2; if (e._s.flip) { g.save(); g.translate(R(sx) + w, R(sy)); g.scale(-1, 1); g.drawImage(im, 0, 0, w, h); g.restore(); } else g.drawImage(im, R(sx), R(sy), w, h); g.globalAlpha = 1; };
  if (e.elite) { const c = tint(img, e.ward ? '#ffe88a' : e.mod ? MODS[e.mod].col : '#c04a9a'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.globalAlpha = .7; g.save(); if (e._s.flip) { g.translate(R(sx) + w + a, R(sy) + b); g.scale(-1, 1); g.drawImage(c, 0, 0, w, h); } else g.drawImage(c, R(sx) + a, R(sy) + b, w, h); g.restore(); } }
  dr(img, al);
  if (e.haste > 0 && (G.t * 10 | 0) & 1) dr(tint(img, '#c8e4ff'), .3);
  if (e.freeze > 0) dr(tint(img, '#9adfff'), .55);
  if (e.root > 0) { g.fillStyle = '#5f9a4a'; for (let i = -2; i <= 2; i++) g.fillRect(R(x + i * e.r * .45), R(y - 3 - (i & 1) * 2), 2, 6); }
}

function render() {
  const m = G.map, p = G.p, C = G.cam, W = G.W, H = G.H; if (!m) return;
  const sk = G.shake, ox = R(C.x + (sk ? rand(-sk, sk) * .6 : 0)), oy = R(C.y + (sk ? rand(-sk, sk) * .6 : 0)), playing = G.mode !== 'title';
  // 하늘과 바닥
  g.fillStyle = m.D.style === 'spire' ? '#3a2c62' : '#0c0f20'; g.fillRect(0, 0, W, H);
  if (m.D.style === 'spire') {
    for (let y = 0; y < H; y += 4) { g.fillStyle = `rgba(${150 - y * .2 | 0},90,150,${(y / H * .42).toFixed(3)})`; g.fillRect(0, y, W, 4); }
    for (let i = 0; i < 90; i++) { const z = .1 + hash2(i, 1) * .35, x = ((hash2(i, 2) * 900 - ox * z) % (W + 20) + W + 20) % (W + 20), y = ((hash2(i, 3) * 700 - oy * z) % (H + 20) + H + 20) % (H + 20); g.fillStyle = hash2(i, 4) > .8 ? '#b8a8e0' : '#6a5a98'; const q = hash2(i, 5) > .85 ? 2 : 1; g.fillRect(x | 0, y | 0, q, q); }
  }
  g.drawImage(m.ground, -ox, -oy);
  // 바닥 효과
  for (const h of G.haz) if (h.k === 'pool') { const x = h.x - ox, y = h.y - oy, r = h.r * clamp((h.age || 0) / .7, .2, 1) * clamp(h.t * 2, 0, 1); for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j); g.fillStyle = h.c === 'fire' ? (j < -r * .4 ? '#d0602e' : '#8a3020') : j < -r * .5 ? '#2a2c5c' : '#0c0d22'; g.fillRect(R(x - w), R(y + j * .75), R(w * 2), 1); } }
  for (const f of G.fx) if (f.k === 'vine') { const x = f.x - ox, y = f.y - oy, a = clamp((f.max - f.t) * 2, 0, 1); g.globalAlpha = a; for (let i = 0; i < 26; i++) { const b = i * 2.4, r = f.r * Math.sqrt((i + 1) / 26), gr = clamp(f.t * 6 - i * .1, 0, 1), hh = (5 + hash2(i, 3) * 8) * gr; g.fillStyle = i & 1 ? '#5f9a4a' : '#8fe07a'; const bx = R(x + Math.cos(b) * r), by = R(y + Math.sin(b) * r * .8); g.fillRect(bx, R(by - hh), 2, R(hh)); g.fillRect(bx - 1, R(by - hh), 1, 2); } g.globalAlpha = 1; }
  ROOM.floor(ox, oy);
  // y 정렬 목록
  const L = [];
  for (const q of m.props) { const x = q.x - ox, y = q.y - oy; if (x > -60 && x < W + 60 && y > -10 && y < H + 100) L.push([q.y, 0, q]); }
  for (const e of G.ents) if (playing || e.prop) L.push([e.y, 1, e]);
  for (const l of m.lamps) L.push([l.y, 2, l]); for (const c of m.chests) L.push([c.y, 3, c]); for (const n of m.npcs) L.push([n.y, 4, n]);
  for (const n of m.notes) if (!S.pages[n.id]) L.push([n.y, 5, n]); if (m.cat && S.quests.cat && !S.quests.cat.found) L.push([m.cat.y, 6, m.cat]);
  for (const w of m.ways) if (!w.show || w.show()) L.push([w.prize ? w.y - 1 : w.deep || w.down ? w.y - 200 : w.y, 11, w]); for (const c of m.candles) L.push([c.y, 12, c]);
  if (m.gateClosed) for (const [x, y] of m.gate) L.push([y * TS + 15, 7, [x, y]]);
  for (const d of G.drops) L.push([d.y, 8, d]); if (playing && G.mode !== 'dead') L.push([p.y, 9, p]);
  for (const f of G.fx) if (f.k === 'ghost') L.push([f.y - 1, 10, f]);
  if (G.ev && playing) L.push([G.ev.y, 13, G.ev]); for (const r of G.rooms || []) L.push([r.y, 14, r]); L.sort((a, b) => a[0] - b[0]);
  for (const [, k, o] of L) {
    const x = (o.x ?? 0) - ox, y = (o.y ?? 0) - oy;
    if (k === 0) { const i = o.img, a = o.tree && playing && p.y < o.y && o.y - p.y < 46 && Math.abs(o.x - p.x) < 20 ? .42 : 1; spr(i, x - (i.width >> 1), y - i.height + 2, o.flip, a); }
    else if (k === 1) drawEnemy(o, ox, oy);
    else if (k === 2) { if (onScr(x, y)) { shadow(x, y, 6); spr(ART.lamp[S.lamps[o.id] ? 1 : 0], x - 8, y - 34); } }
    else if (k === 3) spr(ART.chest[S.chests[o.id] ? 1 : 0], x - 9, y - 14);
    else if (k === 4) { if (!npcOn(o)) continue; shadow(x, y, o.id === 'catnpc' ? 4 : 5); if (o.id === 'catnpc') spr(ART.cat, x - 7, y - 11); else spr(ART.npc[o.id][o.dir][0], x - 8, y - 20 + (Math.sin(G.t * 2 + o.x) > .6 ? 1 : 0), o.flip); }
    else if (k === 5) spr(ART.note, x - 7, y - 9 + Math.sin(G.t * 3) * 1.5);
    else if (k === 6) { shadow(x, y, 4); spr(ART.cat, x - 7, y - 11); }
    else if (k === 7) { const i = ART.gate[m.D.theme] || ART.gate.forest; spr(i, o[0] * TS - 2 - ox, o[1] * TS - 9 - oy, (o[0] + o[1]) & 1); }
    else if (k === 8 && o.k === 'gear') { const i = ICV[iconOf(o.v)]; shadow(x, y, 6); spr(i, x - 10, y - 21 - o.z - Math.sin(G.t * 3) * 1.5); }
    else if (k === 8) { const i = { coin: ART.coin, oil: ART.oild, heart: ART.heart, shard: ART.shardi }[o.k]; shadow(x, y, 2); spr(i, x - (i.width >> 1), y - i.height - o.z + 1); }
    else if (k === 9) drawPlayer(p, x, y);
    else if (k === 10) { const al = .5 * (1 - o.t / o.max); if (o.img) { const i = tint(o.img, o.c), w = i.width * o.k2, h = i.height * o.k2; g.globalAlpha = al; if (o.flip) { g.save(); g.translate(R(x + w / 2), R(y - h + 3)); g.scale(-1, 1); g.drawImage(i, 0, 0, w, h); g.restore(); } else g.drawImage(i, R(x - w / 2), R(y - h + 3), w, h); g.globalAlpha = 1; } else { const i = tint(heroSet(o.who)[o.dir][o.f], o.c || '#7fa4d4'); spr(i, x - 8, y - 20, o.flip && o.dir === 'side', al); } }
    else if (k === 11) {
      if (o.deep || o.down || o.cave) { const boss = o.down && m.D.boss, hide = boss && (!G.bossEnt || G.bossEnt.hp > 0); if (!hide) spr(ART.hole, x - 20, y - 14); }
      else if (o.back || o.leave) spr(ART.arch, x - 20, y - 40);
      else if (o.prize) { shadow(x, y, 12); spr(ART.bigchest[G.prizeOpen ? 1 : 0], x - 13, y - 22); }
    }
    else if (k === 13) EVENT.draw(ox, oy);
    else if (k === 14) ROOM.draw(o, ox, oy);
    else if (k === 12) { shadow(x, y, 6); spr(ART.candles[o.on ? 1 : 0], x - 11, y - 23); }
  }
  lighting(m, p, ox, oy, playing);
  glow(m, p, ox, oy, playing);
  if (G.fade > 0) { g.fillStyle = `rgba(6,7,18,${clamp(G.fade, 0, 1)})`; g.fillRect(0, 0, W, H); }
}

function drawPlayer(p, x, y) {
  if (p.inv > 0 && p.dashT <= 0 && p.hurtT <= 0 && (G.t * 18 | 0) & 1 && G.mode === 'play' && p.lampT <= 0) { shadow(x, y, 5); return; }
  shadow(x, y, 5); const i = heroSet()[p.dir][p.walk ? (p.walk * 8 | 0) & 3 : 0], fl = p.flip && p.dir === 'side', behind = p.dir === 'up';
  const weap = () => { if (p.atkT > 0 && p.swing) { const s = p.swing, u = 1 - clamp(p.atkT / .2, 0, 1), a = s.a + s.side * (u - .5) * s.arc, r = p.st.w.range * .72, c = p.st.w.col; for (let q = 5; q < r; q++) { g.fillStyle = q > r * .55 ? c : '#6a4c50'; g.fillRect(R(x + Math.cos(a) * q), R(y - 7 + Math.sin(a) * q * .9), 2, q > r * .75 && p.st.w.base === 'hammer' ? 5 : 2); } } };
  if (behind) weap(); spr(p.hurtT > .12 ? tint(i, '#ffffff') : i, x - 8, y - 20, fl); if (!behind) weap(); JOB.draw(p, x, y);
}
function handPos(p) { const b = Math.sin(G.t * 6) * .6; return p.dir === 'side' ? [p.x + (p.flip ? -6 : 6), p.y - 6 + b] : p.dir === 'down' ? [p.x + 6, p.y - 6 + b] : [p.x - 6, p.y - 7 + b]; }

function lighting(m, p, ox, oy, playing) {
  const W = G.W, H = G.H; let [r0, g0, b0] = ZONES[m.id].amb; const fog = (m.T.light || 1) * (m.D.rule === 'dark' ? .55 : 1); if (m.D.rule === 'dark') { r0 *= .6; g0 *= .6; b0 *= .7; } if (G.toll > 0) { r0 *= 1.15; b0 *= .8; }
  if (m.id === 'hub') { const n = seeds() * 5; r0 += n * 1.5; g0 += n; b0 += n * .4; }
  if (S.flags.ending) { G.dawn = Math.min(1, (G.dawn || 0) + .004); const t = m.id === 'hub' ? G.dawn : G.dawn * .35; r0 = lerp(r0, 238, t); g0 = lerp(g0, 222, t); b0 = lerp(b0, 214, t); } else G.dawn = 0;
  if (G.snuff > 0) { r0 *= .35; g0 *= .35; b0 *= .45; }
  lg.globalCompositeOperation = 'source-over'; lg.fillStyle = `rgb(${r0 | 0},${g0 | 0},${b0 | 0})`; lg.fillRect(0, 0, W, H); lg.globalCompositeOperation = 'lighter';
  const li = (x, y, r, c) => { x -= ox; y -= oy; if (x < -r || y < -r || x > W + r || y > H + r) return; const s = lightSprite(r, c), q = s.width >> 1; lg.drawImage(s, R(x) - q, R(y) - q); };
  const fl = s => 1 + .035 * Math.sin(G.t * 7 + s) + .02 * Math.sin(G.t * 13 + s * 2);
  for (const l of m.lights) li(l.x, l.y, l.r * fl(l.x), l.c);
  VIG.light(li, fl);
  for (const l of m.lamps) if (S.lamps[l.id]) li(l.x, l.y - 24, 104 * fl(l.x), '255,205,130');
  if (m.great) { const n = S.flags.ending === 'name' ? 12 : S.flags.ending ? 0 : seeds(); if (n) li(m.great.x, m.great.y - 58, (50 + Math.min(n, 9) * 14) * fl(1), '255,205,130'); }
  for (const e of G.ents) if (e.type === 'brazier' && e.lit) li(e.x, e.y - 14, 78 * fl(e.x), '255,170,90');
  if (playing && G.mode !== 'dead') {
    const st = p.st, f = clamp(S.oil / (st.maxoil * .6), 0, 1), [hx, hy] = handPos(p), r = (G.snuff > 0 ? .5 : 1) * st.light * (S.oil <= 0 ? 24 : 52 + 48 * f) * fog * fl(0); li(hx, hy, r, '215,176,118'); li(hx, hy, r * .45, '50,34,16');
  }
  EVENT.light(li); ROOM.light(li); for (const l of m.candles) li(l.x, l.y - 18, (l.on ? 96 : 22) * fl(l.x), l.on ? '255,205,130' : '70,70,110');
  for (const w of m.ways) { if (w.show && !w.show()) continue; const on = w.down ? (!m.D.boss || G.bossEnt && G.bossEnt.hp <= 0) && !DELVE.shut() : !w.well; if (on) li(w.x, w.y - 12, 46, w.cave ? '90,100,170' : w.prize ? '240,190,90' : '150,150,230'); }
  if (G.boss) li(G.boss.x, G.boss.y - 16, G.snuff > 0 ? 30 : 70, '150,90,120');
  for (const s of G.shots) li(s.x, s.y, s.me ? 46 : 18, s.me ? '255,170,80' : '150,130,120');
  for (const f of G.fx) { const u = 1 - f.t / f.max; if (f.k === 'flash') li(f.x, f.y, f.r * (.5 + u * .5), f.c.split(',').map(v => v * u | 0).join()); if (f.k === 'boom') li(f.x, f.y, f.r * 2.6, f.c.split(',').map(v => (v * Math.ceil(u * 6) / 6) | 0).join()); if (f.k === 'wave') li(f.x, f.y, f.r * 1.4, '120,90,170'); if (f.k === 'fall') li(f.x, f.y, 34, '190,140,60'); if (f.k === 'frost') li(f.x, f.y, 100, '110,170,220'); if (f.k === 'vine') li(f.x, f.y, 60, '70,130,60'); }
  for (const h of G.haz) if (h.k === 'cut') li(h.x, h.y, 40, '190,180,150'); else if (h.k === 'fire' || h.c === 'fire') li(h.x, h.y, 30, '200,100,40'); else if (h.k === 'spin' && h.w0 <= 0) for (let i = 0; i < h.n; i++) { const a = h.a + i / h.n * TAU; for (let q = 30; q < h.len; q += 44) li(h.x + Math.cos(a) * q, h.y + Math.sin(a) * q, 34, h.c); }
  for (const d of G.drops) if (d.k === 'gear') li(d.x, d.y - 8, 40, RARITY[d.v.r].glow); else if (d.k !== 'coin') li(d.x, d.y, 14, '110,80,50');
  g.globalCompositeOperation = 'multiply'; g.drawImage(LC, 0, 0); g.globalCompositeOperation = 'source-over';
}

function glow(m, p, ox, oy, playing) {
  const add = (x, y, r, c, a) => { x -= ox; y -= oy; if (!onScr(x, y, r)) return; const s = lightSprite(r, c); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(s, R(x) - (s.width >> 1), R(y) - (s.width >> 1)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  for (const l of m.lights) if (l.flame) { const y = l.fy === 0 ? l.y - 4 : l.y - 1; flame(l.x - ox, y - oy, 3, undefined, undefined, undefined, l.x); add(l.x, l.y - 3, 20, '255,170,90', .3); }
  VIG.draw(ox, oy, add); ROOM.glow(ox, oy, add);
  for (const l of m.lamps) if (S.lamps[l.id]) { flame(l.x - ox, l.y - 22 - oy, 5, undefined, undefined, undefined, l.x); add(l.x, l.y - 25, 36, '255,190,100', .38); } else if ((G.t + l.x) % 2 < 1 && onScr(l.x - ox, l.y - oy)) { g.fillStyle = '#8a90d0'; g.fillRect(R(l.x - ox), R(l.y - 25 - oy), 1, 1); }
  for (const l of m.candles) if (l.on) { flame(l.x - ox, l.y - 17 - oy, 4, undefined, undefined, undefined, l.x); add(l.x, l.y - 19, 30, '255,190,100', .38); } else if ((G.t + l.x) % 1.6 < .8) { g.fillStyle = '#b8c0ff'; g.fillRect(R(l.x - ox), R(l.y - 22 - oy), 2, 2); }
  for (const w of m.ways) { if (w.show && !w.show()) continue; const pz = w.prize && G.prizeOpen, up = w.down && G.run && G.run.kind === 'deep' && G.run.n >= 30 && G.bossEnt && G.bossEnt.hp <= 0; if (pz || up || w.back || w.leave) { const x = R(w.x - ox), y = R(w.y - oy); if (pz || up) for (let j = 0; j < 90; j++) { g.globalAlpha = (1 - j / 90) * .4; g.fillStyle = '#ffe9a0'; const q = 8 + Math.sin(G.t * 3 + j * .2) * 2; g.fillRect(x - q, y - j, q * 2, 1); } g.globalAlpha = 1; add(w.x, w.y - 14, 34, pz || up ? '255,220,140' : '140,160,255', .3); } else if (w.deep || w.down || w.cave) add(w.x, w.y, 30, '140,160,255', .14 + .06 * Math.sin(G.t * 2)); }
  if (m.great) { const n = S.flags.ending === 'name' ? 12 : S.flags.ending ? 0 : seeds(); if (n) { flame(m.great.x - ox, m.great.y - 50 - oy, 4 + n); add(m.great.x, m.great.y - 58, 40 + n * 4, '255,190,100', .4); } }
  for (const e of G.ents) {
    if (e.type === 'brazier' && e.lit) { flame(e.x - ox, e.y - 14 - oy, 8, undefined, undefined, undefined, e.x); add(e.x, e.y - 16, 30, '255,150,70', .35); }
    if (e.prop || !playing || !e._s || !onScr(e.x - ox, e.y - oy, 80)) continue; const s = e._s;
    // 어둠 속의 눈
    const ey = ART.eyes[e.type]; if (ey && !(e.freeze > 0)) { g.fillStyle = e.s === 'wind' || e.s === 'fuse' ? '#ffffff' : e.def.eye || (e.cf && e.cf.c) || (e.type === 'libr' ? '#9adfff' : '#ffcf5a'); for (const [x, y] of ey) g.fillRect(R(s.sx + (s.flip ? s.w - (x + 1) * s.k : x * s.k)), R(s.sy + y * s.k), Math.ceil(s.k), Math.ceil(s.k)); }
    if (e.type === 'shade' && e.dir !== 'up') { g.fillStyle = '#ff5a6a'; const b = R(s.sy) + 11; e.dir === 'down' ? (g.fillRect(R(s.sx + 6 * s.k), b, 1, 1), g.fillRect(R(s.sx + 9 * s.k), b, 1, 1)) : g.fillRect(R(s.flip ? s.sx + 5 * s.k : s.sx + 10 * s.k), b, 1, 1); }
    if (e.type === 'master') { const hx = e.x + (e.flip ? -8 : 8) - ox, hy = e.y - 8 - e.z - oy; flame(hx, hy, 4, '#8a5ad0', '#c8a0ff', '#ffffff'); add(e.x + (e.flip ? -8 : 8), e.y - 10 - e.z, 22, '150,90,220', .45); }
    if (e.flash > 0) { const im = tint(s.img, '#ffffff'), h = s.img.height * s.k; g.save(); if (s.flip) { g.translate(R(s.sx) + s.w, R(s.sy)); g.scale(-1, 1); g.drawImage(im, 0, 0, s.w, h); } else g.drawImage(im, R(s.sx), R(s.sy), s.w, h); g.restore(); }
    if ((e.s === 'wind' || e.s === 'fuse') && !(e.freeze > 0)) { if ((G.t * 14 | 0) & 1) { g.globalAlpha = .4; const im = tint(s.img, '#ff7a6a'), h = s.img.height * s.k; g.save(); if (s.flip) { g.translate(R(s.sx) + s.w, R(s.sy)); g.scale(-1, 1); g.drawImage(im, 0, 0, s.w, h); } else g.drawImage(im, R(s.sx), R(s.sy), s.w, h); g.restore(); g.globalAlpha = 1; } drawNum(g, '!', e.x - ox + 1, s.sy - 8, '#ff6a5a'); }
    if ((['shade', 'master', 'knight', 'wolf', 'beetle', 'vixen', 'thief'].includes(e.type) || e.mv === 'charge') && e.s === 'wind') { const a = e.a ?? 0, n = e.def.boss && e.type !== 'master' ? 130 : e.type === 'knight' ? 95 : 78; for (let i = 12; i < n; i += 5) { g.fillStyle = '#ff6a5a'; g.fillRect(R(e.x + Math.cos(a) * i - ox), R(e.y - 4 + Math.sin(a) * i - oy), 2, 2); } }
    if (e.ward) ringPx(e.x - ox, s.sy + s.img.height * s.k / 2, s.w * .62, (G.t * 8 | 0) & 1 ? '#fff0a0' : '#f0d060', .95, 2);
    if (!e.def.boss && e.hp < e.max) { const w = e.elite ? 26 : 16, x = R(e.x - ox - w / 2), y = R(s.sy - 3); g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, 4); g.fillStyle = '#4a2438'; g.fillRect(x, y, w, 2); g.fillStyle = e.elite ? (e.mod ? MODS[e.mod].col : '#d86ab8') : '#e8646a'; g.fillRect(x, y, Math.ceil(w * e.hp / e.max), 2); }
  }
  // 예고
  for (const h of G.haz) {
    const x = h.x - ox, y = h.y - oy;
    if (h.k === 'circle') { const u = 1 - h.t / h.T; g.fillStyle = 'rgba(255,80,70,.16)'; for (let j = -h.r; j <= h.r; j++) { const w = Math.sqrt(h.r * h.r - j * j) * u; g.fillRect(R(x - w), R(y + j * .8 * u), R(w * 2), 1); } ringPx(x, y, h.r, (G.t * 16 | 0) & 1 ? '#ff8a6a' : '#ff5a5a'); }
    if (h.k === 'line') { const u = 1 - h.t / h.T; g.save(); g.translate(R(x), R(y)); g.rotate(h.a); g.fillStyle = `rgba(${h.c},.13)`; g.fillRect(0, -h.w / 2, h.len, h.w); g.fillStyle = `rgba(${h.c},.3)`; g.fillRect(0, -h.w / 2 * u, h.len, h.w * u); g.fillStyle = `rgba(${h.c},.75)`; g.fillRect(0, -h.w / 2, h.len, 1); g.fillRect(0, h.w / 2, h.len, 1); g.restore(); }
    if (h.k === 'cut') { drawCut(h, ox, oy); continue; }
    if (h.k === 'ring') { const a = h.r / h.max; for (let i = 0; i < 4; i++) ringPx(x, y, h.r - i * 1.6, ['#fff0c0', '#ffc86a', '#e88a4a', '#8a4a5a'][i], .87, a > .5 ? 1.2 : 1); }
    if (h.k === 'spin') for (let i = 0; i < h.n; i++) { const a = h.a + i / h.n * TAU, on = h.w0 <= 0, w = on ? h.w * (.85 + .15 * Math.sin(G.t * 30)) : 2; g.save(); g.translate(R(x), R(y)); g.rotate(a); g.fillStyle = `rgba(${h.c},${on ? .42 : (G.t * 14 | 0) & 1 ? .8 : .35})`; g.fillRect(8, -w / 2, h.len, w); if (on) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(8, -w / 6, h.len, w / 3); } g.restore(); }
    if (h.k === 'pool' && h.c === 'fire') for (let i = 0; i < 3; i++) flame(x + Math.cos(i * 2.1) * h.r * .5, y + Math.sin(i * 2.1) * h.r * .35 + 2, 4 * clamp(h.t, .2, 1), undefined, undefined, undefined, h.x + i * 5);
    if (h.k === 'fire') flame(x, y + 3, 5 * clamp(h.t * 2, .2, 1), undefined, undefined, undefined, h.x * 3);
    if (h.k === 'pool' && (h.age || 0) < .7) ringPx(x, y, h.r, h.c === 'fire' ? '#ffb04a' : '#8a90ff', .75, 2);
  }
  // 장비 빛기둥: 등급이 높을수록 높다
  for (const d of G.drops) if (d.k === 'gear') { const R0 = RARITY[d.v.r], x = R(d.x - ox), y = R(d.y - oy), h = 26 + d.v.r * 18; for (let j = 0; j < h; j++) { g.globalAlpha = (1 - j / h) * (.34 + .08 * Math.sin(G.t * 4)); g.fillStyle = R0.col; const w = j < h * .5 ? 3 : 1; g.fillRect(x - (w >> 1), y - 22 - j, w, 1); } g.globalAlpha = 1; add(d.x, d.y - 10, 22, R0.glow, .4); }
  // 발사체
  for (const s of G.shots) {
    const x = R(s.x - ox), y = R(s.y - oy); add(s.x, s.y, s.me ? 18 : 10, s.me ? '255,160,70' : '200,150,120', .5);
    if (s.k === 'ember') { flame(x, y + 3, s.me ? 7 : 5); continue; } g.fillStyle = INK; g.fillRect(x - 3, y - 2, 6, 4); g.fillRect(x - 2, y - 3, 4, 6); g.fillStyle = s.c; g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 1, 1);
  }
  // 효과
  for (const f of G.fx) {
    const u = f.t / f.max;
    if (f.k === 'slash' || f.k === 'claw') {
      const bx = (f.k === 'slash' ? p.x : f.x) - ox, by = (f.k === 'slash' ? p.y - 6 : f.y) - oy, sd = f.side || 1, n = Math.ceil(f.arc * f.r);
      for (let i = 0; i <= n; i++) { const q = i / n; if (q > u * 1.7 + .25) continue; const fade = clamp(1 - (u * 1.5 - q * .6), 0, 1); if (fade <= 0) continue; const a = f.a + sd * (q - .5) * f.arc, th = Math.sin(q * Math.PI) * (f.fin ? 8 : 5.5) * fade + .6; for (let k = 0; k < th; k++) { const r = f.r - k; g.fillStyle = k < 1.2 ? '#ffffff' : f.c; g.globalAlpha = k < 1.2 ? fade : fade * .65; g.fillRect(R(bx + Math.cos(a) * r), R(by + Math.sin(a) * r * .92), 1, 1); } } g.globalAlpha = 1;
    }
    if (f.k === 'boom') { const x = f.x - ox, y = f.y - oy; add(f.x, f.y, f.r * (1 + u * .5), f.c, .8 * (1 - u)); ringPx(x, y, f.r * (.4 + u * .7), '#fff0c0', 1); ringPx(x, y, f.r * (.3 + u * .7), '#ff9a4a', 1); }
    if (f.k === 'frost') { const x = f.x - ox, y = f.y - oy, r = f.r * Math.min(1, u * 2); ringPx(x, y, r, '#e8fbff', .85); ringPx(x, y, r - 2, '#9adfff', .85); g.globalAlpha = 1 - u; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, h = 4 + (i % 3) * 4; g.fillStyle = i & 1 ? '#9adfff' : '#ffffff'; g.fillRect(R(x + Math.cos(a) * r * .92), R(y + Math.sin(a) * r * .8 - h), 2, h); } g.globalAlpha = 1; }
    if (f.k === 'spike') { const x = f.x - ox, y = f.y - oy, h = Math.sin(Math.min(1, u * 1.6) * Math.PI) * 22; for (let i = -2; i <= 2; i++) for (let j = 0; j < h * (1 - Math.abs(i) * .22); j++) { const w = Math.max(1, 4 - j / h * 4 | 0); g.fillStyle = j > h * .6 ? '#e8d8a8' : '#7a5048'; g.fillRect(R(x + i * 6 + j * i * .15 - w / 2), R(y - j + Math.abs(i) * 2), w, 1); } }
    if (f.k === 'beam') { g.save(); g.translate(R(f.x - ox), R(f.y - oy)); g.rotate(f.a); g.fillStyle = `rgba(${f.c},${.8 * (1 - u)})`; const w = f.w * (1 - u * .6); g.fillRect(0, -w / 2, f.len, w); g.fillStyle = `rgba(255,255,255,${.9 * (1 - u)})`; g.fillRect(0, -w / 5, f.len, w / 2.5); g.restore(); }
    if (f.k === 'wave') { const x = f.x - ox, y = f.y - oy, q = f.r * Math.min(1, u * 1.6); g.globalAlpha = 1 - u; ringPx(x, y, q, '#ffffff', .88); ringPx(x, y, q - 2, '#d0b0ff', .88); ringPx(x, y, q - 4, '#9a70e0', .88); g.globalAlpha = 1; }
    if (f.k === 'puff') { const x = f.x - ox, y = f.y - oy; g.globalAlpha = 1 - u; ringPx(x, y, f.r * (.6 + u * .6), '#d8d0e8', .8); ringPx(x, y, f.r * (.4 + u * .6), '#9a90b0', .8); g.globalAlpha = 1; }
    if (f.k === 'lob') { const q = u, x = lerp(f.x0, f.x, q) - ox, y = lerp(f.y0, f.y, q) - oy - Math.sin(q * Math.PI) * 46; g.fillStyle = INK; g.fillRect(R(x) - 3, R(y) - 3, 7, 7); g.fillStyle = '#5a5a78'; g.fillRect(R(x) - 2, R(y) - 2, 5, 5); g.fillStyle = (G.t * 20 | 0) & 1 ? '#ffe08a' : '#ff7a3a'; g.fillRect(R(x) + 1, R(y) - 5, 2, 2); }
    if (f.k === 'fall' && f.t > 0) { const q = 1 - u, x = f.x - ox + q * 60, y = f.y - oy - q * 150; for (let k = 0; k < 14; k++) { g.globalAlpha = 1 - k / 14; g.fillStyle = k < 4 ? '#ffffff' : k < 9 ? '#ffd86a' : '#f08a3a'; g.fillRect(R(x + k * 2), R(y - k * 5), k < 5 ? 4 : 2, 4); } g.globalAlpha = 1; }
    if (f.k === 'flash') add(f.x, f.y, f.r * (.4 + u * .6), f.c, .7 * (1 - u));
  }
  for (const q of G.parts) { const a = 1 - q.t / q.max; g.globalAlpha = q.glow ? a : a * .8; g.fillStyle = q.c; g.fillRect(R(q.x - ox), R(q.y - oy), q.s, q.s); } g.globalAlpha = 1;
  // 손등
  if (playing && G.mode !== 'dead') { const [hx, hy] = handPos(p), x = R(hx - ox), y = R(hy - oy), on = S.oil > 0; g.fillStyle = INK; g.fillRect(x - 2, y - 3, 5, 7); g.fillStyle = on ? '#ffc05a' : '#3a3c60'; g.fillRect(x - 1, y - 1, 3, 4); if (on) { g.fillStyle = '#fff6d8'; g.fillRect(x, y, 1, 2); add(hx, hy, 24, '255,180,90', .4); } g.fillStyle = '#b4a070'; g.fillRect(x - 1, y - 2, 3, 1); }
  // 공기
  const W = G.W, H = G.H, air = m.T.air, AIR = { fly: [17, '#d8f08a'], mist: [10, '#c8dce8'], snow: [44, '#e8f4ff'], ash: [26, '#e0a070'], sand: [46, '#f0d8a0'], rise: [34, '#e0b8ff'] }[air] || [0];
  const blow = G.gust && G.gust.w <= 0 ? G.gust : null; if (blow) G.bx = (G.bx || 0) + .045 * 60 * 1.6; const bx = blow ? Math.cos(blow.a) * G.bx : 0, by = blow ? Math.sin(blow.a) * G.bx : 0;
  for (let i = 0; i < AIR[0] * (blow ? 3 : 1); i++) {
    const a = hash2(i, 11), b = hash2(i, 12), sp = .5 + hash2(i, 13); let x = a * 500 - ox, y = b * 400 - oy, al = clamp(Math.sin(G.t * sp * 1.6 + i * 3), 0, 1) * .85;
    if (air === 'snow') { x += Math.sin(G.t * sp + i) * 12; y += G.t * 18 * sp; al = .7; } else if (air === 'rise') { x += Math.sin(G.t * .5 + i) * 10; y -= G.t * 9 * sp; } else if (air === 'sand') { x -= G.t * 34 * sp; y += Math.sin(G.t * sp + i) * 8; al = .5; } else if (air === 'ash') { x += Math.sin(G.t * sp * .6 + i) * 14; y -= G.t * 6 * sp; } else { x += Math.sin(G.t * sp * .7 + i) * 26; y += Math.cos(G.t * sp * .5 + i * 2) * 18; }
    x += bx * (1 + sp); y += by * (1 + sp); x = ((x % (W + 60)) + W + 60) % (W + 60) - 30; y = ((y % (H + 40)) + H + 40) % (H + 40) - 20; if (al <= 0) continue; g.globalAlpha = al; g.fillStyle = AIR[1];
    if (blow) { for (let k = 0; k < 9; k++) g.fillRect((x - Math.cos(blow.a) * k * 2) | 0, (y - Math.sin(blow.a) * k * 2) | 0, 2, 1); } else if (air === 'mist') { g.globalAlpha = .05 + al * .05; for (let k = 0; k < 5; k++) g.fillRect((x - 30 + k * 7) | 0, (y + (k % 3) * 2) | 0, 40, 3); } else { g.fillRect(x | 0, y | 0, 1, 1); if (air === 'fly') { g.globalAlpha = al * .2; g.fillRect((x | 0) - 1, (y | 0) - 1, 3, 3); } }
  } g.globalAlpha = 1;
  for (const n of G.nums) drawNum(g, n.s, n.x - ox, n.y - oy - Math.min(1, n.t * 3.5) * 10, n.c);
  if (playing) for (const e of m.exits) { if (e.road && !REGIONS.some(r => REG[r].road === e.road && unlocked(r))) continue; const x = clamp((e.x + e.w / 2) * TS, 8, m.w * TS - 8), y = clamp((e.y + e.h / 2) * TS, 8, m.h * TS - 8); add(x, y, 44, '140,160,255', .16 + .05 * Math.sin(G.t * 2)); }
  if (playing && G.mode !== 'dead') GUIDE.draw(ox, oy);
}
