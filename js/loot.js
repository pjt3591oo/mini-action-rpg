'use strict';
// 장비. 모든 장비는 얻을 때 무작위로 만들어진다
// 저장 형식: { id:'#3', kind:'w'|'c', base, r:등급, lv:단계, af:[[능력, 수치], …], nw:새 물건 }
// 단계(lv)는 얻은 곳의 세기다. 무기 피해와 옵션 수치가 단계를 따라 커진다
// S.bag에 전부 들어 있고, S.weapon과 S.eq는 그중 장착한 것의 id를 가리킨다
const bagMax = () => S.flags.bag ? 40 : 30;
const RARITY = [null,
  { name: '좋은', col: '#8fe07a', glow: '90,200,90', gold: 12 },
  { name: '귀한', col: '#7cc0ff', glow: '80,150,255', gold: 30 },
  { name: '별빛', col: '#e6a0ff', glow: '210,120,255', gold: 80, shard: 1 },
];
// on: w 무기, c 장신구 · v: 수치 범위
const AFFIX = {
  atk:   { pre: '날선', on: 'wc', v: [5, 12], txt: v => `공격력 +${v}%` },
  crit:  { pre: '날카로운', on: 'wc', v: [4, 9], txt: v => `치명타 확률 +${v}%` },
  haste: { pre: '가벼운', on: 'w', v: [5, 12], txt: v => `공격 속도 +${v}%` },
  reach: { pre: '기다란', on: 'w', v: [8, 18], txt: v => `공격 길이 +${v}%` },
  leech: { pre: '목마른', on: 'w', v: [1, 3], txt: v => `베기 피해의 ${v}% 회복` },
  skill: { pre: '타오르는', on: 'wc', v: [8, 22], txt: v => `불꽃 피해 +${v}%` },
  reap:  { pre: '굶주린', on: 'wc', v: [1, 3], txt: v => `처치할 때 체력 ${v} 회복` },
  hp:    { pre: '단단한', on: 'c', v: [10, 26], txt: v => `최대 체력 +${v}` },
  oil:   { pre: '촉촉한', on: 'c', v: [10, 30], txt: v => `최대 기름 +${v}` },
  def:   { pre: '두툼한', on: 'c', v: [4, 9], txt: v => `받는 피해 -${v}%` },
  move:  { pre: '날랜', on: 'c', v: [3, 8], txt: v => `이동 속도 +${v}%` },
  light: { pre: '환한', on: 'c', v: [6, 15], txt: v => `빛 반경 +${v}%` },
  gold:  { pre: '반짝이는', on: 'c', v: [12, 30], txt: v => `얻는 금화 +${v}%` },
};
const SHORT = { poker: '부지깽이', sickle: '낫', spear: '창', hammer: '망치', twin: '쌍가위', hook: '갈고리', axe: '도끼', needle: '바늘', star: '별쇠 검', ring: '반지', bead: '유리구슬', plume: '깃털' };
// [나오기 시작하는 단계, 끝나는 단계]
const LOOT_BASE = { poker: [0, 1.4], sickle: [0, 99], spear: [0, 99], twin: [.5, 99], hammer: [1, 99], hook: [1, 99], axe: [3, 99], needle: [3, 99], star: [6, 99] };
const PLAIN = ['ring', 'bead', 'plume'], UNIQUE = ['crow', 'moth', 'tank', 'glass', 'bell', 'wick', 'flower', 'drum', 'mirror', 'ash', 'boots']; // UNIQUE는 CHARMS의 고유 효과를 가진다
const KEEP = ['cat', 'nametag']; // 부탁을 들어주고 받은 것은 녹이지 못한다
const LV_DMG = .16, lvGold = lv => 1 + .45 * (lv || 0);
const LOOT_ODDS = { normal: [.66, .28, .06], elite: [.35, .45, .2], boss: [0, .6, .4], chest: [.2, .55, .25], shop: [.5, .4, .1], cave: [0, .65, .35], fine: [0, 0, 1] };

