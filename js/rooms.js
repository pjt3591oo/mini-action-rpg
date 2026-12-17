'use strict';
// 특별한 방: 땅을 새로 짤 때 곁방이 0~2개 더 붙는다. 무엇이 있는지는 들어가 봐야 안다.
// 자리는 land.js가 정하고(노드 sp0, sp1), 여기서는 방 안에서 일어나는 일을 맡는다
const ROOMS = {
  greed:  { name: '욕심쟁이 상자', desc: '더 열수록 좋은 것이 나온다. 언제 터질지 모른다', c: '190,120,220', w: 5 },
  spike:  { name: '가시 방', desc: '상자 곁에서 버티면 자물쇠가 풀린다. 가시를 피하자', c: '200,110,90', w: 5 },
  den:    { name: '잠든 소굴', desc: '무리와 우두머리를 모두 물리치면 상자가 열린다', c: '150,70,110', w: 5 },
  candle: { name: '촛대 방', desc: '첫 불이 꺼지기 전에 촛불 넷을 모두 켜자', c: '220,170,100', w: 5 },
  spring: { name: '별빛 샘', desc: '마시거나, 병에 담아 갈 수 있다', c: '100,170,230', w: 3 },
  mural:  { name: '지워진 벽화', desc: '누군가 벽에 남긴 이야기가 있다', c: '150,150,200', w: 3 },
};
const MURALS = {
  forest: ['아이들이 나무에 등을 건다. 그림 속 나무는 모두 웃고 있다.', '맨 끝 나무만 얼굴이 긁혀 있다. 그 밑에 작은 글씨가 있다. “얘는 안 웃었어.”'],
  marsh: ['배 한 척에 사람이 아홉 타고 있다. 노는 열 개다.', '남는 노 하나를 누군가 나중에 지우려다 그만두었다.'],
  library: ['책을 든 사람들이 줄지어 큰등으로 간다.', '돌아오는 줄의 사람들은 빈손이고, 줄이 한 사람만큼 짧다.'],
  mine: ['광부들이 떨어진 별을 손수레에 싣는다. 별에는 저마다 작은 얼굴이 있다.', '“무겁지 않았다. 따뜻했다.” 누군가 망치로 새긴 글씨다.'],
  harbor: ['등대가 바다를 비춘다. 바다에는 배 대신 이름이 떠 있다.', '글자가 물에 번져 하나도 읽을 수 없다.'],
  dune: ['왕이 해를 기다리며 잠들어 있다. 시종들이 모래로 시간을 잰다.', '모래시계는 끝까지 떨어졌는데, 아무도 뒤집지 않았다.'],
  snow: ['수도사들이 종을 친다. 종에서 소리 대신 사람이 걸어 나온다.', '맨 앞의 수도사는 귀를 막고 있다. 우는 것처럼 보인다.'],
  city: ['얼굴 없는 사람들이 잔치를 한다. 상에는 이름표만 놓여 있다.', '빈자리 하나에 새로 깎은 이름표가 있다. 아직 아무것도 적혀 있지 않다.'],
  spire: ['등지기 한 사람이 큰등 앞에 서 있다. 손에는 불이 아니라 덮개를 들었다.', '그 뒤에 작은 아이가 그려져 있다. 아이만 색이 그대로 남아 있다.'],
};
// 소굴의 세기. n 무리 크기, hp와 dmg 몸과 힘의 배수, boss 우두머리가 나오는지
const DEN = { n: 5.5, hp: 1.25, dmg: 1.25, boss: 1 };
const GREED = [0, 20, 35, 50, 65]; // 몇 번째로 열 때 터질 확률(%)
const ROOM = {
  // 이번 지도에 붙일 방. 같은 종류는 한 지도에 한 번만 나온다. 마을에 한 번 돌아온 뒤부터 나타난다
  roll(rnd) {
    const a = rnd(), n = !S.flags.rolled ? 0 : a < .15 ? 0 : a < .7 ? 1 : 2, pool = Object.keys(ROOMS), out = [];
    while (out.length < n) { let r = rnd() * pool.reduce((s, k) => s + ROOMS[k].w, 0), i = 0; while ((r -= ROOMS[pool[i]].w) > 0 && i < pool.length - 1) i++; out.push(pool.splice(i, 1)[0]); } return out;
  },
  enter() {
    const m = G.map, z = m.id; G.rooms = []; if (!m.D.sp || m.D.dyn) return;
    m.D.sp.forEach((t, i) => {
      const n = m.D.nodes['sp' + i], id = z + '.' + i, done = !!S.rm[id], r = regOf(z); if (t === 'mural' && S.mural[r] && !done) t = m.D.sp.includes('spring') ? 'greed' : 'spring'; // 한 번 읽은 벽화는 다시 나오지 않는다
      const o = { i, id, t, n, x: n[0] * TS + 8, y: n[1] * TS + 8, done, t0: 0 }; G.rooms.push(o); const rx = (n[2] - 1.6) * TS, ry = ((n[3] || n[2]) - 1.6) * TS, q = n[3] ? 1 : .72;
      if (t === 'greed') o.k = S.rm[id + 'n'] || 0;
      if (t === 'candle') { o.cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: o.x + a * rx * q, y: o.y + b * ry * q + 4, on: done })); o.T = 1.2 + (4 * rx * q + 2 * ry * q) / 92 * 1.3; }
      if (t === 'spike') { o.w = 0; o.q = 0; o.pk = 0; o.sh = 0; }
      if (t === 'den' && !done) {
        const mob = REG[r].mob.filter(k => EN[k].spd && k !== 'worm'); o.foes = []; const put = (k, el) => { let x = o.x, y = o.y + 18; for (let j = 0; j < 30; j++) { const a = rand(TAU), u = rand(.35, .9), X = o.x + Math.cos(a) * rx * u, Y = o.y + Math.sin(a) * ry * u; if (!solidAt(X - 6, Y) && !solidAt(X + 6, Y) && o.foes.every(f => hyp(f.x - X, f.y - Y) > 16)) { x = X; y = Y; break; } } const e = this.denFoe(k, x, y, el); G.ents.push(e); o.foes.push(e); };
        put(pick(mob), true); if (G.tier >= 4) put(pick(mob), true); let b = DEN.n + Math.min(4, G.tier * .6); while (b > 0) { const k = pick(mob); put(k, false); b -= HEAVY[k] || 1; }
      }
    });
  },
  inside: (o, d = 0) => nodeDist(o.n, G.p.x / TS - .5, G.p.y / TS - .5) < d,
  // 보상. 같은 지도에서 세 번까지는 온전히, 그 뒤로는 조금만 준다
  pay(o, go, sh, gear) {
    const z = G.map.id, n = S.rmN[z] || 0, k = n < 3 ? 1 : .4, g = Math.round(go * k * lvGold(G.tier)), s = n < 3 ? sh : Math.min(1, sh); if (g) S.gold += g; S.shard += s; if (g || s) UI.toast((g ? `${ic('gold')}금화 ${g} ` : '') + (s ? `${ic('shard')}별조각 ${s}` : ''));
    if (gear && (n < 3 || Math.random() < .3)) gainItem(rollItem(G.tier + .2, gear)); GAME.addXp(Math.round(40 * k * TIER.xp(G.tier)));
  },
  end(o) { const z = G.map.id; o.done = true; S.rm[o.id] = 1; S.rmN[z] = (S.rmN[z] || 0) + 1; S.rmAll = (S.rmAll || 0) + 1; GAME.save(); },

  // ── 욕심쟁이 상자 ──
  greed(o) {
    const c = GREED[o.k]; if (!o.k) return this.openGreed(o);
    UI.ask(`상자가 히죽 웃는다. 지금까지 ${o.k}번 열었다. 이미 얻은 것은 잃지 않는다.`, [[`한 번 더 연다<small>${['', '금화와 별조각', '장비', '별조각 둘과 금화', '귀한 장비'][o.k]} · 터질 확률 ${c}%</small>`, () => this.openGreed(o)], ['여기서 그만둔다', () => { this.end(o); SND.play('ok'); UI.toast('상자가 아쉬운 듯 입을 다물었다'); }], ['조금 더 생각한다', () => { }]]);
  },
  openGreed(o) {
    const i = o.k; burst(o.x, o.y - 10, 18, '#d8a0ff', 80, 1);
    if (Math.random() * 100 < GREED[i]) { // 터졌다
      this.end(o); o.burst = 1; SND.play('boom'); SND.play('roar', { g: .5, k: 1.4 }); shake(6); const mob = REG[regOf(G.map.id)].mob.filter(k => EN[k].spd);
      for (let n = 0; n < 2 + Math.min(2, i); n++) { const at = GAME.vigSpot(o, 30, 80, 10, 30); if (!at) continue; const e = makeEnemy(pick(mob), at[0], at[1], !n && i > 1); e.awake = true; e.hx = o.x; e.hy = o.y; e.t = rand(.6, 1.1); G.ents.push(e); GAME.poof(at[0], at[1]); } return UI.banner('상자가 터졌다', '안에 숨어 있던 그림자가 튀어나왔다');
    }
    SND.play('chest', { k: 1 + i * .08 }); o.k++; S.rm[o.id + 'n'] = o.k; [() => this.pay(o, 45, 0), () => this.pay(o, 45, 1), () => this.pay(o, 0, 0, 'chest'), () => this.pay(o, 60, 2), () => this.pay(o, 0, 1, 'boss')][i]();
    if (o.k >= GREED.length) { this.end(o); UI.banner('상자를 비웠다', '상자가 만족한 얼굴로 잠들었다'); } else GAME.save();
  },
  // ── 가시 방: 두 줄 걸러 솟는다. 예고 뒤에 잠깐 올라온다. 자물쇠가 풀릴수록 빨라진다 ──
  hot(o, cx, cy) { const dx = cx - o.n[0], dy = cy - o.n[1], v = o.pk === 0 ? dy : o.pk === 1 ? dx : Math.max(Math.abs(dx), Math.abs(dy)); return (((v + o.sh) % 4) + 4) % 4 < 2; },
  spikes(o, dt) {
    const p = G.p; if (o.done) return; if (!this.inside(o, .5)) { o.w = 0; o.q = Math.max(0, o.q - dt * .5); return; }
    const was = o.w; o.w += dt * (1 + .45 * o.q / 7); if (o.w >= 1.55) { o.w = 0; o.pk = randi(0, 2); o.sh = (o.sh + randi(1, 3)) % 4; } if (was < .8 && o.w >= .8) SND.play('block', { g: .5, k: .7 });
    if (o.w >= .8 && o.w < 1.1 && this.hot(o, p.x >> 4, p.y >> 4) && p.inv <= 0) { const hp = S.hp; hurt(7 * TIER.dmg(G.tier), p.x, p.y + 6); if (S.hp < hp) o.q = Math.max(0, o.q - 1.5); if (G.mode !== 'play') return; }
    if (hyp(p.x - o.x, p.y - o.y) < 44) { const q = o.q; o.q += dt; if (Math.floor(q) !== Math.floor(o.q)) SND.play('tip', { g: .6 }); if (o.q >= 7) { this.end(o); SND.play('chest'); burst(o.x, o.y - 8, 26, '#ffe9a0', 80, 1); this.pay(o, 70, 1, 'chest'); } } else o.q = Math.max(0, o.q - dt * .4);
  },
  // ── 잠든 소굴: 절반이 쓰러지면 우두머리가 나온다 ──
  denFoe(k, x, y, el, hp = 1) { const e = makeEnemy(k, x, y, el); e.hp = e.max = Math.round(e.max * DEN.hp * hp); e.dmg *= DEN.dmg; e.den = 1; return e; },
  denBoss(o) {
    o.boss = 1; const mob = REG[regOf(G.map.id)].mob.filter(k => EN[k].spd && k !== 'worm'), big = mob.slice().sort((a, b) => (HEAVY[b] || 1) - (HEAVY[a] || 1))[0];
    for (let n = 0; n < (G.tier >= 2 ? 3 : 1); n++) { const at = GAME.vigSpot(o, 30, 80, 10, 30) || [o.x, o.y + 20], e = this.denFoe(n ? pick(mob) : big, at[0], at[1], !n, n ? 1 : 1.2 + Math.min(.5, G.tier * .1)); e.awake = true; e.hx = o.x; e.hy = o.y + 20; e.t = rand(.8, 1.2); G.ents.push(e); o.foes.push(e); GAME.poof(at[0], at[1]); }
    SND.play('roar', { g: .6, k: 1.2 }); shake(4); UI.banner('우두머리가 깨어났다', '이놈까지 쓰러뜨려야 상자가 열린다');
  },
  den(o) {
    if (o.done) return; const L = o.foes.filter(e => e.hp > 0); if (o.foes.some(e => e.awake) && !o.woke) { o.woke = 1; SND.play('notice'); } for (const e of L) if (o.woke && !e.awake && hyp(e.x - G.p.x, e.y - G.p.y) < 240) e.awake = true;
    if (DEN.boss && !o.boss && o.woke && L.length <= o.foes.length / 2) return this.denBoss(o);
    if (o.woke && L.length && L.every(e => !e.awake)) o.woke = 0; if (!L.length && !o.open) { o.open = 1; SND.play('gate'); burst(o.x, o.y - 10, 24, '#ffe9a0', 80, 1); UI.toast('소굴이 조용해졌다. 상자가 열린다'); }
  },
  // ── 촛대 방 ──
  candle(o, dt) {
    if (o.done) return; const p = G.p; for (const c of o.cs) if (!c.on && hyp(p.x - c.x, p.y - c.y) < 17) { c.on = true; if (!(o.lim > 0)) o.lim = o.T; SND.play('candle'); burst(c.x, c.y - 18, 18, '#ffd27a', 70, 1); }
    if (o.cs.every(c => c.on)) { this.end(o); o.lim = 0; SND.play('lamp'); this.pay(o, 60, 1, Math.random() < .5 ? 'chest' : null); return UI.banner('네 촛불이 이어졌다', '벽 틈에서 숨겨 둔 것이 나왔다'); }
    if (o.lim > 0 && (o.lim -= dt) <= 0) { o.cs.forEach(c => c.on = false); SND.play('no'); UI.toast('촛불이 꺼졌다. 다시 켜 보자'); }
  },
  // ── 별빛 샘 ──
  spring(o) {
    const p = G.p; UI.ask('물속에 별이 떠 있다. 한 번 손을 대면 사라질 것 같다.', [['지금 마신다<small>체력과 기름이 가득 차고, 90초 동안 체력이 조금씩 돌아온다</small>', () => this.drink(o)], [`병에 담는다<small>회복약 2 · 기름병 1 (지금 ${S.pot}/${maxPot()}, ${S.flask}/${MAXFLASK})</small>`, () => this.bottle(o), S.pot >= maxPot() && S.flask >= MAXFLASK], ['그냥 둔다', () => { }]]);
  },
  drink(o) { this.end(o); S.hp = G.p.st.maxhp; S.oil = G.p.st.maxoil; G.regen = 90; SND.play('lamp'); burst(G.p.x, G.p.y - 8, 30, '#9ad8ff', 80, 1); UI.banner('별빛이 스몄다', '90초 동안 체력이 조금씩 돌아온다'); },
  bottle(o) { this.end(o); S.pot = Math.min(maxPot(), S.pot + 2); S.flask = Math.min(MAXFLASK, S.flask + 1); SND.play('get'); UI.toast(`${ic('pot')}회복약과 ${ic('flask')}기름병을 채웠다`); },
  // ── 지워진 벽화 ──
  mural(o) { const r = regOf(G.map.id); UI.dialog('벽화', MURALS[r], () => { S.mural[r] = 1; this.end(o); SND.play('page'); this.pay(o, 0, 2); UI.toast(`벽화를 기억했다 (${Object.keys(S.mural).length}/9)`); }); },

  tick(dt) {
    if (G.regen > 0 && G.mode === 'play') { G.regen -= dt; S.hp = Math.min(G.p.st.maxhp, S.hp + G.p.st.maxhp * .006 * dt); }
    for (const o of G.rooms || []) { if (G.mode !== 'play') return; if (!o.told && !o.done && this.inside(o, -.5) && !G.boss && !G.vig) { o.told = 1; UI.banner(ROOMS[o.t].name, ROOMS[o.t].desc); UI.tip('room'); } if (o.t === 'spike') this.spikes(o, dt); else if (o.t === 'den') this.den(o); else if (o.t === 'candle') this.candle(o, dt); }
  },
  near(c) {
    if (G.vig) return; for (const o of G.rooms || []) {
      if (o.done) continue; if (o.t === 'greed') c(o.x, o.y, { txt: o.k ? '한 번 더 열기' : '열기', rad: 34, h: 28, f: () => this.greed(o) }); if (o.t === 'spring') c(o.x, o.y, { txt: '손 담그기', rad: 34, h: 20, f: () => this.spring(o) }); if (o.t === 'mural') c(o.x, o.y, { txt: '벽화 보기', rad: 34, h: 34, f: () => this.mural(o) });
      if (o.t === 'den') c(o.x, o.y, { txt: o.open ? '열기' : '잠긴 상자', rad: 34, h: 28, f: () => { if (!o.open) { SND.play('no'); return UI.toast('무리를 모두 물리쳐야 열린다'); } this.end(o); SND.play('chest'); burst(o.x, o.y - 10, 30, '#ffe9a0', 90, 1); this.pay(o, 130, 3, 'elite'); } });
    }
  },

  // ── 그리기 ──
  floor(ox, oy) {
    for (const o of G.rooms || []) { if (o.t !== 'spike' || !onScr(o.x - ox, o.y - oy, 140)) continue; const m = G.map, n = o.n, rx = Math.ceil(n[2]), ry = Math.ceil(n[3] || n[2]), up = !o.done && o.w >= .8 && o.w < 1.1, warn = !o.done && o.w > 0 && o.w < .8;
      for (let y = n[1] - ry; y <= n[1] + ry; y++) for (let x = n[0] - rx; x <= n[0] + rx; x++) { if (nodeDist(n, x, y) > 0 || !m.t[y * m.w + x]) continue; const X = x * TS - ox, Y = y * TS - oy, h = (up || warn) && this.hot(o, x, y);
        if (h) { g.globalAlpha = up ? .5 : .16 + .22 * o.w; g.fillStyle = '#ff5a4a'; g.fillRect(R(X), R(Y), 16, 16); g.globalAlpha = 1; }
        for (const [a, b] of [[4, 5], [11, 5], [4, 12], [11, 12]]) { g.fillStyle = INK; g.fillRect(R(X + a - 1), R(Y + b - 1), 3, 2); if (h && up) { g.fillStyle = '#c8cce0'; g.fillRect(R(X + a), R(Y + b - 7), 1, 7); g.fillRect(R(X + a - 1), R(Y + b - 3), 3, 3); g.fillStyle = '#ffffff'; g.fillRect(R(X + a), R(Y + b - 8), 1, 2); } else if (h) { g.fillStyle = '#e8a090'; g.fillRect(R(X + a), R(Y + b - 2), 1, 2); } } } }
  },
  draw(o, ox, oy) {
    const x = o.x - ox, y = o.y - oy; if (!onScr(x, y, 140)) return; const A = ART.rm;
    if (o.t === 'greed') { shadow(x, y, 12); const j = o.k && !o.done ? Math.sin(G.t * 9) * .6 : 0; spr(A.greed[o.burst || o.k >= GREED.length ? 1 : 0], x - 13 + j, y - 22); }
    if (o.t === 'den') { shadow(x, y, 12); spr(ART.bigchest[o.done ? 1 : 0], x - 13, y - 22); if (!o.done && !o.open) { g.fillStyle = INK; g.fillRect(R(x) - 4, R(y) - 14, 8, 8); g.fillStyle = '#c04a6a'; g.fillRect(R(x) - 3, R(y) - 13, 6, 6); } for (const e of o.foes || []) if (!e.awake && e.hp > 0 && (G.t + e.ph) % 2 < 1.2) { g.fillStyle = '#b8c0ff'; const q = R(((G.t + e.ph) % 2) * 5); g.fillRect(R(e.x - ox) + 5, R(e.y - oy) - 20 - q, 3, 1); g.fillRect(R(e.x - ox) + 6, R(e.y - oy) - 19 - q, 1, 1); g.fillRect(R(e.x - ox) + 5, R(e.y - oy) - 18 - q, 3, 1); } }
    if (o.t === 'spike') { shadow(x, y, 9); spr(ART.chest[o.done ? 1 : 0], x - 9, y - 14); if (!o.done && o.q > 0) { g.fillStyle = INK; g.fillRect(R(x) - 16, R(y) - 24, 32, 5); g.fillStyle = '#4a4c78'; g.fillRect(R(x) - 15, R(y) - 23, 30, 3); g.fillStyle = '#ffc05a'; g.fillRect(R(x) - 15, R(y) - 23, Math.round(30 * clamp(o.q / 7, 0, 1)), 3); } if (!o.done && this.inside(o, .5)) ringPx(x, y, 44, '#ffc86a', .8, 2.5); }
    if (o.t === 'spring') { shadow(x, y, 13); spr(A.spring[o.done ? 1 : 0], x - 15, y - 14); if (!o.done) for (let i = 0; i < 3; i++) { const a = G.t * .8 + i * 2.1; g.fillStyle = '#e8f8ff'; g.fillRect(R(x + Math.cos(a) * 8), R(y - 6 + Math.sin(a) * 3), 1, 1); } }
    if (o.t === 'mural') { shadow(x, y, 15); spr(A.mural, x - 18, y - 32); }
    if (o.t === 'candle') { for (const c of o.cs) { shadow(c.x - ox, c.y - oy, 6); spr(ART.candles[c.on ? 1 : 0], c.x - ox - 11, c.y - oy - 23); } if (o.lim > 0) ringPx(x, y, 6 + 26 * o.lim / o.T, '#ffc86a', .85, 1.5); }
  },
  glow(ox, oy, add) { for (const o of G.rooms || []) if (o.t === 'candle') for (const c of o.cs) if (c.on) { flame(c.x - ox, c.y - 17 - oy, 4, undefined, undefined, undefined, c.x); add(c.x, c.y - 19, 30, '255,190,100', .38); } },
  light(li) { for (const o of G.rooms || []) { if (!o.done) li(o.x, o.y - 8, 70, ROOMS[o.t].c); if (o.cs) for (const c of o.cs) li(c.x, c.y - 18, c.on ? 80 : 24, c.on ? '255,205,130' : '80,80,120'); } },
};

