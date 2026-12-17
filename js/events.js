'use strict';
// 길 위의 일: 지도마다 두 번, 정해지지 않은 자리에서 정해지지 않은 일이 생긴다

// 제단의 축복. 얻는 것과 잃는 것이 함께 있다. 게임 시간으로 닳는다
const BOONS = {
  blade: { name: '칼날의 빛', good: '주는 피해 +30%', bad: '받는 피해 +15%', f: s => { s.atk *= 1.3; s.def *= 1.15; } },
  deep: { name: '깊은 빛', good: '빛이 넓어지고 기름이 거의 닳지 않는다', bad: '불꽃에 드는 기름 +25%', f: s => { s.light *= 1.35; s.drain *= .15; s.cost *= 1.25; } },
  wind: { name: '바람의 빛', good: '이동 속도 +15%, 회피가 빨리 돌아온다', bad: '최대 체력 -10%', f: s => { s.spd *= 1.15; s.dashCd *= .65; s.maxhp = Math.round(s.maxhp * .9); } },
  thirst: { name: '목마른 빛', good: '적을 쓰러뜨릴 때마다 체력 +6', bad: '기름이 두 배로 닳는다', f: s => { s.reap += 6; s.drain *= 2; } },
  star: { name: '별의 빛', good: '불꽃 피해 +40%', bad: '베기 피해 -10%', f: s => { s.skill *= 1.55; s.atk *= .9; } },
  stone: { name: '돌의 빛', good: '받는 피해 -25%', bad: '이동 속도 -8%', f: s => { s.def *= .75; s.spd *= .92; } },
};
const BOON_T = 420;

// 길 잃은 이름들: 등까지 데려다주면 자기 이야기를 하나씩 하고 떠난다. 만난 순서대로 나온다
const SOULS = [
  ['해온', '아, 여기 등이 있었구나. 나는 우물 파던 사람이었어. 마지막으로 판 우물에서 별이 비쳤는데.'],
  ['마루', '고마워. 아이 이름을 지어 주러 가던 길이었어. 이제 생각났다. 그 애 이름은 새벽이야.'],
  ['소담', '밥을 안치고 나왔거든. 아마 다 탔겠지. 누가 대신 먹었으면 좋겠다.'],
  ['다올', '내 이름을 읽어 준 게 너니? 종이에 줄이 그어져도 소리 내어 읽으면 들리더라.'],
  ['여울', '강을 건너는 노래를 알았는데, 첫 마디만 남았어. 그래도 첫 마디는 좋았지.'],
  ['한결', '큰등이 밝을 때마다 마을에서 한 사람이 모자랐어. 우리는 세는 법을 잊은 척했고.'],
  ['나래', '지붕을 고치다 하늘을 봤어. 별이 하나 꺼지는 걸 제일 먼저 본 사람이 나야.'],
  ['도담', '편지를 전해야 해. 받는 사람 이름이 지워져 있어. 너한테 줘도 될까? 아무것도 안 적혀 있지만.'],
  ['가온', '광산에서는 이름 대신 번호를 불렀어. 그래서 이름이 탈 때도 아무도 몰랐지.'],
  ['미르', '나는 배를 기다렸어. 배도 나를 기다렸대. 서로 다른 부두에서.'],
  ['이든', '사막에서는 발자국이 금방 지워져. 잊히는 연습을 하기에 좋은 곳이었어.'],
  ['아라', '온이라는 등지기를 알아. 해마다 제일 늦게까지 울던 사람이야.'],
  ['보람', '이번 해에는 내 차례가 아니었어. 그래서 아무 말도 안 했어. 그게 제일 무거워.'],
  ['시내', '눈 속에서 종소리를 따라갔어. 종은 나를 부른 게 아니었는데, 그래도 따뜻했어.'],
  ['라온', '얼굴 없는 사람들하고 살았어. 다들 친절했어. 서로를 못 알아봐서 매일 처음 만났거든.'],
  ['우솔', '왕이 된 사람도 처음엔 이름이 있었어. 너무 많은 이름을 대신 들고 있느라 자기 것을 놓쳤지.'],
  ['비나', '작은 등이 켜지는 걸 멀리서 봤어. 하나, 둘. 세는 법이 다시 생각났어.'],
  ['새벽', '아버지가 내 이름을 지으러 나갔다가 안 돌아왔대. 혹시 길에서 봤어?'],
];