function rollAffix(kind, r, power) {
  const pool = Object.keys(AFFIX).filter(k => AFFIX[k].on.includes(kind)), af = [];
  while (af.length < r) {
    const k = pool.splice(randi(0, pool.length - 1), 1)[0], [a, b] = AFFIX[k].v;
    af.push([k, Math.max(1, Math.round(lerp(a, b, rand(r === 3 ? .5 : 0, 1)) * power))]);
  }
  return af;
}
// tier: 얻은 곳의 단계 · o.kind: 종류 고정, o.base: 바탕 고정, o.fine: 별빛 등급
function rollItem(tier, src = 'normal', o = {}) {
  const x = Math.random(), d = LOOT_ODDS[o.fine ? 'fine' : src], r = x < d[0] ? 1 : x < d[0] + d[1] ? 2 : 3, kind = o.kind || (o.base ? (WEAPONS[o.base] ? 'w' : 'c') : Math.random() < .5 ? 'w' : 'c');
  const lv = clamp(Math.round(tier + rand(-.35, .35)), 0, gearMax()), fine = src !== 'normal', bases = kind === 'w' ? Object.keys(LOOT_BASE).filter(b => lv >= LOOT_BASE[b][0] && lv <= LOOT_BASE[b][1] && !(fine && b === 'poker')) : Math.random() < (src === 'chest' || src === 'cave' ? 1 : .5) ? UNIQUE : PLAIN;
  return rollTrait({ id: '#' + (++S.uid), kind, base: o.base || pick(bases), r, lv, af: rollAffix(kind, r, .85 + .07 * lv), nw: 1 });
}
const bagItem = id => S.bag.find(i => i.id === id);
const itemName = it => `${AFFIX[it.af[0][0]].pre} ${SHORT[it.base] || CHARMS[it.base].name}`;
const isOn = id => S.weapon === id || S.eq.includes(id);
const tagName = it => `<span style="color:${RARITY[it.r].col}">${itemName(it)}</span>`;
const optText = it => [...(CHARMS[it.base] ? [CHARMS[it.base].desc] : []), ...(it.tr ? [traitText(it)] : []), ...it.af.map(([k, v]) => AFFIX[k].txt(v))].join(' · ');
const iconOf = it => ICON['g_' + it.base] ? 'g_' + it.base : it.base;
// 가방에서 칸을 차지하는 수: 장착하지 않은 장비, 약, 명부 묶음
const bagGear = () => S.bag.filter(i => !isOn(i.id));
const bagUsed = () => bagGear().length + (S.pot > 0) + (S.flask > 0) + (pageCount() > 0);

// 예전 저장 기록: 정해져 있던 무기와 장식을 가방 속 장비로 바꾼다
function migrate(d) {
  // 지역이 셋이던 때의 기록: 그때의 보스는 지금 깊은 곳에 있다
  if (!d.sv) { for (const z of ['forest', 'library', 'spire']) if (d.bosses[z]) d.bosses[z + '2'] = 1; d.seen = {}; d.sv = 2; const q = d.quests; if (q.hunt && q.hunt.done) q.hunt.lv = 1; if (q.pages) q.pages.lv = q.pages.done ? 1 : 0; if (d.flags.met && d.flags.told === undefined) d.flags.told = 0; d.tips = d.kills > 20 ? Object.fromEntries(['move', 'talk', 'fight', 'dash', 'oil', 'potion', 'skill', 'lamp', 'gear'].map(k => [k, 1])) : {}; }
  if (!d.weapons) return d;
  const bag = d.bag || [], opts = d.opts || {}, ids = {}; d.uid = d.uid || 0;
  for (const base of [...d.weapons, ...(d.charms || [])]) {
    const kind = WEAPONS[base] ? 'w' : 'c', af = opts[base] || rollAffix(kind, 1, 1), it = { id: '#' + (++d.uid), kind, base, r: Math.min(3, af.length), af };
    ids[base] = it.id; bag.push(it);
  }
  d.bag = bag; d.weapon = ids[d.weapon] || d.weapon; d.eq = d.eq.map(k => ids[k] || k); delete d.weapons; delete d.charms; delete d.opts; return d;
}

