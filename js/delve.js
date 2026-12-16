'use strict';
// 굴과 우물의 층: 층마다 규칙 하나가 다르다. 우물에서는 내려갈 때마다 두 길 중 하나를 고른다
const RULES = {
  seal: { name: '촛불의 층', desc: '촛불 둘을 켜야 문이 열린다' },
  key:  { name: '삼킨 열쇠', desc: '정예 하나가 열쇠를 삼켰다' },
  dark: { name: '눈먼 층', desc: '빛이 절반이다. 문은 열려 있고, 상자가 둘 있다' },
  fall: { name: '무너지는 층', desc: '천장이 무너진다. 빨리 내려가면 별조각을 얻는다' },
};
const GIFTS = {
  shard: ['별조각', { shard: 1 }], gold: ['금화', { gold: 90 }], gear: ['장비', null], pot: ['약과 기름병', { pot: 2, flask: 1 }],
};
const FALL_T = 75;
const DELVE = {
  rule() { const R = G.run, L = Object.keys(RULES).filter(k => k !== R.rule); return pick(L); },
  // 다음 층의 조건을 정한다
  next() { const R = G.run; R.rule = this.rule(); R.gift = null; },
  shut() { const m = G.map; return m.candles.some(c => !c.on) ? '문이 닫혀 있다. 이 층의 촛불을 모두 켜자' : m.D.rule === 'key' && m.foes() ? '문이 잠겨 있다. 열쇠를 삼킨 정예를 쓰러뜨리자' : ''; },
  // 우물의 갈림길
  fork() {
    const R = G.run, r = Object.keys(RULES).filter(k => k !== R.rule).sort(() => Math.random() - .5), f = Object.keys(GIFTS).sort(() => Math.random() - .5);
    UI.ask('갈림길이다. 어느 쪽으로 내려갈까?', [0, 1].map(i => [`${RULES[r[i]].name} · ${GIFTS[f[i]][0]}<small>${RULES[r[i]].desc}</small>`, () => { R.rule = r[i]; R.gift = f[i]; GAME.descend(1); }]).concat([['아직 내려가지 않는다', () => { }]]));
  },
  // 만들어진 층에 규칙을 입힌다
  dress(D, o, rest, rnd) {
    const R = D.rule = o.rule || 'seal'; if (o.gift) { const k = rest[rest.length >> 1], l = GIFTS[o.gift][1]; D.chests[k] = l || { gear: rnd() < .5 ? 'w' : 'c' }; }
    if (R !== 'seal') D.seals = [];
    if (R === 'key') { const k = D.keyAt = rest[0], s = D.spawn[k] || [], q = []; for (let i = 0; i < s.length; i += 2) if (!s[i].endsWith('*')) q.push(s[i], s[i + 1]); D.spawn[k] = [pick2(o.mob, rnd) + '*', 1, ...q]; }
    if (R === 'dark') for (const k of rest.slice(0, 2)) if (!D.chests[k]) D.chests[k] = rnd() < .5 ? { gold: 60 } : { gold: 25, pot: 1 };
  },
  enter() { const R = G.map.D.rule; G.fall = R === 'fall' ? { t: FALL_T, w: 2.5 } : null; if (R && R !== 'seal') UI.tip('f_' + R); },
  tick(dt) {
    const f = G.fall, p = G.p; if (!f || G.mode !== 'play' || G.fadeTo) return; const was = f.t; f.t -= dt; if (was > 0 && f.t <= 0) { UI.toast('층이 무너지기 시작했다. 서두르자'); shake(8); SND.play('roar'); }
    if ((f.w -= dt) > 0) return; f.w = f.t > 0 ? 3.2 : 1; shake(1.5); const n = f.t > 0 ? 1 : 2;
    for (let i = 0; i < n; i++) { const a = rand(TAU), r = i ? rand(20, 60) : rand(0, 26), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * .8; if (!solidAt(x, y)) G.haz.push({ k: 'circle', x, y, r: 20, t: 1, T: 1, dmg: 8 * TIER.dmg(G.tier), fx: 'boom', c2: '#9a94b8', q: 1 }); }
  },
  // 내려가는 순간
  leave() { const f = G.fall; if (!f || f.t <= 0) return; S.shard++; UI.toast(`${ic('shard')}무너지기 전에 빠져나왔다. 별조각 1`); SND.play('shard'); },
  goal() { const m = G.map, f = G.fall; if (m.D.rule === 'key' && m.foes()) { const e = G.ents.find(e => e.guard && e.hp > 0); return ['열쇠를 삼킨 정예를 찾자', [e.x, e.y]]; } return f ? [f.t > 0 ? `무너지기 전에 내려가자 (${Math.ceil(f.t)}초)` : '층이 무너지고 있다. 내려가자', null] : null; },
};
