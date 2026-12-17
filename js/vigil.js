'use strict';
// 등 지키기: 불을 붙이면 어둠이 몰려온다. 어둠이 덤비는 방식은 네 가지이고, 지도마다 세 가지를 만난다
const VIGS = {
  wave: { name: '밀려오는 어둠', desc: '물결을 모두 물리치자' },
  hold: { name: '새는 빛', desc: '빛의 고리 안에서 버티자' },
  wick: { name: '흩어진 불씨', desc: '불씨 셋을 하나씩 등으로 가져오자' },
  nest: { name: '어둠의 둥지', desc: '둥지 셋을 부수자' },
};
const HOLD_R = 74;
const VIG = {
  // 같은 등은 다시 해도 같은 방식이다. 해가 바뀌면 달라진다
  kind(l) {
    if (!lampCount() && !yearOf() || l.secret) return 'wave'; const z = G.map.id, r = mulberry(LAND.base[z].seed + 7 + yearOf() * 131), L = Object.keys(VIGS);
    for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L[(+l.id.slice(-1) - 1) % 4];
  },
  start(l) {
    const first = !lampCount() && !yearOf(), t = G.tier, k = this.kind(l), v = G.vig = { l, k, n: 0, max: 3, wait: first ? 1.2 : .8, foes: [], el: !l.secret && GAME.litIn(G.map.id) === 2 };
    if (k === 'wave') v.max = first ? 1 : l.secret ? 1 : t < 1 ? 2 : 3;
    if (k === 'hold') { v.q = 0; v.need = 13 + Math.min(7, t * 1.1); v.gap = .6; }
    if (k === 'wick') { v.em = []; for (let i = 0; i < 3; i++) { const q = this.apart(l, v.em, 78, 150, 17); v.em.push({ x: q[0], y: q[1], t: 0 }); } v.gap = 1.5; }
    if (k === 'nest') { v.ne = []; for (let i = 0; i < 3; i++) { const q = this.apart(l, v.ne, 62, 128, 14), e = makeEnemy('nest', q[0], q[1]); e.awake = true; e.vig = 1; e.summon = 1; e.hx = e.x; e.hy = e.y; e.t = 1.2 + i * 1.3; G.ents.push(e); v.ne.push(e); GAME.poof(e.x, e.y); } }
    SND.play('vigil'); G.fx.push({ k: 'flash', x: l.x, y: l.y - 24, t: 0, max: .7, r: 90, c: '255,190,110' }); UI.banner(first ? '등 지키기' : VIGS[k].name, first ? '불이 자리 잡을 때까지 곁을 지키자' : VIGS[k].desc); UI.tip('vigil'); if (k !== 'wave') UI.tip('v_' + k);
  },
  // 서로 떨어진 자리. 좁은 곳이라 없으면 조건을 푼다
  apart(l, L, a, b, d) { let q = null; for (let i = 0; i < 12; i++) { const s = GAME.vigSpot(l, a, b, d, 24); if (!s) continue; q = s; if (L.every(o => hyp(o.x - s[0], o.y - s[1]) > 60)) return s; } return q || [G.p.x, G.p.y]; },
  alive: v => v.foes.filter(e => e.hp > 0),
  put(v, elite, at) {
    const l = v.l, mob = REG[regOf(G.map.id)].mob.filter(k => EN[k].spd || G.tier < 1), k = pick(mob), q = at || GAME.vigSpot(l), c = elite ? 2.4 : HEAVY[k] || 1; if (!q) return c;
    const e = makeEnemy(k, q[0], q[1], elite); e.awake = true; e.vig = 1; e.hx = l.x; e.hy = l.y + 16; e.t = rand(.5, 1); G.ents.push(e); v.foes.push(e); GAME.poof(q[0], q[1]); return c;
  },
  group(v, b, elite) { if (elite) b -= this.put(v, true); while (b > 0) b -= this.put(v, false); v.lim = 30; SND.play('wave'); shake(2); },
  // 오래 닿지 않는 적은 등 곁으로 불러온다
  call(v, dt) { if ((v.lim -= dt) > 0) return; v.lim = 12; for (const e of this.alive(v)) { const q = GAME.vigSpot(v.l); if (q) { GAME.poof(e.x, e.y); e.x = q[0]; e.y = q[1]; GAME.poof(e.x, e.y); } } },
  end(v) { for (const e of [...v.foes, ...(v.ne || [])]) if (e.hp > 0) { e.hp = 0; burst(e.x, e.y - 8, 10, '#6a5c98', 50); } G.ents = G.ents.filter(e => e.hp > 0); G.vig = null; },
  win(v) { this.end(v); GAME.light(v.l); },
  tick(dt) {
    const v = G.vig, p = G.p; if (!v || G.mode !== 'play') return; const l = v.l;
    if (hyp(p.x - l.x, p.y - l.y) > 250) { this.end(v); SND.play('no'); return UI.toast('너무 멀어졌다. 불씨가 꺼졌다'); }
    if ((v.wait -= dt) > 0 && v.k !== 'wave') return; this['t_' + v.k](v, dt, l, p);
  },
  t_wave(v, dt) {
    if (this.alive(v).length) { v.wait = .9; return this.call(v, dt); } if (v.wait > 0) return; if (v.n >= v.max) return this.win(v);
    v.n++; v.wait = .9; v.foes = []; const last = v.n === v.max; this.group(v, !lampCount() ? 3 : 3.4 + Math.min(4.2, G.tier * .8) + v.n * .6, last && (v.l.secret || v.el));
  },
  // 고리 안에 있는 동안만 불이 자란다. 적은 끊이지 않는다
  t_hold(v, dt, l, p) {
    const inn = hyp(p.x - l.x, (p.y - l.y) * 1.2) < HOLD_R; v.inn = inn; v.q = clamp(v.q + (inn ? dt : -dt * .25) / v.need, 0, 1); v.n = Math.floor(v.q * 3);
    const n = this.alive(v).length; if ((v.gap -= dt) <= 0 && n < 3 + Math.min(3, G.tier * .5)) { v.gap = n < 2 ? .7 : 1.9; this.put(v, false, GAME.vigSpot(l, 34, 80, 8, 30)); if (!v.s0) { v.s0 = 1; SND.play('wave'); } }
    if (v.el && v.q > .5) { v.el = false; this.put(v, true); SND.play('wave'); } v.lim = v.lim ?? 20; this.call(v, dt); if (v.q >= 1) this.win(v);
  },
  // 하나씩 들고 온다. 맞으면 떨어뜨린다
  t_wick(v, dt, l, p) {
    for (const e of v.em) { if (e.in) continue; e.t -= dt;
      if (e.on) { if (p.hurtT > .2) { e.on = 0; e.t = .7; e.x = p.x; e.y = p.y; SND.play('no'); UI.toast('불씨를 떨어뜨렸다'); } else if (hyp(p.x - l.x, p.y - l.y) < 30) { e.on = 0; e.in = 1; v.n++; SND.play('ember'); burst(l.x, l.y - 24, 18, '#ffd27a', 70, 1); this.group(v, 1.6 + Math.min(2.6, G.tier * .45), v.el && v.n === 2); } }
      else if (e.t <= 0 && hyp(p.x - e.x, p.y - e.y) < 15 && !v.em.some(o => o.on)) { e.on = 1; SND.play('candle'); burst(e.x, e.y - 6, 12, '#ffb04a', 60, 1); } }
    if (!v.s0) { v.s0 = 1; this.group(v, 2.4 + Math.min(3, G.tier * .5)); } if (v.n < 3) return; if (!this.alive(v).length) return this.win(v); this.call(v, dt);
  },
  // 둥지는 부술 때까지 그림자를 낳는다
  t_nest(v, dt) {
    const up = v.ne.filter(e => e.hp > 0); v.n = 3 - up.length; if (v.el && v.n >= 2) { v.el = false; this.put(v, true); SND.play('wave'); }
    if (!up.length) { if (!this.alive(v).length) return this.win(v); return this.call(v, dt); } v.lim = 8;
  },
  // 지금 걸어야 할 곳
  goal() {
    const v = G.vig, p = G.p; if (!v) return null; const near = L => L.sort((a, b) => hyp(a.x - p.x, a.y - p.y) - hyp(b.x - p.x, b.y - p.y))[0];
    if (v.k === 'wick' && v.n < 3) { if (v.em.some(e => e.on)) return [v.l.x, v.l.y + 14]; const e = near(v.em.filter(e => !e.in)); return [e.x, e.y]; }
    if (v.k === 'nest') { const e = near(v.ne.filter(e => e.hp > 0)); if (e) return [e.x, e.y]; } if (v.k === 'hold') return v.inn ? null : [v.l.x, v.l.y + 14];
    const f = near(this.alive(v)); return f && hyp(f.x - p.x, f.y - p.y) > 90 ? [f.x, f.y] : null; // 마지막 적을 찾아 헤매지 않게
  },
  light(li, fl) { const v = G.vig; if (!v) return; li(v.l.x, v.l.y - 24, (44 + 18 * v.n) * fl(3), '255,180,100'); if (v.k === 'hold') li(v.l.x, v.l.y, 106, '120,90,50'); for (const e of v.em || []) if (!e.in) li(e.on ? G.p.x : e.x, (e.on ? G.p.y - 24 : e.y - 4), 44 * fl(e.x), '255,180,90'); },
  draw(ox, oy, add) {
    const v = G.vig; if (!v) return; const l = v.l, busy = v.k === 'wave' && this.alive(v).length, k = v.n - (busy ? 1 : 0), n = v.max; flame(l.x - ox, l.y - 22 - oy, 2 + k, undefined, undefined, undefined, l.x); add(l.x, l.y - 25, 18 + k * 5, '255,190,100', .3);
    const x = R(l.x - ox - n * 5 + 2), y = R(l.y - 46 - oy);
    if (v.k === 'hold') { g.fillStyle = INK; g.fillRect(x - 1, y - 1, 30, 5); g.fillStyle = '#4a4c78'; g.fillRect(x, y, 28, 3); g.fillStyle = v.inn ? '#ffc05a' : '#b06a5a'; g.fillRect(x, y, Math.round(28 * v.q), 3); ringPx(l.x - ox, l.y - oy, HOLD_R + Math.sin(G.t * 3), v.inn ? '#ffc86a' : (G.t * 8 | 0) & 1 ? '#ff8a6a' : '#8a5a5a', 1 / 1.2, 2.5); }
    else for (let i = 0; i < n; i++) { g.fillStyle = INK; g.fillRect(x + i * 10 - 1, y - 1, 8, 5); g.fillStyle = i < k ? '#ffc05a' : '#4a4c78'; g.fillRect(x + i * 10, y, 6, 3); }
    for (const e of v.em || []) if (!e.in) { const X = e.on ? G.p.x : e.x, Y = e.on ? G.p.y - 22 : e.y + Math.sin(G.t * 4 + e.x) * 1.5; flame(X - ox, Y - oy, 5, undefined, undefined, undefined, e.x); add(X, Y - 4, 24, '255,170,80', .45); }
  },
};
AI.nest = (e, d, a) => { const v = G.vig; if (!v) { e.hp = 0; return; } if (e.s === 'wind') { if (e.t <= 0) { const X = e.x + Math.cos(a) * 18, Y = e.y + Math.sin(a) * 14; VIG.put(v, false, solidAt(X - 6, Y) || solidAt(X + 6, Y) ? null : [X, Y]); st(e, 'idle', 5.2 - Math.min(1.8, G.tier * .25)); } } else if (e.t <= 0) { if (VIG.alive(v).length < 3 + Math.min(3, G.tier * .5)) st(e, 'wind', .7); else e.t = 1; } };
