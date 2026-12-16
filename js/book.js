'use strict';
// 등지기의 수첩: 만난 그림자와 이긴 보스를 적는다. 저장: S.book = { k: {적: 처치}, b: {보스: {n, m: {별: 1}}}, g: 받은 보답 }
// 보스마다 별 셋. 약해지지 않은 보스를 이겼을 때만 얻는다
const STARS = { pot: '약 없이', hit: '열다섯 대 넘게 맞지 않고', fast: '제때' };
const FAST = t => t === 'night' ? 210 : EN[t].mid ? 75 : 120, secs = n => `${n >= 60 ? Math.floor(n / 60) + '분' : ''}${n % 60 ? (n >= 60 ? ' ' : '') + n % 60 + '초' : ''}`;
const BOOK_GIFT = [[10, '별빛 무기'], [25, '별빛 무기'], [40, '별빛 장식'], [57, '깃든 힘이 있는 별빛 무기']];
const KNOW = [10, 30]; // 버릇이 적히는 수, 피해가 오르는 수
const HABIT = {
  soot: '튀어 오르기 전에 잠깐 웅크린다. 옆으로 한 걸음이면 빗나간다.', moth: '빨갛게 떨면 곧 내리꽂는다. 물리면 기름을 빼앗긴다.', rooter: '움직이지 않는다. 씨앗을 뱉은 뒤가 빈다.', frog: '한 번에 멀리 뛴다. 내려앉은 자리에서 잠시 쉰다.',
  wisp: '천천히 따라오는 빛을 쏜다. 베면 사라진다. 다가가면 물러나니 벽 쪽으로 몰자.', book: '책장을 세 갈래로 날린다. 가까이 붙으면 물러난다.', wraith: '등 뒤로 옮겨 온다. 사라지면 바로 구르자.', knight: '앞은 방패가 막는다. 돌진을 피하고 뒤를 치자. 무기 기술은 방패를 뚫는다.',
  beetle: '돌진하다 벽에 부딪히면 튕긴다. 돌진한 뒤 쉴 때는 껍질이 열린다. 망치와 도끼는 늘 통한다.', bomber: '멀리서 폭약을 던진다. 쓰러뜨려도 그 자리에서 한 번 더 터진다.', crab: '옆으로 돌며 다가온다. 걸을 때는 단단하고, 집게를 휘두른 뒤가 무르다.', drown: '느리지만 물줄기가 길게 뻗는다. 맞으면 발이 무거워진다. 옆으로 피하자.',
  worm: '땅속에 있는 동안은 벨 수 없다. 솟아서 세 번 뱉고 다시 숨는다.', vixen: '스쳐 지나간 뒤 유리 조각을 뿌린다. 지나간 뒤에도 방심하지 말자.', wolf: '둘레를 돌다 한 마리씩 덤빈다. 덤빈 뒤 잠깐 쉰다.', piper: '피리를 불면 둘레의 적이 빨라진다. 먼저 쓰러뜨리자.',
  mask: '등을 보이면 빠르게 달려온다. 마주 보고 있으면 느리다.', thief: '달려들어 금화를 훔치고 달아난다. 쓰러뜨리면 되찾는다.', judge: '발밑의 원과 십자로 뻗는 선을 함께 내린다. 비스듬히 물러서자.', imp: '붙어서 터진다. 터질 때 옆의 적도 다친다.',
  bellman: '종을 치면 고리가 퍼진다. 고리를 향해 구르자.', shade: '당신과 닮았다. 베려 하면 물러서고, 두 번 이어 달려들기도 한다.',
};
const BOSSES = REGIONS.flatMap(r => [REG[r].mid, REG[r].boss]).concat('night');
const BOOK = {
  fight: null, pics: {},
  get d() { const b = S.book = S.book && typeof S.book === 'object' ? S.book : {}; b.k = b.k || {}; b.b = b.b || {}; return b; },
  kill(e) { const b = this.d.k, t = e.type; if (!HABIT[t] || e.small) return; const n = b[t] = (+b[t] || 0) + 1; if (n === KNOW[1]) UI.toast(`수첩: ${EN[t].name}${eul(EN[t].name, '을', '를')} 잘 안다. 주는 피해 +5%`); else if (n === KNOW[0]) UI.toast(`수첩: ${EN[t].name}의 버릇을 적었다`); },
  mult(e) { return S.book && S.book.k && S.book.k[e.type] >= KNOW[1] && !e.def.boss ? 1.05 : 1; },
  begin(b) { if (G.run && G.run.kind === 'dream') b.xpk = b.gk = 0; this.fight = { t: G.t, pot: 0, hit: 0, fair: b.hp >= b.max && (G.run && G.run.kind === 'dream' || !S.fails[b.type]) }; },
  // 이겼을 때. 새로 얻은 별을 돌려준다
  win(b) {
    const f = this.fight, B = this.d.b, r = B[b.type] = B[b.type] && typeof B[b.type] === 'object' ? B[b.type] : { n: 0, m: {} }; r.n = (+r.n || 0) + 1; r.m = r.m || {}; this.fight = null; G.fightT = f ? Math.round(G.t - f.t) : 0; if (!f || !f.fair) return [];
    const s = G.fightT = Math.round(G.t - f.t), got = [!f.pot && 'pot', f.hit <= 15 && 'hit', s <= FAST(b.type) && 'fast'].filter(k => k && !r.m[k]); for (const k of got) r.m[k] = 1; if (got.length) { S.shard += got.length; after(6, () => UI.toast(`수첩에 별 ${got.length}개: ${got.map(k => STARS[k]).join(', ')} ${ic('shard')}${got.length}`)); } return got;
  },
  stars() { const b = this.d.b; return BOSSES.reduce((n, t) => n + (b[t] && b[t].m ? Object.keys(STARS).filter(k => b[t].m[k]).length : 0), 0); },
  // 이미 이긴 보스는 예전 기록에서도 채운다
  fill() { const b = this.d.b; for (const z of LAMP_ZONES) if (S.bosses[z] || yearOf()) { const t = MAPS[z].boss; if (!b[t]) b[t] = { n: 1, m: {} }; } if (S.well >= 30 && !b.night) b.night = { n: 1, m: {} }; },
  gift() {
    const g = this.d.g || 0, G0 = BOOK_GIFT[g]; if (!G0 || this.stars() < G0[0]) return; this.d.g = g + 1; const it = rollItem(curTier() + .5, 'boss', { fine: 1, kind: g === 2 ? 'c' : 'w' }); if (g === 3 && !it.tr) it.tr = pick(Object.keys(TRAITS)); UI.close(() => { gainItem(it); GAME.save(); });
  },
  // 이긴 보스를 꿈에서 다시 만난다. 지금의 세기에 맞춰진다
  dream(t) {
    const ok = G.map.id === 'hub', r = this.d.b[t], p = G.p; if (!ok) { SND.play('no'); return UI.toast('꿈은 마을에서만 꿀 수 있다'); }
    UI.ask(`${EN[t].name}${eul(EN[t].name, '을', '를')} 꿈에서 다시 만날까? 지금의 당신만큼 강하다. 져도 잃는 것은 없고, 쓴 약은 돌아온다.`, [['눈을 감는다', () => { G.run = { kind: 'dream', n: 0, boss: t, back: ['hub', [p.x >> 4, p.y >> 4]] }; GAME.save(); GAME.travel('deep'); }], ['그만둔다', () => { }]]);
  },
  floor() { const t = G.run.boss, z = LAMP_ZONES.find(z => MAPS[z].boss === t); return makeFloor({ theme: z ? 'cave_' + regOf(z) : 'deep', tier: yearOf() ? yearTier() : clamp(seeds() * .95, 1, 8.5), mob: [], boss: t, label: `꿈 · ${EN[t].name}` }); },
  won(b, got) { const g = G.fightT; S.pot = Math.max(S.pot, G.kit[0]); S.flask = Math.max(S.flask, G.kit[1]); S.hp = G.p.st.maxhp; S.oil = G.p.st.maxoil; after(1.2, () => { UI.banner('꿈에서 깬다', got.length ? `새 별 ${got.length}개` : secs(g)); after(2.6, () => GAME.surface()); }); },
  pic(t) { if (this.pics[t]) return this.pics[t]; let i = ART[t]; if (i && i.down) i = i.down; if (Array.isArray(i)) i = i[0]; return this.pics[t] = i && i.toDataURL ? i.toDataURL() : ''; },
  tab(c) {
    this.fill(); const d = this.d, st = this.stars(), g = BOOK_GIFT[d.g || 0], known = Object.keys(HABIT).filter(t => d.k[t]).length;
    c.append(el('div', 'quest', `<b>이긴 보스 · 별 ${st}/${BOSSES.length * 3}</b><span>별 셋은 차례대로 약 없이, 열다섯 대 넘게 맞지 않고, 적힌 시간 안에 이기면 얻는다. 상처가 남거나 지친 보스에게서는 얻지 못한다. 고르면 꿈에서 다시 겨룬다.</span>`));
    if (g) c.append(btn(st >= g[0] ? `별 ${g[0]}개의 보답을 받는다<em>${g[1]}</em>` : `별 ${g[0]}개를 모으면<em>${g[1]}</em>`, () => this.gift(), { dis: st < g[0] }));
    const B = el('div', 'bks'); for (const t of BOSSES) { const r = d.b[t]; B.append(r ? btn(`<img src="${this.pic(t)}" alt=""><div>${EN[t].name}<small>${Object.keys(STARS).map(k => `<i class="${r.m && r.m[k] ? 'y' : ''}" title="${STARS[k]}">★</i>`).join('')} ${+r.n || 0}번 이김 · ${secs(FAST(t))}</small></div>`, () => { if (G.map.id !== 'hub') return this.dream(t); UI.close(() => this.dream(t)); }, { cls: 'bk' }) : el('div', 'bk none', '<div>아직 만나지 못했다</div>')); } c.append(B);
    c.append(el('div', 'quest', `<b>만난 그림자 ${known}/${Object.keys(HABIT).length}</b><span>${KNOW[0]}번 물리치면 버릇을 적고, ${KNOW[1]}번 물리치면 주는 피해가 5% 오른다.</span>`));
    const M = el('div', 'bks mobs'); for (const t in HABIT) { const n = +d.k[t] || 0; M.append(el('div', 'bk' + (n ? '' : ' none'), n ? `<img src="${this.pic(t)}" alt=""><div>${EN[t].name} <em>${n}</em>${n >= KNOW[1] ? ' <i class="y">피해 +5%</i>' : ''}<small>${n >= KNOW[0] ? HABIT[t] : `버릇을 알려면 ${KNOW[0] - n}번 더`}</small></div>` : '<div>아직 만나지 못했다</div>')); } c.append(M);
  },
};