const JARS = [['coin', ['자잘한 것이 구른다', '모래 같은 것이 흘러내린다']], ['gear', ['묵직한 것이 벽을 친다', '길고 단단한 것이 바닥을 긁는다']], ['foe', ['안에서 벽을 두드린다', '귀를 대자 조용해진다']]];

const EVENT = {
  KINDS: ['peddler', 'altar', 'fly', 'duel', 'soul', 'jars'],
  NAME: { peddler: '등짐장수', altar: '꺼진 제단', fly: '앞서가는 반딧불', duel: '그림자 비석', soul: '길 잃은 이름', jars: '속삭이는 항아리' },
  DO: { peddler: '물건 보기', altar: '손 얹기', fly: '따라가기', duel: '비석 만지기', soul: '손 내밀기', jars: '귀 대 보기' },
  // 지도마다 처음 한 번, 등 둘을 켠 뒤 한 번
  quota: z => GAME.litIn(z) >= 2 || S.bosses[z] ? 2 : 1,
  reset() { G.ev = null; this.place(); },
  place() {
    const z = G.map.id; if (G.ev || !LAMP_ZONES.includes(z) || !G.p || (S.ev[z] || 0) >= this.quota(z) || !lampCount()) return; const at = this.spot(); if (!at) return;
    if (!S.evBag.length) { S.evBag = this.KINDS.slice().sort(() => Math.random() - .5); if (S.evBag[S.evBag.length - 1] === S.evLast) S.evBag.reverse(); }
    G.ev = { k: S.evBag[S.evBag.length - 1], x: at[0], y: at[1], st: 0, t: 0 };
  },
  // 걸어서 갈 수 있고, 다른 볼일과 겹치지 않는 트인 자리
  spot(min = 170, from = G.p) {
    const m = G.map, p = G.p, keep = G.nav, D = navTo(p.x, p.y).d; G.nav = keep; const far = (l, r) => (l || []).every(v => hyp(v.x - this._x, v.y - this._y) > r);
    for (let i = 0; i < 400; i++) {
      const cx = randi(3, m.w - 4), cy = randi(3, m.h - 4); if (D[cy * m.w + cx] < 8) continue; let ok = true; for (let y = -1; y <= 1 && ok; y++) for (let x = -2; x <= 2; x++) if (m.solid[(cy + y) * m.w + cx + x] || m.t[(cy + y) * m.w + cx + x] === 3) { ok = false; break; } if (!ok) continue;
      const x = this._x = cx * TS + 8, y = this._y = cy * TS + 8; if (hyp(x - from.x, y - from.y) < min || !far(m.lamps, 90) || !far(m.chests, 50) || !far(m.ways, 80) || !far(m.npcs, 60) || !far(m.notes, 40) || m.cat && !far([m.cat], 40) || m.arena && nodeDist(m.arena.n, cx, cy) < 4 || G.rooms.some(r => nodeDist(r.n, cx, cy) < 2) || m.exits.some(e => hyp(e.x * TS - x, e.y * TS - y) < 110)) continue;
      return [x, y];
    } return null;
  },
  done(text) {
    const z = G.map.id, k = G.ev.k; G.ev.over = 1; S.ev[z] = (S.ev[z] || 0) + 1; S.evBag.pop(); S.evLast = k; S.evN = (S.evN || 0) + 1; if (text) UI.banner(this.NAME[k], text); GAME.save();
  },
  pay(go, sh = 1, xp = 45) { const g = Math.round(go * lvGold(G.tier)); S.gold += g; S.shard += sh; GAME.addXp(Math.round(xp * TIER.xp(G.tier))); UI.toast(`${ic('gold')}금화 ${g}${sh ? ` ${ic('shard')}별조각 ${sh}` : ''}`); },
  // E를 눌렀을 때
  near(c) {
    const e = G.ev; if (!e || e.over || G.vig) return; if (e.st > 0 && e.k !== 'peddler') return;
    c(e.x, e.y, { txt: this.DO[e.k], h: e.k === 'fly' ? 22 : e.k === 'jars' ? 26 : 30, f: () => this['go_' + e.k](e) });
  },
  go_peddler(e) {
    if (!e.list) { e.list = ['w', 'c', pick(['w', 'c'])].map(kind => rollItem(G.tier + .4, 'shop', { kind })); e.pot = 2; }
    if (e.st) return UI.openPeddler(e); e.st = 1; UI.dialog('등짐장수', [pick(['불빛을 보고 왔소. 요즘은 손님이 반갑다 못해 무섭소.', '짐이 무거워서 싸게 넘기오. 사연은 덤이오.', '여기까지 온 사람이라면 물건 볼 줄 알겠지.'])], () => { this.done(); e.over = 0; UI.openPeddler(e); }, 'peddler');
  },
  go_altar(e) {
    const p = G.p, ks = Object.keys(BOONS).sort(() => Math.random() - .5).slice(0, 3); e.ks = e.ks || ks;
    UI.openAltar(e.ks, k => { e.st = 1; S.boon = { k, t: BOON_T }; calcStats(); SND.play('vigil'); SND.play('lamp'); G.fx.push({ k: 'flash', x: e.x, y: e.y - 14, t: 0, max: 1, r: 130, c: '180,200,255' }); burst(p.x, p.y - 8, 24, '#bcd0ff', 80, 1); this.done(`${BOONS[k].name} · ${BOONS[k].good}`); });
  },
  go_fly(e) { e.st = 1; e.n = 0; e.max = 5; e.fx = e.x; e.fy = e.y - 14; this.hop(e); UI.toast('반딧불이 달아난다. 꺼지기 전에 다섯 번 따라잡자'); SND.play('tip'); },
  // 반딧불이 다음 자리로 옮긴다: 걸어서 9~13칸 떨어진 곳
  hop(e) {
    const m = G.map, keep = G.nav, D = navTo(G.p.x, G.p.y).d, L = []; G.nav = keep; for (let i = 0; i < D.length; i++) if (D[i] >= 9 && D[i] <= 13) { const x = i % m.w, y = (i / m.w) | 0; if (!m.arena || nodeDist(m.arena.n, x, y) > 2) L.push(i); }
    const i = L.length ? pick(L) : ((G.p.y >> 4) * m.w + (G.p.x >> 4)); e.x = (i % m.w) * TS + 8; e.y = ((i / m.w) | 0) * TS + 8; e.lim = 7.5; e.t = 0;
  },
  go_duel(e) {
    const type = pick(REG[regOf(G.map.id)].mob.filter(k => EN[k].spd)), at = GAME.vigSpot(e) || [e.x, e.y + 34], f = makeEnemy(type, at[0], at[1], true, pick(Object.keys(MODS))); f.hp = f.max = Math.round(f.max * 1.35); f.awake = true; f.seen = 1; f.duel = 1; f.hx = e.x; f.hy = e.y; f.t = 1; G.ents.push(f);
    GAME.poof(at[0], at[1]); SND.play('roar', { g: .6, k: 1.4 }); e.st = 1; e.foe = f; e.clean = 1; e.hp0 = S.hp; UI.banner('그림자 비석', '다치지 않고 이기면 두 배로 갚는다');
  },
  go_soul(e) {
    const m = G.map, keep = G.nav, D = navTo(e.x, e.y).d; G.nav = keep; const L = m.lamps.filter(l => !l.secret && D[((l.y + 16) >> 4) * m.w + (l.x >> 4)] >= 0).map(l => [hyp(l.x - e.x, l.y - e.y), l]).sort((a, b) => a[0] - b[0]), lit = L.filter(v => S.lamps[v[1].id] && v[0] > 150), l = (lit[0] || L[0] || [0, m.lamps[0]])[1];
    e.st = 1; e.to = l; e.amb = 0; e.d0 = Math.max(120, hyp(l.x - e.x, l.y - e.y)); UI.dialog('희미한 그림자', ['…등불이네. 나도 저런 게 있는 데까지만 가면 이름이 생각날 것 같은데.', '빨리는 못 걸어. 그림자가 가까이 오면 무서워서 멈출지도 몰라.'], () => UI.toast(S.lamps[l.id] ? `${l.name}까지 데려다주자` : `아직 꺼진 ${l.name}까지 데려다주자`));
  },
  go_jars(e) {
    const o = JARS.slice().sort(() => Math.random() - .5); e.o = e.o || o.map(j => [j[0], pick(j[1])]);
    UI.ask('항아리 셋이 나란히 묻혀 있다. 하나를 열면 나머지는 사라진다.', e.o.map(([k, t], i) => [`${['왼쪽', '가운데', '오른쪽'][i]} 항아리 · ${t}`, () => this.openJar(e, k, i)]).concat([['그냥 둔다', () => { }]]));
  },
  openJar(e, k, i) {
    e.st = 1; e.pick = i; SND.play('pot'); burst(e.x + (i - 1) * 18, e.y - 6, 16, '#b8805c', 80);
    if (k === 'coin') { for (let n = 0; n < 14; n++) drop('coin', e.x, e.y, Math.max(1, Math.round(7 * lvGold(G.tier)))); drop('shard', e.x, e.y, 1); this.done('금화가 쏟아졌다'); }
    else if (k === 'gear') { drop('gear', e.x, e.y + 8, rollItem(G.tier + .3, 'elite')); this.done('누군가 숨겨 둔 장비다'); }
    else { const q = [REG[regOf(G.map.id)].mob[0], pick(REG[regOf(G.map.id)].mob)]; q.concat(q).slice(0, 3).forEach((t, n) => { const at = GAME.vigSpot(e) || [e.x, e.y + 20], f = makeEnemy(t, at[0], at[1], !n); f.awake = true; f.hx = e.x; f.hy = e.y; G.ents.push(f); GAME.poof(at[0], at[1]); }); this.done('갇혀 있던 그림자가 튀어나왔다'); }
  },
  tick(dt) {
    if (S.boon) { if (!G.safe || G.map.id !== 'hub') S.boon.t -= dt; if (S.boon.t <= 0) { UI.toast(`${BOONS[S.boon.k].name}이 사그라들었다`); S.boon = null; calcStats(); } }
    const e = G.ev; if (!e || e.over || G.mode !== 'play') return; const p = G.p, m = G.map; e.t += dt; if (!S.tips.event && hyp(e.x - p.x, e.y - p.y) < 130) UI.tip('event');
    if (e.k === 'fly' && e.st) {
      const u = 1 - Math.exp(-5 * dt); e.fx += (e.x - e.fx) * u; e.fy += (e.y - 14 - e.fy) * u; if (Math.random() < .5) G.parts.push({ x: e.fx, y: e.fy, vx: rand(-8, 8), vy: rand(-4, 12), t: 0, max: .6, c: '#d8ff9a', glow: 1, s: 1 });
      if (hyp(p.x - e.x, p.y - e.y) < 20) { e.n++; SND.play('shard', { k: 1 + e.n * .09 }); burst(e.x, e.y - 12, 14, '#d8ff9a', 70, 1); S.oil = Math.min(p.st.maxoil, S.oil + 8); if (e.n >= e.max) { this.pay(70); gainItem(rollItem(G.tier + .2, 'chest', { kind: 'c' })); this.done('반딧불이 손등 안에 내려앉았다'); } else this.hop(e); }
      else if ((e.lim -= dt) <= 0) { SND.play('no'); if (e.n) this.pay(16 * e.n, 0, 10 * e.n); this.done(e.n ? `${e.n}번 따라잡고 놓쳤다` : '반딧불이 어둠 속으로 사라졌다'); }
    }
    if (e.k === 'duel' && e.st) { if (p.hurtT > 0 && e.clean) e.clean = 0; const f = e.foe; if (f.hp <= 0) { this.pay(e.clean ? 130 : 65, e.clean ? 3 : 1, e.clean ? 90 : 50); this.done(e.clean ? '상처 없이 이겼다. 비석이 두 배로 갚았다' : '비석의 그림자를 꺾었다'); } else if (hyp(p.x - e.x, p.y - e.y) > 330) { G.ents = G.ents.filter(o => o !== f); GAME.poof(f.x, f.y); e.st = 0; UI.toast('그림자가 비석으로 돌아갔다'); } }
    if (e.k === 'soul' && e.st) {
      const L = e.to, foe = G.ents.find(o => !o.prop && o.awake && o.hp > 0 && !o.gone && hyp(o.x - e.x, o.y - e.y) < 78), d = hyp(p.x - e.x, p.y - e.y); e.fear = foe || null;
      if (!foe && d > 26 && !G.vig) { if (d > 420) { e.x = p.x; e.y = p.y + 10; GAME.poof(e.x, e.y); } if (!e.Q || (e.qt -= dt) <= 0) { const keep = G.nav; e.Q = navTo(p.x, p.y); e.qt = .3; G.nav = keep; } const Q = e.Q, i = (e.y >> 4) * m.w + (e.x >> 4); let b = i; for (const j of [i + 1, i - 1, i + m.w, i - m.w]) if (Q.d[j] >= 0 && (Q.d[b] < 0 || Q.d[j] < Q.d[b])) b = j; const tx = b === i ? p.x : (b % m.w) * TS + 8, ty = b === i ? p.y : ((b / m.w) | 0) * TS + 8, a = Math.atan2(ty - e.y, tx - e.x), v = Math.min(82, 40 + d * .5) * dt; e.x += Math.cos(a) * v; e.y += Math.sin(a) * v; e.flip = Math.cos(a) < 0; }
      const left = hyp(L.x - e.x, L.y - e.y); if (!e.amb && left < e.d0 * .6 && left > 70) { e.amb = 1; const ms = REG[regOf(m.id)].mob.filter(k => EN[k].spd); for (let n = 0; n < 3; n++) { const at = GAME.vigSpot(e); if (at) { const f = makeEnemy(pick(ms), at[0], at[1], false); f.awake = true; f.hx = e.x; f.hy = e.y; G.ents.push(f); GAME.poof(at[0], at[1]); } } SND.play('wave'); UI.toast('그림자가 이름을 쫓아왔다'); }
      if (left < 66 && !foe && !G.vig && S.lamps[L.id]) { const [n, t] = SOULS[(S.souls || 0) % SOULS.length]; S.souls = (S.souls || 0) + 1; e.over = 1; SND.play('quest'); burst(e.x, e.y - 8, 30, '#cfe0ff', 60, 1); UI.dialog(n, [t], () => { this.pay(80, 2, 70); this.done(`${n}의 이름이 돌아왔다`); }, 'soul'); }
      else if (left < 90 && !S.lamps[L.id] && !e.told) { e.told = 1; UI.toast('이 등을 켜면 이름이 생각날 것 같다'); }
    }
  },
  // 안내 화살표가 가리킬 곳. 시작한 일이 있으면 그것이 먼저다
  goal() {
    const e = G.ev; if (!e || e.over || !e.st || G.vig || G.boss) return null;
    if (e.k === 'fly') return [this.NAME.fly, `꺼지기 전에 따라잡자 (${e.n}/${e.max})`, [e.x, e.y]]; if (e.k === 'duel') return [this.NAME.duel, e.clean ? '다치지 않고 이기자' : '그림자를 쓰러뜨리자', [e.foe.x, e.foe.y]];
    if (e.k === 'soul') return [this.NAME.soul, e.fear ? '가까운 그림자를 먼저 물리치자' : S.lamps[e.to.id] ? `${e.to.name}까지 데려다주자` : `${e.to.name}을 켜고 데려다주자`, e.fear ? [e.fear.x, e.fear.y] : [e.to.x, e.to.y]]; return null;
  },
  draw(ox, oy) {
    const e = G.ev; if (!e || e.over && e.k !== 'peddler' && e.k !== 'altar' && e.k !== 'duel') return; const x = e.x - ox, y = e.y - oy, A = ART.ev, wob = Math.sin(G.t * 3) * 1.5;
    if (e.k === 'fly') { const fx = e.st ? e.fx - ox : x + Math.sin(G.t * 2) * 8, fy = e.st ? e.fy - oy : y - 14 + Math.cos(G.t * 3) * 4; if (onScr(fx, fy)) { g.fillStyle = '#f4ffd0'; g.fillRect(R(fx) - 1, R(fy) - 1, 3, 3); g.fillStyle = '#b8e86a'; g.fillRect(R(fx) - 2, R(fy), 5, 1); g.fillRect(R(fx), R(fy) - 2, 1, 5); } if (e.st) ringPx(x, y, 9 + e.lim * 1.6, '#b8e86a', .8, 1); return; }
    if (!onScr(x, y, 60)) return;
    if (e.k === 'soul') { if (e.over) return; const im = tint(heroSet('shade').down[0], '#9db6ff'); shadow(x, y, 4); spr(im, x - 8 + (e.fear ? (G.t * 30 | 0) & 1 : 0), y - 21 + wob, e.flip, .85); return; }
    if (e.k === 'jars') { for (let i = 0; i < 3; i++) if (!e.st || i === e.pick) { shadow(x + (i - 1) * 18, y, 6); spr(A.jar, x + (i - 1) * 18 - 7, y - 16); } return; }
    if (e.k === 'peddler') { shadow(x, y, 8); spr(A.pack, x - 12, y - 27 + (wob > 1 ? 1 : 0)); return; }
    shadow(x, y, 9); spr(e.k === 'altar' ? A.altar : A.stone, x - 11, y - (e.k === 'altar' ? 18 : 30));
  },
  light(li) {
    const e = G.ev; if (!e || e.over && !['peddler', 'altar', 'duel'].includes(e.k)) return;
    if (e.k === 'fly') li(e.st ? e.fx : e.x, e.st ? e.fy : e.y - 14, 46, '170,210,90'); else if (e.k === 'soul') li(e.x, e.y - 10, 44, '130,150,210'); else if (e.k === 'peddler') li(e.x, e.y - 12, 62, '230,160,90'); else if (!e.over) li(e.x, e.y - 12, 44, e.k === 'duel' ? '170,70,110' : e.k === 'altar' ? '120,140,220' : '150,120,80');
  },
};

