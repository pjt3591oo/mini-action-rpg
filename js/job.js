'use strict';
// 직업: 처음에 셋 중 하나를 고르고, 불씨 셋을 모으면 둘로 갈라진다. 저장: S.job = 이름
// 장비는 무작위로 얻으므로 직업은 무기를 가리지 않는다. 능력치(f), 특성, 직업 기술(use)만 다르다
const JOB_SEEDS = 3;
const JOBS = {
  watch: { name: '불침번', cd: 9, sum: '앞에 서서 버틴다', trait: '최대 체력 +15%, 받는 피해 -6%', skill: '등막이', desc: '1초 동안 모든 공격을 막고, 끝나면 둘레를 밀쳐 낸다. 많이 막을수록 세다.', f(s) { s.maxhp = Math.round(s.maxhp * 1.15); s.def *= .94; }, use: p => ward(p, 1) },
  runner: { name: '파발꾼', cd: 8, sum: '빠르게 파고든다', trait: '이동 속도 +7%, 치명타 확률 +5%', skill: '그림자 딛기', desc: '가까운 적의 등 뒤로 옮겨 가 벤다. 이어지는 베기 세 번은 반드시 치명타다.', f(s) { s.spd *= 1.07; s.crit += .05; }, use: p => stepTo(p) },
  stoker: { name: '화부', cd: 12, sum: '불꽃을 다룬다', trait: '불꽃 피해 +15%, 불꽃 기름 소모 -15%', skill: '불 지피기', desc: '기름을 25 채운다. 다음 불꽃은 두 번 나간다.', f(s) { s.skill += .15; s.cost *= .85; }, use: p => stoke(p, 2) },
  wall: { name: '성벽지기', from: 'watch', cd: 9, sum: '무너지지 않는다', trait: '받는 피해 -10%. 등막이로 막을 때마다 체력 3% 회복', skill: '등막이', desc: '1.5초 동안 모든 공격을 막는다. 밀쳐 내는 범위와 힘이 커진다.', f(s) { s.def *= .9; s.wall = 1; }, use: p => ward(p, 1.5) },
  torch: { name: '횃불꾼', from: 'watch', cd: 9, sum: '다칠수록 거세다', trait: '체력을 잃을수록 주는 피해가 커진다. 최대 +35%', skill: '등막이', desc: '1초 동안 막고 밀쳐 낸 뒤, 5초 동안 공격 속도 +30%에 벤 적이 불붙는다.', f(s) { s.torch = 1; }, use: p => ward(p, 1) },
  shadow: { name: '그림자꾼', from: 'runner', cd: 8, sum: '급소만 노린다', trait: '치명타 확률 +5%, 치명타 피해 +30%. 적을 쓰러뜨리면 그림자 딛기가 2초 빨리 돌아온다', skill: '그림자 딛기', desc: '가까운 적의 등 뒤로 옮겨 가 벤다. 이어지는 베기 세 번은 반드시 치명타다.', f(s) { s.crit += .05; s.critd += .3; s.shadow = 1; }, use: p => stepTo(p) },
  dancer: { name: '칼춤꾼', from: 'runner', cd: 9, sum: '멈추지 않는다', trait: '회피 재사용 시간 -20%. 회피한 뒤 2초 동안 주는 피해 +15%', skill: '연달아 딛기', desc: '가까운 적 사이를 네 번 옮겨 다니며 벤다. 그동안 다치지 않는다.', f(s) { s.dashCd *= .8; s.dancer = 1; }, use: p => dance(p, 4) },
  star: { name: '별지기', from: 'stoker', cd: 12, sum: '크게 터뜨린다', trait: '불꽃 피해 +15%. 불꽃으로 적을 쓰러뜨리면 기름 6 회복', skill: '불 지피기', desc: '기름을 25 채운다. 다음 불꽃은 세 번 나간다.', f(s) { s.skill += .15; s.star = 1; }, use: p => stoke(p, 3) },
  soul: { name: '혼불지기', from: 'stoker', cd: 14, sum: '혼불과 함께 싸운다', trait: '혼불 둘이 따라다니며 가까운 적을 쏜다. 불꽃 피해를 따른다', skill: '혼불 부르기', desc: '기름을 25 채우고, 9초 동안 혼불 셋을 더 부른다.', f(s) { s.soul = 1; }, use(p) { oilUp(25); p.soulT = 9; SND.play('lamp'); burst(p.x, p.y - 10, 24, '#a8ffe8', 80, 1); G.fx.push({ k: 'flash', x: p.x, y: p.y - 8, t: 0, max: .6, r: 80, c: '120,230,210' }); return true; } },
};
const JOB0 = ['watch', 'runner', 'stoker'];
// 지금 직업의 줄기: 기본 직업부터 차례로
const jobLine = (k = S.job) => !JOBS[k] ? [] : JOBS[k].from ? [JOBS[k].from, k] : [k];
const jobName = (k = S.job) => JOBS[k] ? JOBS[k].name : '견습 등지기';
const jobKids = k => Object.keys(JOBS).filter(j => JOBS[j].from === k);
const jobPic = k => { const o = ART.heroes[k] || ART.hero; return o.url = o.url || o.down[0].toDataURL(); };
const jobImg = k => `<img class="hero" src="${jobPic(k)}" alt="">`;
const jobUnit = () => 1.15 / G.p.st.w.cd; // 무기가 느릴수록 한 번이 크다. 무기 기술과 같은 기준
const oilUp = n => { S.oil = Math.min(G.p.st.maxoil, S.oil + n); };
const jobFoes = () => G.ents.filter(e => !e.prop && e.hp > 0 && !e.gone && (!e.def.boss || e.on));