// 옵션까지 계산한 무기의 실제 수치
function weaponStat(id) {
  const it = bagItem(id), w = WEAPONS[it.base], a = {}; for (const [k, v] of it.af) a[k] = v;
  return Object.assign({}, w, { base: it.base, tr: it.tr, dmg: w.dmg * (1 + LV_DMG * (it.lv || 0)) * (1 + (a.atk || 0) / 100), cd: w.cd / (1 + (a.haste || 0) / 100), range: w.range * (1 + (a.reach || 0) / 100) });
}
const weaponScore = ref => { const w = weaponStat(ref); return w.dmg / w.cd; };
// 장착한 장비의 추가 능력 합계. 무기의 공격력·속도·길이는 weaponStat에서 이미 계산한다
function affixSum() {
  const s = {}; for (const k in AFFIX) s[k] = 0;
  for (const ref of [S.weapon, ...S.eq]) for (const [k, v] of bagItem(ref).af) if (ref !== S.weapon || !['atk', 'haste', 'reach'].includes(k)) s[k] += v;
  return s;
}

function dropGear(x, y, src) {
  const it = rollItem(G.tier, src); S.dry = 0;
  if (solidAt(x, y)) { x = G.p.x; y = G.p.y; }
  drop('gear', x, y, it); const d = G.drops[G.drops.length - 1]; d.vx *= .6; d.vy *= .6; if (it.r === 3) SND.play('rare');
}
// 보통 적은 5%. 운이 나빠도 18마리 안에는 하나가 나온다
function maybeGear(e) {
  if (e.summon) return;
  if (e.def.boss) dropGear(e.x, e.y + 26, 'boss'); else if (e.elite) dropGear(e.x, e.y, 'elite'); else if (++S.dry >= 18 || Math.random() < .05 * G.p.st.luck) dropGear(e.x, e.y, 'normal');
}
function takeGear(it) {
  if (bagUsed() >= bagMax()) return false;
  S.bag.push(it); SND.play('get'); const R = RARITY[it.r], t = optText(it);
  if (it.r === 3) UI.banner(tagName(it), t, iconOf(it)); else UI.toast(`${ic(iconOf(it))}<b style="color:${R.col}">${itemName(it)}</b>&nbsp; ${t}`);
  return true;
}
// 지역을 떠날 때 바닥에 남은 장비를 챙긴다. 가방이 차 있으면 금화로 바뀐다
function sweepGear() {
  let g = 0; for (const d of G.drops) if (d.k === 'gear' && !takeGear(d.v)) g += meltGold(d.v);
  G.drops = []; if (g) { S.gold += g; UI.toast(`${ic('gold')}가방이 가득 차 남은 장비를 금화 ${g}으로 바꿨다`); }
}
// 단련 값: 지도 하나를 다 돌면 한두 번 두드릴 만큼
const forgeCost = f => [Math.round(250 + 260 * Math.pow(f, 1.35)), 8 + Math.round(f * 1.5)];
// 모자란 별조각은 금화로 채울 수 있다. 막쇠에게서 사는 값과 같다
const shardGold = () => Math.round(110 * (1 + .3 * rankOf()));
function forgeNeed() { const [go, sh] = forgeCost(S.forge), lack = Math.max(0, sh - S.shard); return [go + lack * shardGold(), sh - lack, lack]; }
const canForge = () => S.forge < forgeMax() && S.gold >= forgeNeed()[0];
// 진 싸움도 헛되지 않게: 이번에 입힌 상처의 4분의 3이 다음 도전까지 남는다. 모두 50%까지. 우물의 보스는 빼고
const WOUND_MAX = .5;
function addWound(b) { if (G.map.D.dyn) return; const z = G.map.id, w = S.wounds[z] || 0, did = Math.max(0, 1 - w - b.hp / b.max); S.wounds[z] = Math.min(WOUND_MAX, w + did * .75); }
// 보스에게 졌을 때: 지금 이 사람에게 실제로 남아 있는 방법만 고른다. [글, 마을에서 하는 일인가]
function deathHints(b) {
  const o = [], z = G.map.id, w = S.bag.filter(i => i.kind === 'w' && i.id !== S.weapon).sort((a, c) => weaponScore(c.id) - weaponScore(a.id))[0];
  if (canForge()) o.push(['쇠돌의 화로에서 무기를 단련할 수 있다. 금화는 넉넉하다.', 1]);
  if (w && weaponScore(w.id) > weaponScore(S.weapon) * 1.08) o.push([`가방 속의 ${tagName(w)}${eul(itemName(w), '이', '가')} 지금 무기보다 세다.`, 0]);
  if (S.pot < Math.ceil(maxPot() / 2)) o.push(['회복약이 적다. 마을의 담비에게서 채우자.', 1]);
  if (!S.caves[z] && LAMP_ZONES.includes(z)) o.push(['이 땅의 묻힌 굴에 아직 열지 않은 보물이 있다.', 0]);
  if (o.length < 2 && !S.wanted.done[z] && S.flags.hi_garam) o.push(['가람의 현상수배가 이 땅에 하나 남아 있다.', 1]);
  if (!o.length) o.push(['붉은 표시를 피한 직후가 가장 좋은 때다. 구른 뒤에 베면 무기의 기술이 나간다.', 0]); o.length = Math.min(2, o.length);
  const wd = Math.round((S.wounds[z] || 0) * 100); o.push([wd >= 1 ? `${b.def.name}에게 입힌 상처가 남았다. 다음에는 체력 ${100 - wd}%에서 시작한다.` : `${b.def.name}도 지쳤다. 다음에는 조금 약해져 있을 것이다.`, 0]); return o;
}
const meltGold = it => Math.round(RARITY[it.r].gold * lvGold(it.lv));
function melt(list) {
  let g = 0, s = 0; for (const it of list) { if (isOn(it.id) || KEEP.includes(it.base)) continue; g += meltGold(it); s += RARITY[it.r].shard || 0; S.bag.splice(S.bag.indexOf(it), 1); }
  if (!g) return; S.gold += g; S.shard += s; SND.play('melt'); SND.play('coin'); UI.toast(`${ic('gold')}금화 ${g}${s ? ` ${ic('shard')}별조각 ${s}` : ''}`); GAME.save();
}
// 상자, 상점, 부탁의 보답. 가방이 차 있어도 받는다. 더 좋은 무기는 바로 손에 든다
function gainItem(it) {
  S.bag.push(it); let on = false;
  if (it.kind === 'w') { if (weaponScore(it.id) > weaponScore(S.weapon)) { S.weapon = it.id; on = true; } } else if (S.eq.length < 2) { S.eq.push(it.id); on = true; }
  calcStats(); SND.play('get'); UI.banner(tagName(it), optText(it) + (on ? '' : ' · 가방에 넣었다'), iconOf(it));
}
// 담비의 물건: 마을을 나가 열 마리 넘게 물리치고 돌아오면 새로 들어온다
const priceOf = it => Math.round(([0, 70, 150, 320][it.r] + (CHARMS[it.base] ? 50 : 0)) * lvGold(it.lv));
function shopStock() {
  if (!S.shop || S.kills - S.shop.at >= 10) S.shop = { at: S.kills, list: ['w', 'c', 'c', pick(['w', 'c'])].map(kind => rollItem(yearOf() ? yearTier() * .95 : seeds() * .95, 'shop', { kind })) };
  return S.shop.list;
}