function buildRoomArt() {
  const P = (w, h, f) => { const c = mk(w, h), x = c.getContext('2d'); f((X, Y, W, H, col) => { x.fillStyle = col; x.fillRect(X, Y, W, H); }, x); return c; }, I = '#12101f';
  ART.rm = {
    greed: [0, 1].map(o => P(27, 24, (r, x) => { x.imageSmoothingEnabled = false; x.drawImage(ART.bigchest[o], 0, 0); x.globalCompositeOperation = 'source-atop'; r(0, 0, 27, 24, 'rgba(120,50,170,.42)'); x.globalCompositeOperation = 'source-over'; if (!o) { r(6, 5, 4, 3, I); r(17, 5, 4, 3, I); r(7, 6, 2, 1, '#ffe14a'); r(18, 6, 2, 1, '#ffe14a'); for (let i = 5; i < 22; i += 3) { r(i, 11, 2, 2, '#f4ecd8'); r(i + 1, 13, 1, 1, '#f4ecd8'); } } })),
    spring: [0, 1].map(o => P(30, 18, r => { r(5, 1, 20, 16, I); r(2, 4, 26, 11, I); r(6, 2, 18, 14, '#7a7898'); r(3, 5, 24, 9, '#7a7898'); r(6, 2, 18, 2, '#a8a6c4'); r(7, 5, 16, 8, o ? '#2a2840' : '#2c6aa8'); r(5, 7, 20, 5, o ? '#2a2840' : '#2c6aa8'); if (!o) { r(8, 6, 12, 2, '#6ab8ec'); r(12, 9, 8, 1, '#a8e0ff'); r(10, 11, 3, 1, '#ffffff'); } })),
    mural: P(36, 34, r => { r(1, 1, 34, 33, I); r(2, 2, 32, 30, '#565274'); r(2, 2, 32, 2, '#8682a6'); r(2, 30, 32, 2, '#3a3654'); r(5, 6, 26, 21, '#3c3858'); r(8, 18, 2, 6, '#c8a878'); r(8, 16, 2, 2, '#e8d0a8'); r(13, 18, 2, 6, '#a88a68'); r(13, 16, 2, 2, '#e8d0a8'); r(18, 18, 2, 6, '#c8a878'); r(18, 16, 2, 2, '#e8d0a8'); r(25, 12, 3, 12, '#8a6a48'); r(24, 8, 5, 5, '#ffc05a'); r(25, 9, 3, 3, '#fff0c0'); r(6, 25, 24, 1, '#7a6a88'); r(20, 8, 1, 8, '#2a2640'); r(19, 12, 1, 6, '#2a2640'); r(21, 20, 1, 6, '#2a2640'); }),
  };
}
