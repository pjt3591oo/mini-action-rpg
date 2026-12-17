'use strict';
// HUD, 대화, 메뉴 (DOM)
const $ = s => document.querySelector(s);
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function btn(label, fn, o = {}) {
  const tx = label + (o.sub ? `<small>${o.sub}</small>` : ''), b = el('button', 'opt ' + (o.icon ? 'hasic ' : '') + (o.cls || ''), o.icon ? ic(o.icon) + `<div>${tx}</div>` : tx); b.type = 'button'; if (o.dis) b.setAttribute('aria-disabled', 'true');
  b.onclick = ev => { ev.stopPropagation(); if (o.dis) { SND.play('no'); return; } SND.play('ok'); fn(); }; return b;
}

const UI = {
  cur: null, queue: [], base: 'play', _t: null, hud: {},

  // ── 모달: 하나씩만 열고 나머지는 줄을 세운다 ──
  modal(cls, build, o = {}) {
    if (this.cur) { this.queue.push([cls, build, o]); return; }
    const root = el('div', 'modal ' + cls), box = el('div', 'box'); root.append(box); $('#ui').append(root);
    this.cur = { root, box, build, o }; if (G.mode !== 'title') G.mode = 'ui'; K.hit = {};
    this.redraw(); if (o.click) root.onclick = o.click;
  },
  redraw(focus = 0) { const c = this.cur; c.box.innerHTML = ''; c.build(c.box); const f = this.opts(); if (f.length && !c.o.nofocus) this.focus(f[Math.min(focus, f.length - 1)]); },
  focus(b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); if (b.onfocus) b.onfocus(); },
  again() { this.redraw(Math.max(0, this.opts().indexOf(document.activeElement))); },
  opts() { return this.cur ? [...this.cur.root.querySelectorAll('.opt, input[type=range]')] : []; },
  close(cb) { const c = this.cur; if (!c) return; c.root.remove(); this.cur = null; if (cb) cb(); if (!this.cur && this.queue.length) this.modal(...this.queue.shift()); if (!this.cur && G.mode === 'ui') G.mode = 'play'; },
  key(e) {
    const c = this.cur; if (!c) return false; if (['F5', 'F11', 'F12'].includes(e.code)) return false; if (e.target.tagName === 'INPUT' && ['ArrowLeft', 'ArrowRight'].includes(e.code)) return false;
    const ok = ['KeyE', 'Enter', 'Space', 'KeyJ'].includes(e.code); if (c.o.key && c.o.key(e, ok)) return true; if (e.repeat && ok) return true;
    const f = this.opts(), i = f.indexOf(document.activeElement);
    const dir = { ArrowDown: [0, 1], KeyS: [0, 1], ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0] }[e.code];
    if (dir && f.length) { this.move(f, i, dir); SND.play('ui'); }
    else if (ok && i >= 0) f[i].click(); else if (/^Digit[1-9]$/.test(e.code) && f[+e.code[5] - 1] && c.o.digits) f[+e.code[5] - 1].click();
    else if (c.o.esc && ['Escape', 'KeyI', 'KeyM', 'KeyC', 'Tab'].includes(e.code)) { SND.play('close'); this.close(); } return true;
  },

  move(f, i, [dx, dy]) {
    if (i < 0) { this.focus(f[0]); return; } const pg = this.cur.root.querySelector('.page'), roll = () => { if (!pg || !dy) return false; const o = pg.scrollTop; pg.scrollTop += dy * 110; return Math.abs(pg.scrollTop - o) > 1; };
    const c = b => { const r = b.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2, r]; }, [x, y, r0] = c(f[i]); let best = null, bd = 1e9;
    for (const b of f) { if (b === f[i]) continue; const [X, Y, r] = c(b), ahead = dx ? (dx > 0 ? r.left - r0.right : r0.left - r.right) : (dy > 0 ? r.top - r0.bottom : r0.top - r.bottom); if (ahead < -4) continue; const side = dx ? Math.max(0, r.top - r0.bottom, r0.top - r.bottom) + Math.abs(Y - y) * .1 : Math.max(0, r.left - r0.right, r0.left - r.right) + Math.abs(X - x) * .1; const d = ahead + side * 3; if (d < bd) { bd = d; best = b; } }
    // 더 고를 것이 없으면 글을 넘긴다
    if ((!best || dy < 0 && best.classList.contains('tab') && pg && pg.scrollTop > 0) && roll()) return;
    this.focus(best || f[(i + dx + dy + f.length) % f.length]);
  },

  // ── 알림 ──
  toast(t) { const d = el('div', 'toast', t), b = $('#toasts'); if ([...b.children].some(c => c.textContent === t)) return; b.append(d); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => d.classList.add('out'), 3000); setTimeout(() => d.remove(), 3500); },
  banner(a, b, k) { const d = $('#banner'); d.innerHTML = `${k ? ic(k) : ''}<b>${a}</b><span>${b || ''}</span>`; d.classList.remove('show'); void d.offsetWidth; d.classList.add('show'); },
  zoneTitle(z) { this.banner(ZONES[z].name, ZONES[z].sub); },
  // 처음 겪는 상황의 안내. 하나씩 차례로 보여 준다
  tips: [],
  tip(id) { if (S.tips[id] || this.tips.includes(id)) return; S.tips[id] = 1; this.tips.push(id); },
  tickTip(dt) {
    const d = $('#tip'); if (G.mode !== 'play') { d.classList.toggle('show', false); return; }
    if (this.tipT > 0) { d.classList.toggle('show', true); this.tipT -= dt; if (this.tipT <= 0) d.classList.remove('show'); return; }
    this.tipGap = (this.tipGap || 0) - dt; if (this.tips.length && this.tipGap <= 0) { const t = TIPS[this.tips.shift()]; SND.play('tip'); d.innerHTML = `<b>${t[0]}</b><p>${PAD.text(t[1])}</p>`; this.tipT = 5 + t[1].replace(/<[^>]*>/g, '').length * .06; this.tipGap = .8; d.classList.add('show'); }
  },
  hurt() { const v = $('#hurt'); v.classList.remove('show'); void v.offsetWidth; v.classList.add('show'); },

  // ── 대화 ──
  portrait(who) {
    let i = who === '깜장이' || who === 'catnpc' ? ART.cat : ART.npc[who] ? ART.npc[who].down[0] : ART[who]; if (!who || !i) return null; if (i.down) i = i.down[0]; else if (Array.isArray(i)) i = i[0];
    const c = mk(20, 20), x = c.getContext('2d'); x.imageSmoothingEnabled = false; if (i.width > 30) { const s = 20 / i.width * 1.5; x.drawImage(i, 10 - i.width * s / 2, 0, i.width * s, i.height * s); } else if (i === ART.cat) x.drawImage(i, 2, 5); else x.drawImage(i, 2, 2); c.className = 'face'; return c;
  },
  dialog(who, lines, done, id) {
    let n = 0, full = '', shown = 0, txt, hint; const next = () => { if (shown < full.length) { shown = full.length; txt.textContent = full; hint.style.opacity = 1; return; } if (++n >= lines.length) this.close(done); else start(); };
    const start = () => { full = lines[n]; shown = 0; txt.textContent = ''; hint.style.opacity = 0; };
    this.modal('dialog', b => { const f = this.portrait(id || who); if (f) b.append(f); const t = el('div', 'say'); t.append(el('div', 'who', who)); txt = el('p'); hint = el('i', 'next', 'E ▾'); t.append(txt, hint); b.append(t); start(); }, { click: next, nofocus: 1, key: (e, ok) => { if ((ok || e.code === 'Escape') && !e.repeat) next(); return true; }, tick: dt => { if (shown < full.length) { const o = shown | 0; shown = Math.min(full.length, shown + dt * 42); if ((shown | 0) !== o) { txt.textContent = full.slice(0, shown | 0); if ((shown | 0) % 2 === 0) SND.play('text'); } if (shown >= full.length) { txt.textContent = full; hint.style.opacity = 1; } } } });
  },
  ask(q, list) { this.modal('ask', b => { b.append(el('p', 'q', q)); list.forEach(([t, f, dis]) => b.append(btn(t, () => this.close(f), { dis }))); }); },
  note(t) { SND.play('page'); this.modal('note', b => { t.split('\n\n').forEach((s, i) => b.append(el(i ? 'p' : 'h3', '', s))); b.append(btn('접어 넣는다', () => this.close())); }, { esc: 1 }); },
  story(lines, done) { let n = 0, p; const next = () => { if (++n >= lines.length) this.close(done); else show(); }, show = () => { p.textContent = lines[n]; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }; this.modal('story', b => { p = el('p'); b.append(p, el('i', 'next', 'E 또는 클릭')); show(); }, { click: next, nofocus: 1, key: (e, ok) => { if (ok && !e.repeat) next(); if (e.code === 'Escape') this.close(done); return true; } }); },
  ending(E) { const t = S.time, mm = `${Math.floor(t / 3600)}시간 ${Math.floor(t / 60) % 60}분`; this.story(E.lines, () => { this.modal('story final', b => { b.append(el('h1', '', E.title), el('p', 'in stat', `${S.year ? yearName(S.year) + ' · ' + NIGHTS[S.night].name + '<br>' : ''}함께한 시간 ${mm} · 레벨 ${S.lvl}<br>켠 등 ${lampCount()}/72 · 읽은 이름 ${pageCount()}/18 · 물리친 그림자 ${S.kills} · 꺼진 횟수 ${S.deaths}`), btn('마을에 남는다', () => { this.close(); GAME.save(); SND.music('hub'); UI.toast('큰등 앞에서 다음 해의 밤을 맞을 수 있다'); }), btn('다음 해의 밤을 맞는다', () => { this.close(); GAME.save(); SND.music('hub'); YEAR.choose(); }), btn('처음 화면으로', () => { GAME.save(); this.close(); this.title(); })); }); }); },
  dead(lost, cb, hint, home) { this.modal('story dead', b => { b.append(el('h1', '', '등불이 꺼졌다'), el('p', 'in stat', lost ? `어둠 속에 금화 ${lost}을 흘렸다.` : hint ? '가진 것은 그대로다. 싸우며 쓴 약도 돌아왔다.' : '아직 잃을 것이 없다.'), ...(hint ? [el('ul', 'hints', hint.map(h => `<li>${h[0]}</li>`).join(''))] : []), btn('마지막 등에서 다시', () => this.close(cb)), ...(hint && hint.some(h => h[1]) ? [btn('마을로 돌아가 준비한다', () => this.close(home))] : [])); }); },

  // ── 성장·거래 ──
  openLevel() {
    const pool = Object.keys(PERKS).filter(k => (S.perks[k] || 0) < PERKS[k].max), c = []; while (c.length < 3 && pool.length) c.push(pool.splice(randi(0, pool.length - 1), 1)[0]);
    if (!c.length) { S.pend = 0; S.shard += 2; this.toast('더 깨달을 것이 없다. 대신 별조각 2개를 얻었다'); return; }
    this.modal('level', b => { b.append(el('h2', '', `레벨 ${S.lvl}`), el('p', 'q', S.pend > 1 ? `깨달음을 고른다. ${S.pend}번 남았다` : '깨달음 하나를 고른다')); const r = el('div', 'cards'); c.forEach(k => { const n = S.perks[k] || 0, P = PERKS[k]; r.append(btn(`${ic('p_' + k)}<b>${P.name}</b><span>${P.desc}</span><em>${'●'.repeat(n)}<u>●</u>${'○'.repeat(P.max - n - 1)}</em>`, () => this.close(() => { S.perks[k] = n + 1; S.pend--; calcStats(); if (k === 'hide') S.hp = Math.min(G.p.st.maxhp, S.hp + 24); GAME.save(); }), { cls: 'card' })); }); b.append(r); }, { digits: 1 });
  },
  purse: () => el('div', 'purse', `${ic('gold')}<b>${S.gold}</b>${ic('shard')}<b>${S.shard}</b>`),
  openShop() {
    const buy = (p, f) => { if (S.gold < p) { SND.play('no'); this.toast('금화가 모자라다'); return; } S.gold -= p; f(); SND.play('buy'); calcStats(); GAME.save(); this.again(); };
    const pp = Math.round(25 * (1 + .35 * rankOf())), fp = Math.round(18 * (1 + .35 * rankOf()));
    this.modal('shop', b => {
      b.append(el('h2', '', '담비의 기름 좌판'), this.purse());
      b.append(btn(`회복약 <i>${S.pot}/${maxPot()}</i><em>${pp}</em>`, () => buy(pp, () => S.pot++), { dis: S.pot >= maxPot(), sub: `체력 ${Math.round(healPct() * 100)}% 회복 · R`, icon: 'pot' }), btn(`기름병 <i>${S.flask}/${MAXFLASK}</i><em>${fp}</em>`, () => buy(fp, () => S.flask++), { dis: S.flask >= MAXFLASK, sub: '기름 70 회복 · T', icon: 'flask' }));
      const list = shopStock(); if (!list.length) b.append(el('p', 'q', '장비는 다 팔렸다. 그림자를 물리치고 돌아오면 새 물건이 들어와 있다.'));
      for (const it of list) b.append(btn(`${tagName(it)}<em>${priceOf(it)}</em>`, () => buy(priceOf(it), () => { list.splice(list.indexOf(it), 1); gainItem(it); }), { sub: `${RARITY[it.r].name} ${it.kind === 'w' ? '무기' : '장식'} ${it.lv || 0}단계 · <span class="op">${optText(it)}</span>`, icon: iconOf(it) }));
      b.append(btn('나간다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  // 값을 치르는 단추. 모자라면 무엇이 모자란지 알려 준다
  pay(go, sh, f) { if (S.gold < go || S.shard < sh) { SND.play('no'); this.toast(S.gold < go ? '금화가 모자라다' : '별조각이 모자라다'); return; } S.gold -= go; S.shard -= sh; f(); calcStats(); GAME.save(); this.again(); },
  cost: (go, sh) => [go ? `금화 ${go}` : '', sh ? `별조각 ${sh}` : ''].filter(Boolean).join(' · '),
  openForge() {
    S.flags.fg = seeds();
    this.modal('shop', b => {
      const f = S.forge, max = f >= forgeMax(), [go, sh, lack] = forgeNeed();
      b.append(el('h2', '', '쇠돌의 화로'), this.purse(), el('p', 'q', `단련 ${f}/${forgeMax()} · 어떤 무기를 들어도 공격력 +${f * 10}%`));
      b.append(btn(max ? '더 두드릴 곳이 없다' : `단련하기<em>${this.cost(go, sh)}</em>`, () => this.pay(go, sh, () => { S.forge++; SND.play('anvil'); }), { dis: max, sub: max ? '' : lack ? `공격력 +10%. 모자란 별조각 ${lack}개는 금화로 채웠다 (하나에 ${shardGold()})` : '공격력 +10%. 무기를 바꿔도 그대로 남는다', icon: weaponStat(S.weapon).base }), btn('나간다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  openHerb() {
    this.modal('shop', b => {
      const n = S.potLv, max = n >= 8, go = Math.round(120 * Math.pow(n + 1, 1.2)), sh = 1 + n;
      b.append(el('h2', '', '연두의 약탕기'), this.purse(), el('p', 'q', `회복약 · 체력 ${Math.round(healPct() * 100)}% 회복 · ${maxPot()}개까지 들고 다닌다`));
      b.append(btn(max ? '더 쓴 약은 만들 수 없다' : `약을 달인다<em>${this.cost(go, sh)}</em>`, () => this.pay(go, sh, () => { S.potLv++; SND.play('pour'); }), { dis: max, sub: max ? '' : n % 2 ? '회복량 +7%' : '들고 다니는 수 +1', icon: 'pot' }), btn('나간다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  openTrade() {
    this.modal('shop', b => {
      const buy = Math.round(110 * (1 + .3 * rankOf())), sell = Math.round(buy * .4);
      b.append(el('h2', '', '막쇠의 별 자루'), this.purse(), btn(`별조각 하나를 산다<em>금화 ${buy}</em>`, () => this.pay(buy, 0, () => { S.shard++; SND.play('get'); }), { icon: 'shard' }), btn(`별조각 하나를 판다<em>+금화 ${sell}</em>`, () => this.pay(0, 1, () => { S.gold += sell; SND.play('coin'); }), { icon: 'gold' }), btn('나간다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  openReroll() {
    this.modal('shop', b => {
      b.append(el('h2', '', '사라의 유리 가마'), this.purse(), el('p', 'q', '장비 하나를 골라 옵션을 처음부터 다시 정한다. 등급과 단계, 깃든 힘은 그대로다.'));
      const l = S.bag.filter(i => !KEEP.includes(i.base)).sort((a, c) => isOn(c.id) - isOn(a.id) || c.r - a.r);
      for (const it of l) { const go = Math.round(60 * it.r * lvGold(it.lv)), sh = it.r; b.append(btn(`${tagName(it)}${isOn(it.id) ? ' <i>장착</i>' : ''}<em>${this.cost(go, sh)}</em>`, () => this.pay(go, sh, () => { it.af = rollAffix(it.kind, it.r, .85 + .07 * (it.lv || 0)); SND.play('level'); }), { sub: `${it.tr ? `<b class="tr">${TRAITS[it.tr].name}</b>` : ''}<span class="op">${it.af.map(([k, v]) => AFFIX[k].txt(v)).join(' · ')}</span>`, icon: iconOf(it) })); }
      b.append(btn('나간다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  // 길에서 만난 등짐장수. 마을보다 조금 싸다
  openPeddler(e) {
    this.modal('shop', b => {
      b.append(el('h2', '', '등짐장수의 보따리'), this.purse());
      const pp = Math.round(20 * (1 + .35 * rankOf())); if (e.pot) b.append(btn(`회복약 <i>${S.pot}/${maxPot()}</i><em>금화 ${pp}</em>`, () => this.pay(pp, 0, () => { S.pot++; e.pot--; SND.play('buy'); }), { dis: S.pot >= maxPot(), sub: `${e.pot}개 남았다`, icon: 'pot' }));
      for (const it of e.list) { const go = Math.round(priceOf(it) * .8); b.append(btn(`${tagName(it)}<em>금화 ${go}</em>`, () => this.pay(go, 0, () => { e.list.splice(e.list.indexOf(it), 1); SND.play('buy'); gainItem(it); }), { sub: `${RARITY[it.r].name} ${it.kind === 'w' ? '무기' : '장식'} ${it.lv || 0}단계 · <span class="op">${optText(it)}</span>`, icon: iconOf(it) })); }
      if (!e.list.length) b.append(el('p', 'q', '짐이 가벼워졌다며 웃는다.')); b.append(btn('보내 준다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  openAltar(ks, f) {
    this.modal('level', b => {
      b.append(el('h2', '', '꺼진 제단'), el('p', 'q', '빛 하나를 빌려 간다. 얻는 것만큼 잃는 것도 있다. 7분 동안 이어지고, 쓰러지면 사라진다.')); const r = el('div', 'cards');
      for (const k of ks) { const B = BOONS[k]; r.append(btn(`${ic({ blade: 'p_edge', deep: 'p_wick', wind: 'p_step', thirst: 'p_reap', star: 'p_focus', stone: 'p_coat' }[k])}<b>${B.name}</b><span>${B.good}<br><i class="bad">${B.bad}</i></span>`, () => this.close(() => f(k)), { cls: 'card' })); } b.append(r, btn('손을 뗀다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  openRespec() {
    const n = Object.values(S.perks).reduce((a, v) => a + v, 0), go = 40 * S.lvl;
    this.ask(n ? `고른 깨달음 ${n}개를 모두 되돌리고 다시 고를까? 금화 ${go}이 든다.` : '아직 고른 깨달음이 없다.', [[n ? `되돌린다 (금화 ${go})` : '되돌린다', () => { if (S.gold < go) { SND.play('no'); return this.toast('금화가 모자라다'); } S.gold -= go; S.pend += n; S.perks = {}; calcStats(); GAME.save(); }, !n], ['그만둔다', () => { }]]);
  },
  openWanted() {
    const W = S.wanted, pay = z => { const t = zoneTier(z); return [3 + Math.round(t), Math.round(140 * lvGold(t) * 1.2)]; };
    if (W.hit) { const z = W.hit, [sh, go] = pay(z), t = zoneTier(z); W.done[z] = 1; W.hit = W.id = null; reward(sh, go); gainItem(rollItem(t + .3, 'boss')); GAME.save(); }
    this.modal('shop', b => {
      b.append(el('h2', '', '가람의 수배 벽'), el('p', 'q', `끝낸 수배 ${Object.keys(W.done).length}/18 · 한 번에 하나만 쫓는다`));
      const l = LAMP_ZONES.filter(z => !W.done[z] && unlocked(regOf(z)) && (!z.endsWith('2') || S.bosses[regOf(z)])); if (!l.length) b.append(el('p', '', '지금 갈 수 있는 땅의 수배는 모두 끝났다.'));
      for (const z of l) { const [name, type, mod] = WANTED[z], [sh, go] = pay(z); b.append(btn(`${name}${W.id === z ? ' <i>쫓는 중</i>' : ''}<em>${this.cost(go, sh)}</em>`, () => this.close(() => { W.id = z; GAME.save(); this.toast(`${ZONES[z].name}에 있다. 지도에 붉은 점으로 표시했다`); }), { sub: `${ZONES[z].name} · ${MODS[mod].name} ${EN[type].name}` })); }
      b.append(btn('나간다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },
  openLamp(l) {
    this.modal('shop', b => { b.append(el('h2', '', l.name), btn('쉰다', () => this.close(() => { GAME.rest(l); GAME.travel(G.map.id, l.id); }), { sub: '체력과 기름을 채우고 저장한다. 적도 돌아온다' }), btn('다른 불빛으로 간다', () => this.close(() => this.openTravel(l))), btn('일어선다', () => this.close(), { cls: 'out' })); }, { esc: 1 });
  },
  openTravel(l) {
    this.modal('shop travel', b => {
      b.append(el('h2', '', '불빛을 따라서'), btn('여명 마을', () => this.close(() => GAME.travel('hub')), { cls: 'home' }));
      for (const z of LAMP_ZONES) { const ks = Object.keys(MAPS[z].lamps).filter(k => S.lamps[z + '.' + k]); if (!ks.length) continue; const r = el('div', 'lampset'); for (const k of ks) { const id = z + '.' + k, here = l && id === l.id; r.append(btn(MAPS[z].lamps[k], () => this.close(() => { S.at = { zone: z, lamp: id }; GAME.travel(z, id); }), { dis: here })); } b.append(el('h3', '', ZONES[z].name), r); }
      b.append(btn('그만둔다', () => this.close(), { cls: 'out' }));
    }, { esc: 1 });
  },

  // ── 메뉴 ──
  openMenu(tab = 'gear') {
    SND.play('open');
    const tabs = { gear: '가방', char: '상태', quest: '여정', book: '수첩', map: '지도', help: '도움말', set: '설정' }, sw = t => { tab = t; this.redraw(Object.keys(tabs).indexOf(t)); };
    this.modal('menu', b => { const n = el('div', 'tabs'); for (const t in tabs) n.append(btn(tabs[t], () => sw(t), { cls: 'tab' + (t === tab ? ' on' : '') })); b.append(n); const c = el('div', 'page ' + tab); b.append(c); this['tab_' + tab](c); b.append(el('div', 'foot', 'Q 다음 탭 · Esc 닫기')); },
      { esc: 1, key: e => { if (e.code === 'KeyX' && !e.repeat) { const b = document.activeElement; if (b && b.melt) b.melt(); return true; } if (e.code === 'KeyQ') { const k = Object.keys(tabs); sw(k[(k.indexOf(tab) + 1) % k.length]); SND.play('ui'); return true; } } });
    if (tab !== 'gear' && this.cur.root.classList.contains('menu')) this.focus(this.opts()[Object.keys(tabs).indexOf(tab)]);
  },
  // 인벤토리: 왼쪽은 칸, 오른쪽은 고른 물건의 설명
  tab_gear(c) {
    const tabGo = t => { this.close(); this.openMenu(t); }, s = calcStats(), L = el('div', 'bag'), D = el('div', 'detail'); c.append(L, D);
    const show = h => { D.innerHTML = h; }, head = (k, name, kind, tag) => `<div class="dh">${ic(k, 'big')}<div><b>${name}</b><span>${kind}${tag ? ` · <u>${tag}</u>` : ''}</span></div></div>`;
    const slot = (k, name, info, fn, o = {}) => {
      const b = el('button', `opt slot ${o.cls || ''}`, `<img class="ic" src="${ICON[k]}" alt="">` + (o.n !== undefined ? `<em>${o.n}</em>` : '')); b.type = 'button'; b.setAttribute('aria-label', name);
      b.onfocus = () => show(info); b.onmouseenter = () => b.focus({ preventScroll: true }); b.onclick = ev => { ev.stopPropagation(); if (!fn) { SND.play('no'); return; } SND.play('ok'); fn(); }; return b;
    };
    const empty = t => el('div', 'slot none', t ? `<small>${t}</small>` : ''), row = (t, list, cls) => { const r = el('div', 'slots ' + (cls || '')); list.forEach(x => r.append(x)); L.append(el('h3', '', t), r); };
    const W = weaponStat(S.weapon), bar = (n, v, w, max) => `<div class="cmp"><span>${n}</span><div><i style="width:${Math.min(100, v / max * 100)}%"></i><s style="left:${Math.min(99, w / max * 100)}%"></s></div><em class="${v > w * 1.01 ? 'up' : v < w * .99 ? 'down' : ''}">${v > w * 1.01 ? '▲' : v < w * .99 ? '▼' : '='}</em></div>`;
    const info = it => {
      const k = it.id, on = isOn(k), keep = KEEP.includes(it.base), h = head(iconOf(it), tagName(it), `${RARITY[it.r].name} ${it.kind === 'w' ? '무기' : '장식'} · ${it.lv || 0}단계`, on ? (it.kind === 'w' ? '들고 있다' : '달았다') : '')
        + `<ul class="ops">${CHARMS[it.base] ? `<li class="uq">${CHARMS[it.base].desc}</li>` : ''}${it.tr ? `<li class="uq">${traitText(it)}</li>` : ''}${it.af.map(([a, v]) => `<li>${AFFIX[a].txt(v)}</li>`).join('')}</ul>`;
      const m = on || keep ? '' : `<p class="melt">X / 오른쪽 클릭: 녹인다 (금화 ${meltGold(it)}${RARITY[it.r].shard ? ', 별조각 1' : ''})</p>`;
      if (it.kind === 'c') return h + `<p class="act">E ${on ? '떼어 낸다' : S.eq.length < 2 ? '단다' : `단다 (${itemName(bagItem(S.eq[0]))} 대신)`}</p>` + m;
      const w = weaponStat(k); return h + `<p>${w.desc}</p><p class="tech"><b>${TECH[it.base].name}</b> ${TECH[it.base].desc}</p>` + bar('피해', w.dmg, W.dmg, Math.max(w.dmg, W.dmg) * 1.15) + bar('속도', 1 / w.cd, 1 / W.cd, 6.5) + bar('길이', w.range, W.range, 60) + bar('폭', w.arc, W.arc, 3) + (on ? '' : '<p class="act">E 손에 든다</p>') + m;
    };
    const gear = it => {
      const k = it.id, use = () => { if (it.kind === 'w') S.weapon = k; else if (S.eq.includes(k)) S.eq = S.eq.filter(x => x !== k); else { if (S.eq.length >= 2) S.eq.shift(); S.eq.push(k); } it.nw = 0; SND.play('equip'); calcStats(); GAME.save(); this.again(); };
      const b = slot(iconOf(it), itemName(it), info(it), S.weapon === k ? null : use, { cls: `r${it.r}${isOn(k) ? ' eq' : ''}${it.nw ? ' nw' : ''}${it.tr ? ' tr' : ''}` });
      const of = b.onfocus; b.onfocus = () => { of(); if (it.nw) { it.nw = 0; b.classList.remove('nw'); } };
      b.melt = () => {
        if (isOn(k) || KEEP.includes(it.base)) { SND.play('no'); this.toast(isOn(k) ? '장착한 장비는 녹일 수 없다' : '선물받은 것은 녹일 수 없다'); return; }
        if (it.r > 1 && this.sure !== k) { this.sure = k; SND.play('warn'); this.toast(`${tagName(it)}&nbsp; 한 번 더 누르면 녹인다`); return; }
        this.sure = null; melt([it]); this.again();
      };
      b.oncontextmenu = ev => { ev.preventDefault(); b.focus({ preventScroll: true }); b.melt(); }; return b;
    };
    const item = (k, name, desc, n, act) => slot(k, name, head(k, name, '소지품', n + '개') + `<p>${desc}</p><p class="act">E ${act}</p>`, () => { useItem(k); this.again(); }, { n });
    const ch = S.eq.map(id => gear(bagItem(id))); while (ch.length < 2) ch.push(empty('장식'));
    row('장착', [gear(bagItem(S.weapon)), ...ch, el('i', 'gap'), ...S.flames.map((k, i) => { const f = FLAMES[k]; return slot(k, f.name, head(k, f.name, '불꽃', S.flame === i ? '쓰는 중' : '') + `<p>${f.desc}<br>기름 ${Math.round(f.cost * s.cost)} 소모</p>` + (S.flame === i ? '' : '<p class="act">E 이 불꽃을 쓴다</p>'), () => { S.flame = i; this.again(); }, { cls: S.flame === i ? 'eq' : '' }); })]);
    // 가방: 얻은 것만 얻은 순서대로 담기고, 나머지는 빈 칸이다
    const cells = bagGear().map(gear);
    if (S.pot > 0) cells.push(item('pot', '회복약', `체력을 ${Math.round(healPct() * 100)}% 채운다. 싸울 때는 R로 바로 쓴다.`, S.pot, '마신다')); if (S.flask > 0) cells.push(item('flask', '기름병', '기름을 70 채운다. 싸울 때는 T로 바로 쓴다.', S.flask, '붓는다'));
    if (pageCount()) cells.push(slot('page', '명부', head('page', '명부', '지워진 이름', pageCount() + '/18장') + '<p>길에서 주운 낱장을 모아 두었다.</p><p class="act">E 펼쳐 본다</p>', () => { tabGo('quest'); }, { n: pageCount() }));
    const used = cells.length; while (cells.length < bagMax()) cells.push(empty());
    row(`가방 <small>${used}/${bagMax()}</small><span class="coin">${ic('gold')}${S.gold} ${ic('shard')}${S.shard}</span>`, cells, 'grid');
    const acts = el('div', 'acts'), junk = bagGear().filter(i => i.r === 1 && !KEEP.includes(i.base)); L.append(acts);
    if (bagGear().length > 1) acts.append(btn('정리하기', () => { S.bag.sort((a, b) => a.kind === b.kind ? (b.lv || 0) - (a.lv || 0) || b.r - a.r || a.base.localeCompare(b.base) : a.kind === 'w' ? -1 : 1); GAME.save(); this.again(); }, { cls: 'junk' }));
    if (junk.length > 1) acts.append(btn(`‘좋은’ 등급 ${junk.length}개 녹이기<em>금화 ${junk.reduce((a, i) => a + meltGold(i), 0)}</em>`, () => { melt(junk); this.again(); }, { cls: 'junk' }));
    const pk = Object.keys(S.perks).map(k => `<span title="${PERKS[k].name}: ${PERKS[k].desc}">${ic('p_' + k)}${S.perks[k]}</span>`).join('');
    const foot = el('div', 'stat', `<b>레벨 ${S.lvl}</b> 다음까지 ${xpNeed(S.lvl) - S.xp}<br>공격력 <b>${Math.round(s.atk)}</b> 치명타 <b>${Math.round(s.crit * 100)}%</b> 받는 피해 <b>${Math.round(s.def * 100)}%</b>${pk ? `<div class="pk">${pk}</div>` : ''}`); L.append(foot);
    show(info(bagItem(S.weapon)));
  },
  tab_quest(c) {
    const [t, d] = mainGoal(), add = (n, x, s) => c.append(el('div', 'quest' + (s ? ' done' : ''), `<b>${n}</b><span>${x}</span>`)), q = S.quests, W = S.wanted; add(t, d); if (yearOf()) add(`${yearName(S.year)} · ${NIGHTS[S.night].name}`, `${NIGHTS[S.night].good} · ${NIGHTS[S.night].bad}`);
    if (q.hunt) { const H = HUNTS[q.hunt.lv || 0]; add('화로를 위하여', H ? q.hunt.n >= H[0] ? '쇠돌에게 돌아가자' : `그림자를 물리친다 (${q.hunt.n}/${H[0]})` : '쇠돌이 더 부탁할 것이 없다고 한다', !H); }
    if (q.cat && !q.cat.done) add('깜장이를 찾아서', q.cat.found ? '보리에게 알려 주자' : '속삭이는 숲에서 고양이를 찾는다. 지도에 표시되어 있다');
    if (W.id || W.hit) add('현상수배', W.hit ? '가람에게 돌아가자' : `${WANTED[W.id][0]} · ${ZONES[W.id].name}에 있다`);
    if (q.pages) { const g = [3, 9, 18][q.pages.lv || 0]; add('지워진 이름들', g ? pageCount() >= g ? '서연에게 가져가자' : `낱장을 읽는다 (${pageCount()}/${g}). 지도마다 한 장씩 있다` : '열여덟 이름을 모두 읽었다', !g); }
    add('작은 등', `켠 등 ${lampCount()}/72 · 큰등의 다른 쓰임에는 ${LAMP_GOAL}개가 필요하다`, lampCount() === 72);
    if (S.rmAll) add('특별한 방', `찾은 방 ${S.rmAll}곳 · 기억한 벽화 ${Object.keys(S.mural).length}/9. 마을에 다녀오면 다른 방이 나타난다`);
    if (S.evN) add('길 위의 일', `겪은 일 ${S.evN}가지 · 돌아온 이름 ${S.souls}명. 지도의 하늘색 점에 새로운 일이 있다`);
    const tb = el('div', 'regs'); tb.append(...['', '등', '이름', '굴', '수배', '보스'].map(x => el('b', '', x))); const ok = v => v ? '<i class="y">●</i>' : '<i>○</i>';
    for (const z of LAMP_ZONES) { const r = regOf(z); if (!unlocked(r) || (z !== r && !S.bosses[r])) continue; tb.append(el('span', '', ZONES[z].name), el('em', '', `${GAME.litIn(z)}/4`), el('em', '', ok(S.pages[z])), el('em', '', ok(S.caves[z])), el('em', '', ok(W.done[z])), el('em', '', ok(S.bosses[z]))); } c.append(tb);
    if (pageCount()) { c.append(el('h3', '', '주운 명부')); const r = el('div', 'lampset'); for (const z of LAMP_ZONES) if (S.pages[z]) r.append(btn(PAGES[z].split('\n')[0].replace('지워진 이름 · ', ''), () => { this.close(); this.note(PAGES[z]); })); c.append(r); }
  },
  tab_book(c) { BOOK.tab(c); },
  tab_help(c) { HELP.forEach(([a, b]) => c.append(el('div', 'quest', `<b>${a}</b><span>${b}</span>`))); c.append(el('h3', '', '지금까지 배운 것')); for (const k in TIPS) if (S.tips[k]) c.append(el('div', 'quest tipl', `<b>${TIPS[k][0]}</b><span>${TIPS[k][1]}</span>`)); },
  tab_map(c) { const v = this.drawMap(5); v.className = 'bigmap'; c.append(v, el('p', 'legend', '<i style="background:#fff"></i>나 <i style="background:#ffc05a"></i>켠 등 <i style="background:#7078c0"></i>꺼진 등 <i style="background:#c060a0"></i>막힌 길 <i style="background:#8fb0ff"></i>출구 <i style="background:#7af0d0"></i>다른 곳으로 가는 길 <i style="background:#ffe14a"></i>목표 <i style="background:#ff5a4a"></i>수배 <i style="background:#8fe8ff"></i>길 위의 일 <i style="background:#c89aff"></i>특별한 방')); },
  tab_set(c) {
    const sl = (n, k) => { const r = el('label', 'slider', `<span>${n}</span>`), i = el('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = SND.vol[k]; i.oninput = () => { SND.vol[k] = +i.value; SND.setVol(); this.saveOpt(); }; i.onchange = () => SND.play(k === 'mus' ? '' : k === 'amb' ? 'drip' : 'hit'); r.append(i); c.append(r); }; sl('효과음', 'sfx'); sl('음악', 'mus'); sl('주변 소리', 'amb');
    c.append(btn(`소리 (N)<em>${SND.vol.off ? '끔' : '켬'}</em>`, () => { SND.toggle(); this.again(); }));
    c.append(btn(`글자 크기<em>${['작게', '보통', '크게'][this.big ?? 1]}</em>`, () => { this.big = ((this.big ?? 1) + 1) % 3; this.fit(); this.saveOpt(); this.again(); }));
    c.append(btn(`화면 흔들림<em>${G.shakeOpt ? '켬' : '끔'}</em>`, () => { G.shakeOpt = G.shakeOpt ? 0 : 1; this.saveOpt(); this.again(); }), el('div', 'keys', this.keysHtml), btn('기록 관리', () => { this.close(); SAFE.manage(() => this.openMenu('set')); }, { sub: '파일로 내보내고 가져온다' }), btn('저장하고 처음 화면으로', () => { GAME.save(); this.close(); this.title(); }, { cls: 'out' }));
  },
  get keysHtml() { return (PAD.on ? [['이동', '왼쪽 막대'], ['베기', 'X / RT'], ['회피', 'A'], ['불꽃', 'B'], ['불꽃 바꾸기', 'LB'], ['상호작용', 'Y'], ['직업 기술', 'LT'], ['회복약', 'RB'], ['기름병', 'R3'], ['메뉴', 'Start'], ['지도', 'Back']] : [['이동', 'W A S D'], ['베기', 'J / 왼쪽 클릭'], ['회피', 'K / Space'], ['불꽃', 'L / 오른쪽 클릭'], ['불꽃 바꾸기', 'Q / 1~6'], ['상호작용', 'E'], ['직업 기술', 'F'], ['회복약', 'R'], ['기름병', 'T'], ['메뉴', 'I / Esc'], ['상태', 'C'], ['지도', 'M'], ['소리 끄기', 'N']]).map(([a, b]) => `<span>${a}</span><kbd>${b}</kbd>`).join(''); },
  saveOpt() { try { localStorage.setItem(OPT_KEY, JSON.stringify({ v: SND.vol, s: G.shakeOpt, b: this.big ?? 1 })); } catch (e) { /* 설정 저장 불가: 무시해도 된다 */ } },
  loadOpt() { try { const o = JSON.parse(localStorage.getItem(OPT_KEY)); if (o) { Object.assign(SND.vol, o.v); G.shakeOpt = o.s; this.big = o.b ?? 1; } } catch (e) { /* 기본값 사용 */ } },
  title() {
    S = newSave(); G.drops = []; GAME.enter('hub'); G.mode = 'title'; G.fade = 0; G.fadeTo = null; this.queue = []; SND.music('title'); const d = GAME.load();
    this.modal('title', b => {
      b.append(el('h1', '', '등지기'), el('p', 'sub', '꺼진 세계의 마지막 불')); const m = el('div', 'list');
      if (d) m.append(btn('이어서 걷는다', () => { this.close(); GAME.start(true); }, { sub: SAFE.line(d) }));
      m.append(btn('새로 시작한다', () => { this.close(); if (d) this.ask('처음부터 다시 시작할까? 지난 기록은 하나만 따로 보관된다.', [['아니, 돌아간다', () => this.title()], ['새로 시작한다', () => { SAFE.shelve(); GAME.start(false); }]]); else GAME.start(false); }), btn('기록 관리', () => { this.close(); SAFE.manage(() => this.title()); }), btn('조작을 본다', () => { this.close(); this.modal('keysbox', x => x.append(el('h2', '', '조작'), el('div', 'keys', this.keysHtml), btn('돌아간다', () => this.close(() => this.title()))), {}); })); b.append(m);
    });
  },

  // ── 지도 ──
  drawMap(z) {
    const m = G.map, c = mk(m.w * z, m.h * z), x = c.getContext('2d'), see = (a, b) => m.seen[(b | 0) * m.w + (a | 0)]; x.fillStyle = '#0d1024'; x.fillRect(0, 0, c.width, c.height);
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const k = j * m.w + i; if (m.seen[k] && m.t[k]) { x.fillStyle = m.t[k] === 3 ? '#35527a' : m.t[k] === 2 ? '#6a6488' : '#464a78'; x.fillRect(i * z, j * z, z, z); } }
    const dot = (a, b, col, s) => { x.fillStyle = '#0d1024'; x.fillRect(a * z - s / 2 - 1, b * z - s / 2 - 1, s + 2, s + 2); x.fillStyle = col; x.fillRect(a * z - s / 2, b * z - s / 2, s, s); }, s = z > 3 ? 8 : 4;
    if (m.gateClosed) for (const [a, b] of m.gate) if (see(a, b)) { x.fillStyle = '#c060a0'; x.fillRect(a * z, b * z, z, z); } for (const e of m.exits) if (see(clamp(e.x, 2, m.w - 3), clamp(e.y + (e.h >> 1), 2, m.h - 3))) dot(e.x + e.w / 2, e.y + e.h / 2, '#8fb0ff', s);
    for (const l of m.lamps) if (see(l.x / 16, l.y / 16)) dot(l.x / 16, l.y / 16, S.lamps[l.id] ? '#ffc05a' : '#7078c0', s); if (z > 3) for (const h of m.chests) if (!S.chests[h.id] && see(h.x / 16, h.y / 16)) dot(h.x / 16, h.y / 16, '#b8804c', 6);
    for (const w of m.ways) if ((!w.show || w.show()) && see(w.x / 16, w.y / 16)) dot(w.x / 16, w.y / 16, '#7af0d0', s); for (const l of m.candles) if (see(l.x / 16, l.y / 16)) dot(l.x / 16, l.y / 16, l.on ? '#ffc05a' : '#7078c0', s);
    for (const n of m.npcs) if (npcOn(n) && see(n.x / 16, n.y / 16)) dot(n.x / 16, n.y / 16, npcMark(n) ? '#ffe14a' : '#8fe07a', s - 1);
    if (G.ev && !G.ev.over && !G.ev.st) dot(G.ev.x / 16, G.ev.y / 16, '#8fe8ff', s);
    if (m.cat && S.quests.cat && !S.quests.cat.found) dot(m.cat.x / 16, m.cat.y / 16, '#ff9ad0', s);
    for (const r of G.rooms || []) if (!r.done && see(r.x / 16, r.y / 16)) dot(r.x / 16, r.y / 16, '#c89aff', s);
    const wt = G.ents.find(e => e.wanted), T = mainGoal()[2]; if (wt) dot(wt.x / 16, wt.y / 16, '#ff5a4a', s); if (T && (G.t * 2 | 0) & 1) dot(T[0] / 16, T[1] / 16, '#ffe14a', s);
    dot(G.p.x / 16, G.p.y / 16, '#ffffff', s); return c;
  },

  // ── HUD ──
  // 창 크기와 설정에 맞춘 글자 크기
  fit() { const a = clamp(Math.min(innerWidth / 1280, innerHeight / 720), 1, 2.4), z = a * [.85, 1, 1.2][this.big ?? 1]; document.documentElement.style.setProperty('--z', Math.max(.85, Math.min(z, Math.max(1, innerWidth / 700))).toFixed(3)); },
  initHud() { this.fit(); addEventListener('resize', () => this.fit()); this.lan = $('#lantern').getContext('2d'); this.mini = $('#mini').getContext('2d'); this.mt = 0; for (const k of ['gold', 'shard', 'pot', 'flask']) $('#i' + k).innerHTML = ic(k); },
  set(id, v, p = 'textContent') { if (this.hud[id + p] === v) return; this.hud[id + p] = v; const e = $('#' + id); if (p === 'width') e.style.width = v; else e[p] = v; },
  tick(dt) {
    this.tickTip(dt); if (this.cur && this.cur.o.tick) this.cur.o.tick(dt); const show = G.mode !== 'title'; document.body.classList.toggle('playing', show); if (!show) return; const p = G.p, st = p.st;
    this.set('hpf', clamp(S.hp / st.maxhp * 100, 0, 100).toFixed(1) + '%', 'width'); this.set('hpl', clamp(S.hp / st.maxhp * 100, 0, 100).toFixed(1) + '%', 'width'); this.set('hpt', `${Math.ceil(S.hp)} / ${st.maxhp}`); this.set('xpf', (S.xp / xpNeed(S.lvl) * 100).toFixed(1) + '%', 'width'); this.set('lv', S.lvl); this.set('gold', S.gold); this.set('shard', S.shard); this.set('oilt', Math.ceil(S.oil)); this.set('pot', S.pot); this.set('flask', S.flask);
    const fs = S.flames.map((f, i) => `<div class="fl${i === S.flame ? ' on' : ''}${S.oil < FLAMES[f].cost * st.cost ? ' no' : ''}" style="--c:${FLAMES[f].col}">${ic(f)}${i === S.flame ? `<b>${FLAMES[f].name}</b>` : ''}<kbd>${i + 1}</kbd></div>`).join(''); this.set('flames', fs, 'innerHTML');
    const J = JOBS[S.job], q = J ? p.ward ? 1 : clamp((p.jobCd || 0) / J.cd, 0, 1) : 0; this.set('job', J ? `${ic('j_' + S.job)}<i style="height:${Math.ceil(q * 20) * 5}%"></i><em>${q && !p.ward ? Math.ceil(p.jobCd) : ''}</em>` : '', 'innerHTML'); $('#jobw').classList.toggle('off', !J);
    const [a, b] = G.vig ? [VIGS[G.vig.k].name, VIGS[G.vig.k].desc] : mainGoal(); this.set('goal', `<b>${a}</b><span>${b}</span>${S.boon ? `<em>${BOONS[S.boon.k].name} ${Math.floor(S.boon.t / 60)}:${String(Math.floor(S.boon.t % 60)).padStart(2, '0')}</em>` : ''}`, 'innerHTML'); const B = G.boss; $('#boss').classList.toggle('show', !!(B && B.on)); if (B) { this.set('bossn', B.def.name); this.set('bossf', clamp(B.hp / B.max * 100, 0, 100).toFixed(1) + '%', 'width'); }
    const pr = $('#prompt'), n = G.mode === 'play' && G.near; pr.style.display = n ? 'block' : 'none'; if (n) { this.set('ptxt', n.txt); pr.style.transform = `translate(-50%,-100%) translate(${(n.x - G.cam.x) * G.scale}px,${(n.y - n.h - G.cam.y) * G.scale}px)`; }
    // 손등 모양 기름 표시
    const x = this.lan, f = S.oil / st.maxoil, h = Math.round(20 * f); x.clearRect(0, 0, 28, 40); const r = (c, ...q) => { x.fillStyle = c; x.fillRect(...q); }; r('#c9a24a', 9, 0, 10, 2); r('#c9a24a', 8, 1, 2, 5); r('#c9a24a', 18, 1, 2, 5); r('#7d6a3c', 5, 6, 18, 3); r('#c9a24a', 5, 6, 18, 1); r('#1a1c38', 4, 9, 20, 24); r('#2a2e58', 6, 11, 16, 20); for (let i = 0; i < h; i++) { const w = i === h - 1 ? Math.round(Math.sin(G.t * 3) * 1) : 0; r(i > h - 3 ? '#ffe0a0' : i > h * .5 ? '#ffb04a' : '#e88a34', 6, 30 - i + w, 16, 1); } r('rgba(255,255,255,.35)', 8, 12, 2, 12); r('#7d6a3c', 3, 33, 22, 4); r('#c9a24a', 3, 33, 22, 1); if (f < .25 && (G.t * 4 | 0) & 1) { r('#ff6a5a', 4, 9, 20, 1); r('#ff6a5a', 4, 32, 20, 1); }
    if ((this.mt -= dt) <= 0) { this.mt = .25; const M = this.drawMap(3), c = this.mini, w = 132, hh = 96; c.clearRect(0, 0, w, hh); c.drawImage(M, clamp(p.x / 16 * 3 - w / 2, 0, Math.max(0, M.width - w)), clamp(p.y / 16 * 3 - hh / 2, 0, Math.max(0, M.height - hh)), w, hh, 0, 0, w, hh); }
  },
};
