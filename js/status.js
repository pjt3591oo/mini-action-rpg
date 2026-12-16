'use strict';
// 캐릭터 상태창: 능력치마다 지금 값과, 그 값이 어디서 왔는지를 보여 준다
// 셈은 calcStats와 같아야 한다. 직업·제단·밤은 그쪽 함수를 그대로 불러 곱하고 더하는 값을 얻는다
const pct = v => Math.round(v * 100) + '%', n1 = v => (Math.round(v * 10) / 10).toString();
const ST_KEYS = ['maxhp', 'maxoil', 'atk', 'crit', 'critd', 'spd', 'light', 'drain', 'def', 'skill', 'cost', 'dashCd', 'leech', 'reap', 'gold', 'luck', 'oilDrop', 'guard'];
// f가 능력치 하나에 하는 일을 x → m·x + b 로 읽는다
function effectOf(f, get) {
  const at = v => { const o = { w: { cd: v, range: v } }; for (const k of ST_KEYS) o[k] = v; f(o); return get(o); }, b = at(0); return [(at(1e6) - b) / 1e6, b];
}
function statRows() {
  const st = calcStats(), it = bagItem(S.weapon), w = WEAPONS[it.base], own = {}, a = affixSum(), k = n => S.perks[n] || 0, c = n => S.eq.some(id => bagItem(id).base === n), lv = S.lvl - 1; for (const [n, v] of it.af) own[n] = v;
  const P = (n, v) => [`깨달음 · ${PERKS[n].name}`, v], C = (n, v) => c(n) && [`장식 · ${CHARMS[n].name}`, v], m = v => ({ m: v }), b = v => ({ b: v }), late = [];
  for (const j of jobLine()) late.push([`직업 · ${JOBS[j].name}`, JOBS[j].f]); if (S.boon) late.push([`제단 · ${BOONS[S.boon.k].name}`, BOONS[S.boon.k].f]); if (yearOf() && NIGHTS[S.night].f) late.push([`올해 · ${NIGHTS[S.night].name}`, NIGHTS[S.night].f]);
  // [이름, 설명, 보이는 글, 값 꺼내기, 바탕, [[어디서, 곱하기 m | 더하기 b]…], 더한 값의 글, 뒤집기(작을수록 빠른 값)]
  const raw = [
    ['최대 체력', '0이 되면 쓰러진다.', v => Math.round(v), s => s.maxhp, 100, [[`레벨 ${S.lvl}`, b(lv * 6)], P('hide', b(k('hide') * 24)), ['장비 옵션', b(a.hp)], C('glass', m(.75))], n1],
    ['최대 기름', '등불과 불꽃에 쓴다.', v => Math.round(v), s => s.maxoil, 100, [P('wick', b(k('wick') * 15)), C('tank', b(50)), ['장비 옵션', b(a.oil)]], n1],
    ['공격력', '한 번 벨 때의 피해. 불꽃과 기술의 피해도 이 값에서 나온다.', n1, s => s.atk, w.dmg, [[`무기 ${it.lv || 0}단계`, m(1 + LV_DMG * (it.lv || 0))], ['무기 옵션', m(1 + (own.atk || 0) / 100)], [`단련 ${S.forge}`, m(1 + .1 * S.forge)], P('edge', m(1 + .1 * k('edge'))), [`레벨 ${S.lvl}`, m(1 + .03 * lv)], C('glass', m(1.35)), ['장식 옵션', m(1 + a.atk / 100)]], n1],
    ['공격 속도', '1초에 베는 횟수.', v => n1(v) + '회', s => s.w.cd, w.cd, [['무기 옵션', m(1 / (1 + (own.haste || 0) / 100))], P('quick', m(1 / (1 + .06 * k('quick'))))], n1, 1],
    ['공격 길이', '베기가 닿는 거리.', v => Math.round(v), s => s.w.range, w.range, [['무기 옵션', m(1 + (own.reach || 0) / 100)], P('wide', m(1 + .07 * k('wide')))], n1],
    ['치명타 확률', '치명타는 더 큰 피해를 준다.', pct, s => s.crit, .05, [['무기 바탕', b(w.crit || 0)], P('crit', b(.07 * k('crit'))), ['장비 옵션', b(a.crit / 100)]], pct],
    ['치명타 피해', '치명타가 났을 때의 피해.', pct, s => s.critd, 1.8, [], pct],
    ['불꽃 피해', '불꽃 기술의 피해에 곱한다.', pct, s => s.skill, 1, [P('focus', b(.2 * k('focus'))), ['장비 옵션', b(a.skill / 100)]], pct],
    ['불꽃 기름', '불꽃 하나에 드는 기름. 낮을수록 좋다.', pct, s => s.cost, 1, [C('flower', m(.7)), P('thrift', m(Math.pow(.88, k('thrift'))))], pct],
    ['받는 피해', '적에게 맞을 때 받는 피해. 낮을수록 좋다.', pct, s => s.def, 1, [P('coat', m(Math.pow(.93, k('coat')))), ['장비 옵션', m(1 - Math.min(40, a.def) / 100)]], pct],
    ['이동 속도', '처음의 걸음을 100%로 본다.', v => pct(v / 92), s => s.spd, 92, [P('step', m(1 + .06 * k('step'))), C('cat', m(1.12)), ['장비 옵션', m(1 + a.move / 100)]], n1],
    ['회피 간격', '구른 뒤 다시 구를 때까지. 짧을수록 좋다.', v => v.toFixed(2) + '초', s => s.dashCd, .62, [C('moth', m(.65))], n1],
    ['빛 반경', '등불이 비추는 넓이.', pct, s => s.light, 1, [P('wick', m(1 + .1 * k('wick'))), C('bell', m(1.25)), ['장비 옵션', m(1 + a.light / 100)]], pct],
    ['기름 소모', '등불 밖에서 1초에 줄어드는 기름. 낮을수록 좋다.', v => v.toFixed(2), s => s.drain, .85, [C('bell', m(.75)), P('thrift', m(Math.pow(.88, k('thrift'))))], n1],
    ['베기 회복', '베기로 준 피해에서 이만큼 체력을 얻는다. 1초에 최대 체력의 2%까지.', pct, s => s.leech, 0, [C('wick', b(.04)), ['장비 옵션', b(a.leech / 100)]], pct],
    ['처치 회복', '적을 쓰러뜨릴 때마다 얻는 체력.', v => Math.round(v), s => s.reap, 0, [P('reap', b(4 * k('reap'))), ['장비 옵션', b(a.reap)]], n1],
    ['얻는 금화', '적이 떨어뜨리는 금화.', pct, s => s.gold, 1, [C('crow', b(.5)), ['장비 옵션', b(a.gold / 100)]], pct],
    ['장비 발견', '보통 적이 장비를 떨어뜨릴 확률에 곱한다.', pct, s => s.luck, 1, [P('luck', b(.3 * k('luck')))], pct],
  ];
  return raw.map(([name, desc, show, get, base, src, add, inv]) => {
    let v = base; const out = [];
    const put = (n, q) => { if (q.m !== undefined ? Math.abs(q.m - 1) < 1e-4 : Math.abs(q.b) < 1e-4) return; if (q.m !== undefined) { v *= q.m; const r = (inv ? 1 / q.m : q.m) - 1; out.push([n, `${r > 0 ? '+' : ''}${Math.round(r * 100)}%`]); } else { v += q.b; out.push([n, `${q.b > 0 ? '+' : ''}${add(q.b)}`]); } };
    for (const s of src) if (s) put(s[0], s[1]); if (name === '받는 피해' && v < .3) { v = .3; out.push(['장비와 깨달음의 한계', '30%']); }
    for (const [n, f] of late) { const [x, y] = effectOf(f, get); put(n, m(x)); put(n, b(y)); }
    const real = get(st), see = x => String(show(inv ? 1 / x : x)); return { name, desc, text: see(real), base: see(base), src: out, sum: v, real };
  });
}
// 쉬지 않고 벨 때의 1초 피해: 세 번 이어 베기와 치명타까지
const dpsOf = st => st.atk * (2 + (st.drum ? 2.1 : 1.5)) / (3.35 * st.w.cd) * (1 + Math.min(1, st.crit) * (st.critd - 1));

