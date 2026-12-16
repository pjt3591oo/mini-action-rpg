'use strict';
// 무기 기술: 구른 직후에 베면 무기마다 다른 기술이 나간다. 방패와 껍질을 무시한다
const TECH_CD = 2.4;
const TECH = {
  poker: { name: '불씨 털기', desc: '앞으로 불씨를 흩뿌려 잠시 타게 한다', f(t) { t.cone(1.5, 1.6, .55); for (let i = -2; i <= 2; i++) for (const d of [22, 40]) t.fire(t.a + i * .3, d, .12); } },
  sickle: { name: '회오리 베기', desc: '둘레를 모두 베고 가까이 끌어당긴다', f(t) { t.cone(1.6, TAU, .9, { kb: -130 }); after(.14, () => t.live() && t.cone(1.6, TAU, .5, { kb: -60 })); } },
  spear: { name: '꿰뚫기', desc: '한 줄로 내달리며 지나간 적을 모두 찌른다', f(t) { const p = G.p; t.line(104, 22, 1.15); p.vx += Math.cos(t.a) * 430; p.vy += Math.sin(t.a) * 430; p.inv = Math.max(p.inv, .32); } },
  twin: { name: '가위질', desc: '눈앞을 다섯 번 잘라 낸다', f(t) { for (let i = 0; i < 5; i++) after(i * .075, () => t.live() && t.cone(1.25, 1.7, .3, { kb: 10, side: i & 1 ? -1 : 1 })); } },
  hook: { name: '끌어오기', desc: '멀리 걸어 코앞까지 끌고 온다. 걸린 적은 잠시 비틀거린다', f(t) { t.line(118, 26, 1.15, { pull: 1 }); } },
  axe: { name: '도끼 던지기', desc: '던진 도끼가 되돌아오며 두 번 벤다', f(t) { t.cut(.82, { v: 250, life: .42, r: 17, ret: 1, k2: 'axe' }); } },
  hammer: { name: '종 치기', desc: '땅을 울려 둘레를 비틀거리게 하고, 날아오는 것을 지운다', f(t) { t.ring(66, 1.2); } },
  needle: { name: '급소', desc: '가장 가까운 적 하나를 반드시 치명타로 찌른다', f(t) { t.stab(74, .85); } },
  star: { name: '별 가르기', desc: '초승달 같은 빛이 날아가며 모두 벤다', f(t) { t.cone(1, 2, .35); t.cut(.8, { v: 230, life: .72, r: 20, k2: 'star' }); } },
};
// 무기가 느릴수록 한 번이 크다: 같은 시간 베는 것의 0.9초어치를 1로 본다
function useTech(p, st, again) {
  const w = st.w, T = TECH[w.base], a = aim(), unit = 1.15 / w.cd * (again ? .5 : 1), x = () => p.x, y = () => p.y - 6; if (!again) { p.buf = 0; p.tw = 0; p.techCd = TECH_CD * (w.tr === 'breath' ? .5 : 1); if (w.tr === 'echo' && !again) after(.32, () => { if (G.mode === 'play' && S.hp > 0 && p === G.p && p.dashT <= 0) useTech(p, p.st, 1); }); p.atkCd = Math.max(w.cd, .34); p.atkT = .2; p.combo = 0; p.comboT = w.cd + .38; setFace(p, a); } p.swing = { a, arc: w.arc, side: 1 };
  const hitAll = (test, m, o = {}) => { let n = 0; for (const e of G.ents) if (e.hp > 0 && !e.gone) { const dx = e.x - x(), dy = e.y - 5 - y(), d = hyp(dx, dy), an = Math.atan2(dy, dx); if (test(dx, dy, d, an, e)) { const ka = o.pull ? an + Math.PI : an; if (hitEnemy(e, unit * m, ka, Object.assign({ tech: 1, kb: w.kb * 1.3 }, o, o.pull ? { kb: e.prop ? 0 : Math.min(620, d * 7) } : 0))) n++; if (!e.prop && !e.def.boss && (o.pull || o.stun)) e.stag = Math.max(e.stag || 0, o.stun || .55); } } return n; };
  T.f({
    a, live: () => G.mode === 'play' && S.hp > 0,
    cone(k, arc, m, o = {}) { const r = w.range * k; G.fx.push({ k: 'slash', a, arc: Math.min(arc, TAU * .98), r, t: 0, max: .2, c: w.col, side: o.side || 1, fin: 1 }); SND.play('swing3', { k: 1.1 }); hitAll((dx, dy, d, an, e) => d < r + e.r && (arc > 6 || d < e.r + 8 || Math.abs(angDiff(an, a)) < arc / 2 + e.r / Math.max(d, 1) * .8), m, o); },
    line(len, wd, m, o) { const rgb = [1, 3, 5].map(i => parseInt(w.col.slice(i, i + 2), 16)).join(); G.fx.push({ k: 'beam', x: p.x, y: p.y - 6, a, len, w: wd * .6, t: 0, max: .22, c: rgb }); SND.play('dash'); SND.play('swing3'); hitAll((dx, dy, d, an, e) => { const al = dx * Math.cos(a) + dy * Math.sin(a), pe = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); return al > -6 && al < len + e.r && pe < wd / 2 + e.r; }, m, o); },
    ring(r, m) { G.fx.push({ k: 'wave', x: p.x, y: p.y - 4, r, t: 0, max: .35 }); G.fx.push({ k: 'boom', x: p.x, y: p.y, r: r * .55, t: 0, max: .25, c: '232,194,122' }); SND.play('bell'); SND.play('boom'); shake(4); hitAll((dx, dy, d, an, e) => d < r + e.r, m, { stun: .8, kb: 120 }); const n = G.shots.length; G.shots = G.shots.filter(s => s.me || s.hard || hyp(s.x - p.x, s.y - p.y) > r + 8); if (n > G.shots.length) S.oil = Math.min(st.maxoil, S.oil + (n - G.shots.length) * 2); },
    stab(len, m) { let b = null, bd = len; for (const e of G.ents) if (!e.prop && e.hp > 0 && !e.gone) { const d = hyp(e.x - p.x, e.y - p.y) - e.r; if (d < bd) { bd = d; b = e; } } const g = b ? Math.atan2(b.y - p.y, b.x - p.x) : a; setFace(p, g); G.fx.push({ k: 'beam', x: p.x, y: p.y - 6, a: g, len: b ? bd + b.r + 10 : len, w: 5, t: 0, max: .2, c: '184,240,240' }); SND.play('swing3', { k: 1.5 }); if (b) { p.vx += Math.cos(g) * 160; p.vy += Math.sin(g) * 160; hitEnemy(b, unit * m, g, { tech: 1, crit: 1, kb: 60 }); } else hitAll((dx, dy, d, an, e) => e.prop && d < len && Math.abs(angDiff(an, g)) < .3, m); },
    fire(b, d, m) { const X = p.x + Math.cos(b) * d, Y = p.y + Math.sin(b) * d; if (!solidAt(X, Y, true)) G.haz.push({ k: 'fire', me: 1, x: X, y: Y, r: 11, t: 1.5, tick: rand(.3), m: m }); },
    cut(m, o) { SND.play('swing3', { k: .8 }); G.haz.push(Object.assign({ k: 'cut', me: 1, x: p.x + Math.cos(a) * 12, y: p.y - 6 + Math.sin(a) * 12, a, m: unit * m, hits: new Set(), T: o.life, c: w.col }, o)); },
  });
}
// 날아가는 기술의 움직임. 살아 있으면 true
function updCut(h, dt) {
  const p = G.p; if (h.back) { const a = Math.atan2(p.y - 6 - h.y, p.x - h.x), v = h.v * 1.25 * dt; h.x += Math.cos(a) * v; h.y += Math.sin(a) * v; if (hyp(p.x - h.x, p.y - 6 - h.y) < 12 || (h.life += dt) > 2) return false; }
  else { h.x += Math.cos(h.a) * h.v * dt; h.y += Math.sin(h.a) * h.v * dt; h.life -= dt; if (h.life <= 0 || solidAt(h.x, h.y + 4, true)) { if (!h.ret) { burst(h.x, h.y, 8, h.c, 50, 1); return false; } h.back = 1; h.life = 0; h.hits.clear(); } }
  for (const e of G.ents) if (e.hp > 0 && !e.gone && !h.hits.has(e) && hyp(e.x - h.x, e.y - 5 - h.y) < h.r + e.r) { h.hits.add(e); hitEnemy(e, h.m, h.back ? Math.atan2(p.y - e.y, p.x - e.x) : h.a, { tech: 1, kb: 70 }); }
  return true;
}
function drawCut(h, ox, oy) {
  const x = h.x - ox, y = h.y - oy; if (h.k2 === 'axe') { const b = G.t * 22; for (let i = -9; i <= 9; i++) { g.fillStyle = i > 3 ? '#e8ecf4' : '#8a5c40'; g.fillRect(R(x + Math.cos(b) * i), R(y + Math.sin(b) * i), i > 3 ? 4 : 2, i > 3 ? 4 : 2); } return; }
  const u = clamp(h.life / h.T, 0, 1); for (let i = -16; i <= 16; i++) { const q = i / 16, r = h.r, b = h.a + q * 1.35, w = (1 - q * q) * 5 * (.4 + u * .6); for (let j = 0; j < w; j++) { g.fillStyle = j < 1.5 ? '#ffffff' : h.c; g.globalAlpha = .35 + u * .6; g.fillRect(R(x + Math.cos(b) * (r - j) - Math.cos(h.a) * r * .6), R(y + Math.sin(b) * (r - j) - Math.sin(h.a) * r * .6), 2, 2); } } g.globalAlpha = 1;
}