// 그림: 등짐장수, 제단, 비석, 항아리
function buildEventArt() {
  const P = (w, h, f) => { const c = mk(w, h), x = c.getContext('2d'); f((X, Y, W, H, col) => { x.fillStyle = col; x.fillRect(X, Y, W, H); }); return c; }, I = '#12101f';
  ART.ev = {
    altar: P(22, 20, r => { r(1, 12, 20, 8, I); r(2, 13, 18, 6, '#5a5878'); r(2, 13, 18, 2, '#8a88a8'); r(4, 5, 14, 8, I); r(5, 6, 12, 7, '#4a4868'); r(5, 6, 12, 2, '#9a98b8'); r(7, 2, 8, 5, I); r(8, 3, 6, 3, '#2a2848'); r(9, 3, 4, 1, '#bcd0ff'); r(8, 9, 1, 3, '#7a78a0'); r(13, 9, 1, 3, '#7a78a0'); r(10, 15, 2, 3, '#bcd0ff'); }),
    stone: P(22, 32, r => { r(4, 2, 14, 29, I); r(6, 0, 10, 4, I); r(5, 3, 12, 27, '#3c3450'); r(7, 1, 8, 4, '#3c3450'); r(5, 3, 3, 26, '#5e5478'); r(7, 1, 4, 2, '#7a6e98'); r(9, 8, 5, 1, '#e0607a'); r(11, 8, 1, 10, '#e0607a'); r(9, 13, 5, 1, '#e0607a'); r(9, 18, 5, 1, '#e0607a'); r(2, 28, 18, 4, I); r(3, 29, 16, 2, '#544a6c'); }),
    jar: P(14, 18, r => { r(3, 0, 8, 4, I); r(4, 1, 6, 2, '#c89468'); r(1, 4, 12, 12, I); r(2, 5, 10, 10, '#9a6444'); r(2, 5, 4, 8, '#c08458'); r(3, 16, 8, 2, I); r(3, 15, 8, 2, '#74462e'); r(2, 9, 10, 1, '#e0b078'); r(5, 11, 1, 2, '#e0b078'); r(8, 11, 1, 2, '#e0b078'); }),
    pack: P(24, 29, r => { r(2, 2, 13, 19, I); r(3, 3, 11, 17, '#7a5638'); r(3, 3, 11, 3, '#a87c50'); r(3, 10, 11, 1, '#4e3424'); r(3, 15, 11, 1, '#4e3424'); r(5, 0, 6, 4, I); r(6, 1, 4, 2, '#c8a060'); r(10, 6, 11, 22, I); r(11, 14, 9, 11, '#3e5a5c'); r(11, 14, 9, 2, '#5e8080'); r(11, 7, 9, 7, '#e8c09a'); r(10, 5, 11, 4, '#8a3e3e'); r(9, 8, 13, 1, '#6a2c30'); r(13, 10, 1, 2, I); r(17, 10, 1, 2, I); r(12, 25, 3, 3, '#2c2030'); r(17, 25, 3, 3, '#2c2030'); r(21, 16, 3, 5, '#ffb84d'); r(21, 15, 3, 1, I); r(21, 21, 3, 1, I); }),
  };
  ART.peddler = ART.ev.pack; ART.soul = tint(ART.shade.down[0], '#9db6ff');
}