UI.tab_char = function (c) {
  const st = calcStats(), L = el('div', 'bag char'), D = el('div', 'detail'); c.append(L, D);
  const show = h => { D.innerHTML = h; }, line = jobLine(), J = JOBS[S.job], hub = G.map.id === 'hub' && !!S.flags.met;
  const jobInfo = () => `<div class="dh"><div><b>${jobName()}</b><span>${J ? J.sum : '아직 직업이 없다'}</span></div></div>` + (J ? `<ul class="ops">${line.map(k => `<li>${JOBS[k].trait}</li>`).join('')}</ul><p class="tech"><b>${J.skill}</b> ${J.desc}</p><p>${PAD.text('<kbd>F</kbd>')} · ${J.cd}초에 한 번</p>` + (J.from || JOB.high() ? '' : `<p>불씨 ${JOB_SEEDS}개를 모으면 두 갈래로 나뉜다.</p>`) : '<p>마을의 모란에게 말을 걸면 직업을 고를 수 있다.</p>');
  const cell = (cls, html, info, fn) => { const b = el('button', 'opt ' + cls, html); b.type = 'button'; b.onfocus = () => show(info()); b.onmouseenter = () => b.focus({ preventScroll: true }); b.onclick = ev => { ev.stopPropagation(); if (fn) { SND.play('ok'); fn(); } }; return b; };
  const bar = (n, v, mx, col) => `<div class="cb"><span>${n}</span><div><i style="width:${clamp(v / mx * 100, 0, 100)}%;background:${col}"></i></div><em>${Math.ceil(v)} / ${mx}</em></div>`;
  L.append(el('div', 'who2', `${jobImg(S.job)}<div><b>${jobName()}</b><span>레벨 ${S.lvl}${line.length > 1 ? ` · ${JOBS[line[0]].name}의 갈래` : ''}${yearOf() ? ' · ' + yearName(S.year) : ''}</span>${bar('체력', S.hp, st.maxhp, 'var(--red)')}${bar('기름', S.oil, st.maxoil, 'var(--amber)')}${bar('경험', S.xp, xpNeed(S.lvl), '#7a90c8')}</div>`));
  if (J) L.append(cell('jobb', `${ic('j_' + S.job)}<div>${J.skill}<small>${hub ? `고르면 직업을 바꾼다 · 금화 ${JOB.price()}` : '직업은 마을에서 바꿀 수 있다'}</small></div>`, jobInfo, () => { if (!hub) { SND.play('no'); return this.toast('직업은 마을에서만 바꿀 수 있다'); } this.close(() => JOB.change()); }));
  const worn = el('div', 'slots'); L.append(el('h3', '', '장착'), worn);
  for (const id of [S.weapon, ...S.eq]) { const it = bagItem(id); worn.append(cell(`slot r${it.r}${it.tr ? ' tr' : ''}`, ic(iconOf(it)), () => `<div class="dh">${ic(iconOf(it), 'big')}<div><b>${tagName(it)}</b><span>${RARITY[it.r].name} ${it.kind === 'w' ? '무기' : '장식'} · ${it.lv || 0}단계</span></div></div><ul class="ops">${CHARMS[it.base] ? `<li class="uq">${CHARMS[it.base].desc}</li>` : ''}${it.tr ? `<li class="uq">${traitText(it)}</li>` : ''}${it.af.map(([k, v]) => `<li>${AFFIX[k].txt(v)}</li>`).join('')}</ul><p class="act">E 가방에서 바꾼다</p>`, () => { this.close(); this.openMenu('gear'); })); }
  const T = el('div', 'sts'), row = r => T.append(cell('stt', `<span>${r.name}</span><b>${r.text}</b>`, () => `<div class="dh"><div><b>${r.name} ${r.text}</b><span>${r.desc}</span></div></div><ul class="src">${[['바탕', r.base], ...r.src].map(([n, v]) => `<li><span>${n}</span><b>${v}</b></li>`).join('')}</ul>`));
  row({ name: '1초 피해', text: String(Math.round(dpsOf(st))), desc: '쉬지 않고 벨 때의 평균.', base: n1(st.atk), src: [['공격 속도', n1(1 / st.w.cd) + '회'], ['셋째 베기', (st.drum ? '2.1' : '1.5') + '배'], ['치명타', `${pct(Math.min(1, st.crit))} 확률로 ${pct(st.critd)}`]] }); statRows().forEach(row); L.append(el('h3', '', '능력'), T);
  const ks = Object.keys(S.perks).filter(k => S.perks[k]), pk = el('div', 'slots'); L.append(el('h3', '', `깨달음 <small>${ks.reduce((n, k) => n + S.perks[k], 0)}개</small>`), ks.length ? pk : el('p', 'stat', '레벨이 오르면 하나씩 고른다.'));
  for (const k of ks) pk.append(cell('slot', ic('p_' + k) + `<em>${S.perks[k]}</em>`, () => `<div class="dh">${ic('p_' + k, 'big')}<div><b>${PERKS[k].name}</b><span>${S.perks[k]} / ${PERKS[k].max}</span></div></div><p>${PERKS[k].desc}</p>`));
  L.append(el('h3', '', '걸어온 길'), el('div', 'stat', `함께한 시간 <b>${Math.floor(S.time / 3600)}시간 ${Math.floor(S.time / 60) % 60}분</b> 물리친 그림자 <b>${S.kills}</b> 꺼진 횟수 <b>${S.deaths}</b><br>불씨 <b>${seeds()}/9</b> 켠 등 <b>${lampCount()}/72</b> 읽은 이름 <b>${pageCount()}/18</b> 단련 <b>${S.forge}/${forgeMax()}</b>${S.boon ? `<br>제단의 빛 <b>${BOONS[S.boon.k].name}</b>${BOONS[S.boon.k].good} · ${BOONS[S.boon.k].bad}` : ''}`));
  show(jobInfo());
};