const JOB = {
  // 고를 때가 되었는가: 처음 한 번, 그리고 불씨 셋을 모았을 때 한 번
  high: () => seeds() >= JOB_SEEDS || yearOf() > 0,
  due() { return !!S.flags.met && (!S.job || this.high() && !JOBS[S.job].from); },
  // 카드로 고른다. done은 고른 뒤에 부른다
  pick(list, title, text, done, out) {
    UI.modal('level jobs', b => {
      b.append(el('h2', '', title), el('p', 'q', text)); const r = el('div', 'cards');
      for (const k of list) { const J = JOBS[k]; r.append(btn(`${jobImg(k)}<b>${J.name}</b><i>${J.sum}</i><span>${J.trait}</span><span class="js">${ic('j_' + k)}<u>${J.skill}</u> ${J.desc}</span>`, () => UI.close(() => done(k)), { cls: 'card' + (jobLine().includes(k) ? ' now' : '') })); }
      b.append(r); if (out) b.append(btn('그만둔다', () => UI.close(), { cls: 'out' }));
    }, Object.assign({ digits: 1 }, out ? { esc: 1 } : {}));
  },
  set(k, go = 0) {
    const J = JOBS[k], p = G.p, full = S.hp >= p.st.maxhp; S.gold -= go; S.job = k; calcStats(); if (full) S.hp = p.st.maxhp; p.ward = null; p.jobCd = p.soulT = p.blaze = p.dbl = p.sure = 0;
    SND.play('level'); burst(p.x, p.y - 8, 40, '#ffe9a0', 90, 1); G.fx.push({ k: 'flash', x: p.x, y: p.y - 8, t: 0, max: .9, r: 120, c: '255,220,160' }); UI.banner(J.name, `${J.skill} · ${J.desc}`, 'j_' + k); GAME.save();
  },
  // 모란이 묻는다
  offer() {
    if (!S.job) return this.pick(JOB0, '어떤 등지기가 될까?', '어느 쪽이든 모든 무기를 쓴다. 나중에 마을에서 바꿀 수 있다.', k => { this.set(k); if (this.due()) this.offer(); });
    const b = jobLine()[0]; this.pick(jobKids(b), `${JOBS[b].name}의 두 갈래`, `${JOBS[b].name}의 특성은 그대로 남는다. 나중에 마을에서 바꿀 수 있다.`, k => this.set(k));
  },
  price: () => 20 * S.lvl,
  // 마을에서 직업을 바꾼다. 값은 실제로 바뀔 때만 치른다
  change() {
    const go = this.price(), end = k => { if (k === S.job) return; if (S.gold < go) { SND.play('no'); return UI.toast('금화가 모자라다'); } this.set(k, go); };
    this.pick(JOB0, '직업을 바꾼다', `레벨, 장비, 깨달음은 그대로다. 바꾸면 금화 ${go}이 든다.`, k => this.high() ? this.pick(jobKids(k), `${JOBS[k].name}의 두 갈래`, `바꾸면 금화 ${go}이 든다.`, end, 1) : end(k), 1);
  },
  use(p) {
    const J = JOBS[S.job]; if (!J) { SND.play('no'); return UI.toast('아직 직업이 없다. 마을의 모란에게 물어보자'); }
    if (p.jobCd > 0 || p.ward) { SND.play('no'); return; } if (J.use(p)) p.jobCd = J.cd;
  },
  kill(o) { const p = G.p, s = p.st; if (s.shadow && p.jobCd > 0) p.jobCd -= 2; if (s.star && o.skill && !o.dot) oilUp(6); },
  // 공격을 막는다. 막았으면 true
  block(soft) {
    const p = G.p; if (!p.ward) return false; if (soft || p.blkT > 0) return true; p.blkT = .2; p.ward.n++; SND.play('block'); shake(2); num(p.x, p.y - 24, '막음', '#ffe9a0'); burst(p.x, p.y - 8, 10, '#ffe9a0', 90, 1);
    if (p.st.wall) S.hp = Math.min(p.st.maxhp, S.hp + p.st.maxhp * .03); return true;
  },
  tick(p, st, dt) {
    const w = p.ward;
    if (w) {
      const n = G.shots.length; G.shots = G.shots.filter(s => s.me || s.hard || hyp(s.x - p.x, s.y - p.y + 6) > 20); if (G.shots.length < n) { p.blkT = 0; this.block(); }
      if (p.dashT > 0) p.ward = null; else if ((w.t -= dt) <= 0) { p.ward = null; slam(p, st, w.n); }
    }
    if (st.soul) souls(p, dt);
  },
  // 주인공 둘레의 그림: 등막이의 고리, 지핀 불, 혼불
  draw(p, x, y) {
    if (p.ward) { const r = 15 + Math.sin(G.t * 14); ringPx(x, y - 7, r, '#fff6d8', .95); ringPx(x, y - 7, r + 2, '#ffc85a', .95); g.globalAlpha = .14 + .1 * p.ward.t / p.ward.T; g.fillStyle = '#ffe9a0'; for (let j = -14; j <= 14; j++) { const q = Math.sqrt(196 - j * j); g.fillRect(R(x - q), R(y - 7 + j), R(q * 2), 1); } g.globalAlpha = 1; }
    if (p.dbl > 1) for (let i = 0; i < p.dbl; i++) { const a = G.t * 4 + i * TAU / p.dbl; flame(x + Math.cos(a) * 12, y - 9 + Math.sin(a) * 6, 3, undefined, undefined, undefined, i * 9); }
    if (p.st.soul) for (const [a, b] of soulAt(p)) flame(x + a, y + b, 3, '#3aa0a8', '#8ff0dc', '#f0fffa', a);
  },
};

// ── 직업 기술 ──
function ward(p, t) { p.ward = { t, T: t, n: 0 }; p.buf = 0; SND.play('lamp', { k: 1.3 }); burst(p.x, p.y - 8, 14, '#ffe9a0', 60, 1); return true; }
function slam(p, st, n) {
  const r = st.wall ? 88 : 64, m = (st.wall ? .95 : .75) + .35 * Math.min(n, 5); G.fx.push({ k: 'wave', x: p.x, y: p.y - 4, r, t: 0, max: .4 }, { k: 'boom', x: p.x, y: p.y, r: r * .6, t: 0, max: .28, c: '255,214,130' }); SND.play('bell'); SND.play('boom'); shake(3 + Math.min(n, 4));
  for (const e of G.ents) if (e.hp > 0 && !e.gone && hyp(e.x - p.x, e.y - p.y) < r + e.r) { hitEnemy(e, jobUnit() * m, Math.atan2(e.y - p.y, e.x - p.x), { tech: 1, kb: 200 }); if (!e.prop && !e.def.boss && e.hp > 0) e.stag = Math.max(e.stag || 0, .7); }
  if (st.torch) { p.rush = Math.max(p.rush || 0, 5); p.blaze = 5; burst(p.x, p.y - 8, 26, '#ff8a3a', 90, 1); }
}
// walk: 허공도 막힌 것으로 본다. 몸이 건너가는 기술에 쓴다
const clearLine = (a, b, walk) => { const n = Math.ceil(hyp(b.x - a.x, b.y - a.y) / 6); for (let i = 1; i < n; i++) if (solidAt(lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n), !walk)) return false; return true; };
// 적의 등 뒤. 설 자리가 없으면 옆으로 돌려 가며 찾는다. 벽 너머로는 가지 않는다
function behind(p, e) {
  const a0 = Math.atan2(e.y - p.y, e.x - p.x), r = Math.min(e.r, 12) + 11;
  for (const o of [0, .7, -.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const q = { x: e.x + Math.cos(a0 + o) * r, y: e.y + Math.sin(a0 + o) * r }; if (![[-5, -3], [5, -3], [-5, 3], [5, 3]].some(([i, j]) => solidAt(q.x + i, q.y + j)) && clearLine(e, q, 1)) return q; } return null;
}
function nextFoe(p, len, skip) {
  const a = aim(); let b = null, bd = 1e9;
  for (const e of jobFoes()) { const d = hyp(e.x - p.x, e.y - p.y); if (d - e.r > len || skip && skip.has(e) || !clearLine(p, e, 1)) continue; const v = d + (skip ? 0 : Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), a)) * 22); if (v < bd) { bd = v; b = e; } } return b;
}
function leap(p, e, m) {
  const q = behind(p, e); for (let i = 0; i < 4; i++) G.fx.push({ k: 'ghost', x: lerp(p.x, q ? q.x : p.x, i / 4), y: lerp(p.y, q ? q.y : p.y, i / 4), dir: p.dir, flip: p.flip, f: i & 3, t: 0, max: .22 + i * .04 });
  if (q) { p.x = q.x; p.y = q.y; p.vx = p.vy = p.ix = p.iy = 0; } const a = Math.atan2(e.y - p.y, e.x - p.x); setFace(p, a); p.atkT = .2; p.swing = { a, arc: 2.4, side: 1 };
  G.fx.push({ k: 'slash', a, arc: 2.4, r: 30, t: 0, max: .2, c: '#d8f0ff', side: 1, fin: 1 }); SND.play('swing3', { k: 1.3 }); hitEnemy(e, jobUnit() * m, a, { tech: 1, kb: 60 });
}
const noFoe = () => { SND.play('no'); UI.toast('옮겨 갈 적이 가까이 없다'); return false; };
function stepTo(p) {
  const e = nextFoe(p, 125); if (!e) return noFoe();
  SND.play('dash'); p.inv = Math.max(p.inv, .45); leap(p, e, 1.1); p.sure = 3; p.combo = 0; p.atkCd = Math.max(p.atkCd, .12); return true;
}
function dance(p, n) {
  if (!nextFoe(p, 125)) return noFoe(); const done = new Set(); p.inv = Math.max(p.inv, n * .13 + .25);
  for (let i = 0; i < n; i++) after(i * .13, () => { if (G.p !== p || G.mode !== 'play') return; let e = nextFoe(p, 110, done); if (!e) { done.clear(); e = nextFoe(p, 110, done); } if (e) { done.add(e); SND.play('dash'); leap(p, e, .55); } }); return true;
}
function stoke(p, n) { oilUp(25); p.dbl = n; SND.play('ember'); SND.play('lamp', { k: 1.4 }); burst(p.x, p.y - 8, 26, '#ffb04a', 80, 1); return true; }
// 혼불: 둘레를 돌다 가까운 적을 쏜다
const soulAt = p => { const n = p.soulT > 0 ? 5 : 2, o = []; for (let i = 0; i < n; i++) { const a = G.t * 1.7 + i * TAU / n; o.push([Math.cos(a) * 17, -12 + Math.sin(a) * 9]); } return o; };
function souls(p, dt) {
  if ((p.soulCd = (p.soulCd ?? .5) - dt) > 0) return; let b = null, bd = 118; for (const e of jobFoes()) { const d = hyp(e.x - p.x, e.y - p.y); if (d < bd && clearLine(p, e)) { bd = d; b = e; } }
  const at = soulAt(p); p.soulCd = b ? 1.5 / at.length : .2; if (!b) return; const [x, y] = at[p.soulN = ((p.soulN || 0) + 1) % at.length], X = p.x + x, Y = p.y + y, a = Math.atan2(b.y - 6 - Y, b.x - X);
  G.shots.push({ me: 1, ret: 1, soul: 1, to: b, m: .11 * jobUnit(), x: X, y: Y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 3, life: 1, c: '#8ff0dc' }); SND.play('drop', { k: 1.5 });
}
