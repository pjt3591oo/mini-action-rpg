'use strict';
// 게임 상태, 플레이어, 전투, 상호작용, 저장
const SAVE_KEY = 'deungjigi.save.v1', OPT_KEY = 'deungjigi.opt';
const newSave = () => ({
  v: 1, sv: 2, lvl: 1, xp: 0, pend: 0, gold: 20, shard: 0, hp: 100, oil: 100, pot: 3, flask: 1,
  weapon: '#1', eq: [], bag: [{ id: '#1', kind: 'w', base: 'poker', r: 1, lv: 0, af: rollAffix('w', 1, .85) }], uid: 1, dry: 0, shop: null, perks: {}, forge: 0, flames: ['ember'], flame: 0, job: null,
  lamps: {}, chests: {}, bosses: {}, pages: {}, quests: {}, flags: {}, seen: {}, broken: {}, land: randi(1, 2147483646), out: 0, rm: {}, rmN: {}, rmAll: 0, mural: {}, gen: 2,
  tier: {}, caves: {}, saved: {}, wanted: { id: null, done: {}, hit: null }, well: 0, potLv: 0, tips: {}, fails: {}, wounds: {}, ev: {}, evBag: [], evLast: null, evN: 0, souls: 0, boon: null,
  kills: 0, deaths: 0, time: 0, at: { zone: 'hub', lamp: null },
});
let S = newSave();
const G = {
  mode: 'title', t: 0, scale: 3, W: 400, H: 240, map: null, p: null, ents: [], shots: [], haz: [], parts: [], drops: [], nums: [], fx: [],
  tier: 0, run: null, wx: 0, gust: null, toll: 0, prizeOpen: false, nav: null,
  cam: { x: 0, y: 0 }, shake: 0, stop: 0, slow: 0, boss: null, near: null, safe: false, fade: 0, fadeTo: null, snuff: 0, shakeOpt: 1, timers: [],
};
const maxPot = () => 6 + Math.ceil(S.potLv / 2), MAXFLASK = 4, healPct = () => .45 + .07 * Math.floor(S.potLv / 2);
const xpNeed = l => Math.floor(60 * Math.pow(l, 1.6) + 20);

// 게임 시간 기준 예약. 멈추면 함께 멈추고, 지역을 옮기면 사라진다
function after(t, f) { G.timers.push({ t, f }); }

// ── 능력치 ──
function calcStats() {
  const w = weaponStat(S.weapon), a = affixSum(), k = n => S.perks[n] || 0, c = n => S.eq.some(id => bagItem(id).base === n);
  const st = {
    maxhp: Math.round((100 + (S.lvl - 1) * 6 + k('hide') * 24 + a.hp) * (c('glass') ? .75 : 1)),
    maxoil: 100 + k('wick') * 15 + (c('tank') ? 50 : 0) + a.oil,
    atk: w.dmg * (1 + .1 * S.forge) * (1 + .1 * k('edge')) * (1 + .03 * (S.lvl - 1)) * (c('glass') ? 1.35 : 1) * (1 + a.atk / 100),
    crit: .05 + .07 * k('crit') + a.crit / 100 + (w.crit || 0), critd: 1.8, spd: 92 * (1 + .06 * k('step')) * (c('cat') ? 1.12 : 1) * (1 + a.move / 100),
    light: (1 + .1 * k('wick')) * (c('bell') ? 1.25 : 1) * (1 + a.light / 100), drain: .85 * (c('bell') ? .75 : 1) * Math.pow(.88, k('thrift')),
    def: Math.max(.3, Math.pow(.93, k('coat')) * (1 - Math.min(40, a.def) / 100)), skill: 1 + .2 * k('focus') + a.skill / 100, cost: (c('flower') ? .7 : 1) * Math.pow(.88, k('thrift')),
    dashCd: .62 * (c('moth') ? .65 : 1), leech: (c('wick') ? .04 : 0) + a.leech / 100, gold: (c('crow') ? 1.5 : 1) + a.gold / 100, oilDrop: 1 + .5 * k('purse'),
    burst: k('burst'), trail: k('trail'), reap: k('reap') * 4 + a.reap, revive: c('nametag'), luck: 1 + .3 * k('luck'), guard: k('guard') * .04,
    drum: c('drum'), mirror: c('mirror'), ash: c('ash'), boots: c('boots'), w,
  };
  w.range *= 1 + .07 * k('wide'); w.cd /= 1 + .06 * k('quick');
  for (const j of jobLine()) JOBS[j].f(st);
  if (S.boon) BOONS[S.boon.k].f(st);
  if (yearOf() && NIGHTS[S.night].f) NIGHTS[S.night].f(st);
  if (G.p) G.p.st = st;
  S.hp = Math.min(S.hp, st.maxhp); S.oil = Math.min(S.oil, st.maxoil);
  return st;
}

const GAME = {
  save() {
    if (G.map && !G.map.D.dyn) S.seen[G.map.id] = Array.from(G.map.seen).join('');
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { UI.toast('저장할 수 없습니다. 브라우저 저장 공간을 확인하세요'); }
  },
  load() { try { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (d && !d.sv) localStorage.setItem(SAVE_KEY + '.old', JSON.stringify(d)); const s = checkSave(d); if (s) return s; } catch (e) { /* 아래에서 사본을 쓴다 */ } return localStorage.getItem(SAVE_KEY) ? SAFE.read(SAVE_KEY + '.bak') : null; },
  start(cont) {
    const d = cont && this.load(); S = d || newSave(); G.p = null; G.run = null; G.drops = []; G.ending = null;
    if (d) { this.enter(S.at.zone, S.at.lamp); G.mode = 'play'; UI.zoneTitle(G.map.id); }
    else { this.enter('hub'); G.mode = 'play'; UI.story(INTRO, () => { UI.zoneTitle('hub'); }); }
  },
  // at: 등 id 또는 [칸x, 칸y]
  enter(zone, at) {
    if (G.map && G.p) { if (!G.map.D.dyn) S.seen[G.map.id] = Array.from(G.map.seen).join(''); sweepGear(); }
    if (zone === 'cave' || zone === 'deep') { MAPS[zone] = this.floor(); for (const k in S.chests) if (k.startsWith(zone + '.c.')) delete S.chests[k]; } else G.run = null; if (zone === 'hub') { if (S.out) { LAND.roll(); S.flags.rolled = 1; } } else if (LAMP_ZONES.includes(zone)) { S.out = 1; LAND.ready(zone); } // 층은 매번 새로 만들어지므로 상자도 새것이다
    const m = G.map = buildMap(zone); let pos = MAPS[zone].start || MAPS[zone].nodes.start.map(Math.round); G.tier = curTier();
    if (Array.isArray(at)) pos = at;
    let x = pos[0] * TS + 8, y = pos[1] * TS + 8;
    if (typeof at === 'string') { const l = m.lamps.find(l => l.id === at); if (l) { x = l.x; y = l.y + 14; } }
    G.p = { x, y, vx: 0, vy: 0, ix: 0, iy: 0, dir: 'down', flip: false, face: Math.PI / 2, walk: 0, atkT: 0, atkCd: 0, combo: 0, comboT: 0, dashT: 0, dashCd: 0, inv: .8, skillCd: 0, hurtT: 0, focus: 0, slowT: 0, r: 5, buf: 0, revived: G.p ? G.p.revived : false, lampT: 0 };
    calcStats();
    G.ents = []; G.shots = []; G.haz = []; G.parts = []; G.drops = []; G.nums = []; G.fx = []; G.boss = null; G.bossEnt = null; G.near = null; G.snuff = 0; G.slow = 0; G.stop = 0; G.timers = []; G.wx = 0; G.gust = null; G.toll = 0; G.prizeOpen = false; G.nav = null; G.vig = null; G.ev = null;
    for (const s of m.spawns) { if (!s.guard && hyp(s.x - x, s.y - y) < 84) continue; const e = makeEnemy(s.type, s.x, s.y, s.elite || night('fierce') && Math.random() < .14, s.mod); e.guard = s.guard; G.ents.push(e); }
    if (S.wanted.id === zone && !S.wanted.hit) { const [name, type, mod] = WANTED[zone], n = m.D.nodes[m.D.big[2]], e = makeEnemy(type, n[0] * TS + 8, n[1] * TS + 8, true, mod); e.hp = e.max = e.max * 2.6; e.r *= 1.35; e.name = name; e.wanted = zone; e.mod = mod; e.ward = mod === 'ward'; G.ents.push(e); }
    m.pots.forEach(p => G.ents.push({ type: 'pot', prop: 1, x: p.x, y: p.y, r: 6, hp: 1 }));
    if (m.breaks.length && !S.broken[zone]) m.breaks.forEach(([cx, cy]) => { m.solid[cy * m.w + cx] = 1; G.ents.push({ type: 'wall', prop: 1, x: cx * TS + 8, y: cy * TS + 14, r: 10, hp: 1, cx, cy }); });
    if (m.braziers) m.braziers.forEach(b => G.ents.push({ type: 'brazier', prop: 1, x: b.x, y: b.y, r: 9, hp: 1, lit: true }));
    if (m.arena) {
      if (!S.bosses[zone]) G.ents.push(G.bossEnt = makeEnemy(m.D.boss, m.arena.x, m.arena.y + (m.D.boss === 'thorn' ? 8 : 0))), G.bossEnt.hp = Math.round(G.bossEnt.max * (1 - (S.wounds[zone] || 0)));
      this.gate(!S.bosses[zone] && this.litIn(zone) < 3 && !m.D.open, true);
    }
    G.cam.x = x - G.W / 2; G.cam.y = y - G.H / 2; this.clampCam();
    ZONES.deep.name = G.run && G.run.kind === 'dream' ? '꿈' : '마른 우물'; ZONES.cave.sub = ZONES.deep.sub = G.run ? m.D.floor.label : ''; SND.music(ZONES[zone].music); ROOM.enter(); EVENT.place(); DELVE.enter();
  },
  // ── 무작위 던전 ──
  floor() {
    const R = G.run, n = R.n; if (R.kind === 'dream') return BOOK.floor();
    if (R.kind === 'cave') { const r = regOf(R.zone); return makeFloor({ theme: 'cave_' + r, tier: zoneTier(R.zone) + .2 + n * .1, mob: REG[r].mob, last: n === 3, rule: R.rule, label: `${REG[r].name}의 굴 · 지하 ${n}층` }); }
    const i = clamp(Math.floor((n - 1) / 3.4), 0, 8), mob = REG[REGIONS[i]].mob.concat(REG[REGIONS[Math.max(0, i - 1)]].mob.slice(0, 2));
    return makeFloor({ theme: 'deep', tier: .7 + n * .32, mob, boss: n % 5 ? null : { 5: 'tome', 10: 'anchor', 15: 'scorp', 20: 'bear', 25: 'janus', 30: 'night' }[n], n, rule: R.rule, gift: R.gift, label: `마른 우물 · ${n}층` });
  },
  dive(kind, o) { const p = G.p; G.run = Object.assign({ kind, n: 1, back: [G.map.id, [p.x >> 4, p.y >> 4]] }, o); DELVE.next(); this.save(); this.travel(kind); },
  descend(chosen) { const R = G.run; if (!chosen) { if (R.kind === 'deep' && (R.n + 1) % 5) return DELVE.fork(); DELVE.next(); } DELVE.leave(); R.n++; this.travel(G.run.kind); },
  surface() { const b = G.run.back; this.travel(b[0], b[1]); },
  openWell() {
    const list = [1]; for (let k = 5; k <= Math.min(S.well, 25); k += 5) list.push(k + 1);
    UI.ask(S.well ? `마른 우물. 가장 깊이 간 곳은 ${S.well}층이다.` : '마른 우물이다. 밑에서 바람이 올라온다.', list.slice(-4).reverse().map(n => [`${n}층부터 내려간다 (적정 레벨 ${Math.round(4 + (.7 + n * .32) * 4.4)})`, () => this.dive('deep', { n })]).concat([['그만둔다', () => { }]]));
  },
  openPrize(w) {
    if (G.map.foes()) { SND.play('no'); return UI.toast('마지막 방의 정예를 쓰러뜨려야 열린다'); }
    const z = G.run.zone, first = !S.caves[z], t = G.tier, go = Math.round((first ? 90 : 35) * lvGold(t)); G.prizeOpen = true; S.caves[z] = 1; burst(w.x, w.y - 10, 40, '#ffe9a0', 100, 1); SND.play('chest');
    S.gold += go; if (first) S.shard += 2 + Math.floor(t / 2); UI.toast(`${ic('gold')}금화 ${go}` + (first ? ` ${ic('shard')}별조각 ${2 + Math.floor(t / 2)}` : '')); gainItem(rollItem(t + .4, first ? 'cave' : 'elite')); if (first && caveCount() === 1) UI.tip('well0'); this.save();
  },
  roads(road) {
    const all = REGIONS.filter(r => REG[r].road === road), open = all.filter(unlocked), p = G.p;
    if (open.length === 1 && all.length === 1) return this.travel(open[0]);
    p.vx = { east: -190, west: 190, north: 0 }[road]; p.vy = road === 'north' ? 190 : 0;
    if (!open.length) { const n = Math.min(...all.map(r => REG[r].need)); return UI.toast(`길이 어둠에 잠겨 있다. 불씨가 ${n}개면 빛이 닿을 것 같다`); }
    UI.ask('어느 땅으로 갈까?', open.sort((a, b) => !!S.bosses[a + '2'] - !!S.bosses[b + '2']).map(r => [`${REG[r].name}${S.bosses[r + '2'] ? ' · 불씨를 얻었다' : S.tier[r] !== undefined ? ' · 가는 중' : ' · 새 땅'}`, () => { const at = [r + '2', r].map(z => [z, S.at.zone === z && S.at.lamp]).find(v => v[1]); this.travel(r, at && at[0] === r ? at[1] : undefined); }]).concat([['아직 가지 않는다', () => { }]]));
  },
  litIn: z => Object.keys(S.lamps).filter(k => k.startsWith(z + '.')).length,
  gate(close, quiet) {
    const m = G.map; m.gateClosed = close; for (const [x, y] of m.gate) m.solid[y * m.w + x] = close ? 1 : 0;
    if (!quiet) { SND.play('gate'); shake(4); for (const [x, y] of m.gate) burst(x * TS + 8, y * TS + 8, 8, '#b8a8d8', 50); }
  },
  travel(zone, at) { if (G.fadeTo) return; G.fadeTo = { zone, at }; SND.play(/cave|deep/.test(zone + G.map.id) ? 'stairs' : 'travel'); },
  rest(l) {
    S.hp = G.p.st.maxhp; S.oil = G.p.st.maxoil; S.at = { zone: G.map.id, lamp: l ? l.id : null }; G.p.revived = false; this.save();
  },
  poof(x, y) { SND.play('poof', { x, y }); burst(x, y - 6, 14, '#6a5c98', 60); G.fx.push({ k: 'puff', x, y: y - 6, t: 0, max: .5, r: 16 }); },
  // 등까지 걸어올 수 있는 가까운 자리
  vigSpot(l, r0 = 56, r1 = 118, dm = 13, md = 44) {
    const m = G.map, p = G.p, keep = G.nav, N = navTo(l.x, l.y + 16); G.nav = keep;
    for (let i = 0; i < 60; i++) { const a = rand(TAU), r = rand(r0, r1), x = l.x + Math.cos(a) * r, y = l.y + Math.sin(a) * r * .8, d = N.d[(y >> 4) * m.w + (x >> 4)]; if (!(d >= 0 && d < dm) || solidAt(x - 7, y) || solidAt(x + 7, y) || solidAt(x, y - 5) || solidAt(x, y + 5) || hyp(x - p.x, y - p.y) < md) continue; return [x, y]; }
    return null;
  },
  // 보물 앞에 섰는데 지키는 정예가 벽 너머에 있으면 보물 곁으로 불러온다
  callGuards(dt) {
    const w = G.map.ways.find(w => w.prize), p = G.p; if (!w || G.prizeOpen || hyp(w.x - p.x, w.y - p.y) > 60) { G.callT = 2.5; return; } if ((G.callT -= dt) > 0) return; G.callT = 2.5;
    for (const e of G.ents) if (e.guard && e.hp > 0 && hyp(e.x - w.x, e.y - w.y) > 90) { const q = this.vigSpot(w); if (q) { this.poof(e.x, e.y); e.x = e.hx = q[0]; e.y = e.hy = q[1]; e.awake = true; this.poof(e.x, e.y); } }
  },
  light(l) {
    S.lamps[l.id] = 1; G.p.lampT = .8; SND.play('lamp'); shake(3); burst(l.x, l.y - 24, 40, '#ffd27a', 90, 1); G.fx.push({ k: 'flash', x: l.x, y: l.y - 24, t: 0, max: 1.1, r: 160, c: '255,200,120' });
    this.rest(l); const z = G.map.id, n = this.litIn(z); UI.banner(l.name, `등을 켰다 · ${ZONES[z].name} ${n}/4`); const lc = lampCount();
    if (n === 3 && !S.bosses[z]) after(1.6, () => { this.gate(false); UI.toast('세 불빛이 이어졌다. 안쪽 길이 열렸다'); });
    if (lc === LAMP_GOAL) after(3.2, () => UI.banner('예순 번째 등', '작은 등만으로도 밤길이 이어졌다')); if (lc === 72) after(3.2, () => UI.banner('일흔두 번째 등', '꺼진 등은 이제 없다')); EVENT.place();
    this.save();
  },
  gainCharm(base) { gainItem(rollItem(curTier(), 'chest', { kind: 'c', base })); },
  openChest(c) {
    S.chests[c.id] = 1; const l = c.loot, out = []; SND.play('chest'); burst(c.x, c.y - 8, 18, '#ffe9a0', 60, 1);
    const gd = Math.round((l.gold || 0) * lvGold(G.tier)); if (gd) { S.gold += gd; out.push(`${ic('gold')}금화 ${gd}`); } if (l.shard) { S.shard += l.shard; out.push(`${ic('shard')}별조각 ${l.shard}`); }
    if (l.pot) { S.pot = Math.min(maxPot(), S.pot + l.pot); out.push(`${ic('pot')}회복약 ${l.pot}`); } if (l.flask) { S.flask = Math.min(MAXFLASK, S.flask + l.flask); out.push(`${ic('flask')}기름병 ${l.flask}`); }
    if (out.length) UI.toast(out.join(' ')); if (l.gear) gainItem(rollItem(G.tier, 'chest', { kind: l.gear })); this.save();
  },
  addXp(n) { S.xp += n; while (S.xp >= xpNeed(S.lvl)) { S.xp -= xpNeed(S.lvl); S.lvl++; S.pend++; calcStats(); S.hp = Math.min(G.p.st.maxhp, S.hp + G.p.st.maxhp * .4); G.lvT = .7; SND.play('level'); burst(G.p.x, G.p.y - 8, 30, '#ffe9a0', 80, 1); } },
  die() {
    if (G.mode !== 'play') return; const p = G.p;
    if (p.st.revive && !p.revived) { p.revived = true; S.hp = Math.round(p.st.maxhp * .5); p.inv = 2; SND.play('lamp'); UI.toast('이름표가 당신을 불러 세웠다'); G.fx.push({ k: 'flash', x: p.x, y: p.y - 8, t: 0, max: .8, r: 140, c: '255,220,160' }); return; }
    const dream = G.run && G.run.kind === 'dream'; if (G.boss) { const k = G.boss.type; S.fails[k] = (S.fails[k] || 0) + 1; if (S.fails[k] === 2) UI.tip('stuck'); if (dream) S.fails[k]--; addWound(G.boss); if (G.kit) { S.pot = Math.max(S.pot, G.kit[0]); S.flask = Math.max(S.flask, G.kit[1]); } const l = !G.map.D.dyn && this.nearLamp(); if (l) S.at = { zone: G.map.id, lamp: l.id }; }
    S.hp = 0; S.deaths++; S.boon = null; const lost = G.boss ? 0 : Math.floor(S.gold * .1); S.gold -= lost; const hint = G.boss && !dream ? deathHints(G.boss) : dream ? [['꿈이었다. 잃은 것은 없다.', 0]] : null; G.mode = 'dead'; SND.play('dead'); burst(p.x, p.y - 8, 30, '#7fa4d4', 60);
    UI.dead(lost, () => { S.hp = 1; this.enter(S.at.zone, S.at.lamp); S.hp = G.p.st.maxhp; S.oil = G.p.st.maxoil; G.p.revived = false; this.save(); G.mode = 'play'; }, hint, () => { S.hp = 1; this.enter('hub'); this.rest(null); G.mode = 'play'; });
  },
  // 보스의 방까지 걷는 길이 가장 짧은 켠 등. 지고 나서 먼 길을 다시 걷지 않게 한다
  nearLamp() { const m = G.map; this.gate(false, true); G.nav = null; const d = navTo(m.arena.x, m.arena.y).d, L = m.lamps.filter(l => S.lamps[l.id]).map(l => [d[((l.y + 14) >> 4) * m.w + (l.x >> 4)], l]).filter(v => v[0] >= 0).sort((a, b) => a[0] - b[0]); G.nav = null; return L.length ? L[0][1] : null; },
  bossStart(b) {
    G.boss = b; G.kit = [S.pot, S.flask]; G.gust = null; G.toll = 0; this.gate(!G.map.D.open); const t = BOSS_TALK[b.type], dr = G.run && G.run.kind === 'dream', go = () => { BOOK.begin(b); b.on = true; b.t = 1; SND.play('roar'); SND.music(b.type === 'master' || b.type === 'night' ? 'last' : b.def.mid ? 'mid' : 'boss'); UI.banner(b.def.name, b.def.title); };
    if (dr) go(); else if (S.flags['met_' + b.type] && yearOf() && AGAIN[b.type] && S.flags['again_' + b.type] !== S.year) { S.flags['again_' + b.type] = S.year; UI.dialog(t.who || '', [AGAIN[b.type]], go, b.type); } else if (S.flags['met_' + b.type]) go(); else { S.flags['met_' + b.type] = 1; UI.dialog(t.who || '', t.pre, go, b.type); }
  },
  bossEnd(b) {
    const m = G.map, z = m.id, r = regOf(z), T = BOSS_TALK[b.type]; G.boss = null; G.shots = []; G.haz = []; G.snuff = 0; G.gust = null; G.slow = 1.2; SND.music(ZONES[z].music); SND.play('bell');
    G.ents.forEach(e => { if (!e.prop && e !== b) { e.hp = 0; burst(e.x, e.y - 6, 10, '#6a5c98', 60); } if (e.type === 'brazier') e.lit = true; });
    const got = BOOK.win(b); if (G.run && G.run.kind === 'dream') { this.save(); return BOOK.won(b, got); }
    if (m.D.dyn) { // 우물의 보스
      const n = G.run.n, first = n > S.well, sh = first ? 4 + n / 5 : 1; S.well = Math.max(S.well, n); S.shard += sh; S.hp = Math.min(G.p.st.maxhp, S.hp + G.p.st.maxhp * .5); S.oil = G.p.st.maxoil; this.save();
      after(1.2, () => { const end = () => { UI.banner(`${n}층`, n === 30 ? '우물의 바닥에 닿았다' : '여기부터 다시 내려올 수 있다'); if (first && n % 10 === 0) gainItem(rollItem(G.tier + .5, 'boss', { fine: 1 })); this.save(); }, w = WELL_TALK[n]; if (b.type === 'night') UI.dialog(T.who, T.post, () => UI.story(NIGHT_END, end), 'night'); else if (w && first) UI.dialog('', [w], end); else end(); }); return;
    }
    S.bosses[z] = 1; delete S.wounds[z]; this.gate(false);
    if (b.def.mid) { S.shard += 2; this.save(); after(1.3, () => { SND.play('gate'); UI.banner('더 깊은 길', `${REG[r].deep}로 가는 길이 드러났다`); if (z === 'forest') after(3.6, () => UI.toast('숲 바깥에서 누군가 이쪽을 지켜보다 마을로 돌아갔다')); }); return; }
    S.shard += 4; S.seed = z; const fl = FLAME_FROM[z], gift = yearOf() ? null : { marsh2: 'bell', dune2: 'mirror', city2: 'ash' }[z], old = S.flames.includes(fl); if (fl && !S.flames.includes(fl)) S.flames.push(fl); this.save();
    after(1.3, () => UI.dialog(T.who, yearOf() ? T.post.slice(-1) : T.post, () => {
      S.hp = G.p.st.maxhp; S.oil = G.p.st.maxoil; SND.play('lamp'); const n = seeds();
      UI.banner(`${REG[r].seed} ${n}/9`, fl && !old ? `${FLAMES[fl].name}을 얻었다 · ${FLAMES[fl].desc}` : n >= 9 ? '마을의 큰등으로 돌아가자' : '손안에서 작은 불이 숨을 쉰다', fl || 'ember'); if (gift) after(3.4, () => this.gainCharm(gift));
      this.save();
      after(gift ? 6.4 : 3.4, () => UI.ask('불씨가 손안에서 따뜻하다. 마을로 돌아가면 쉬고 저장된다.', [['마을로 돌아간다', () => this.travel('hub')], ['조금 더 둘러본다', () => { }]]));
    }, b.type));
  },
  reg(id) { return REG[regOf(id)].name; },
  great() {
    const n = seeds();
    if (S.flags.ending) return UI.dialog('큰등', [S.flags.ending === 'small' ? '큰등은 꺼진 채 서 있다. 이제는 그래도 된다.' : '누군가의 이름이 밝게 타고 있다.'], () => YEAR.offer());
    if (n < 9) return UI.dialog('큰등', [n ? `불씨 ${n}개가 유리 안에서 웅크리고 있다. 아홉이 모여야 타오를 것이다.` : '꺼진 큰등이다. 유리 안쪽에 그을음 대신, 글씨 같은 자국이 빼곡하다.']);
    const l = lampCount();
    UI.ask('아홉 불씨가 모였다. 어디에 켤 것인가?', [
      ['큰등에 켠다. 내 이름을 심지로.', () => this.ending('name')],
      [l >= LAMP_GOAL ? `길 위의 작은 등 ${l}개에 나눈다.` : `길 위의 작은 등에 나눈다. (켜진 등 ${l}/${LAMP_GOAL} · 모자란다)`, () => this.ending('small'), l < LAMP_GOAL],
      ['아직 정하지 못했다.', () => { }],
    ]);
  },
  ending(k) {
    S.flags.ending = k; this.rest(null); G.ending = k; SND.music('end'); SND.play('lamp'); G.fx.push({ k: 'flash', x: G.map.great.x, y: G.map.great.y - 60, t: 0, max: 2, r: 260, c: '255,220,160' });
    after(1.5, () => UI.ending(endingOf(k)));
  },
  clampCam() { const m = G.map, c = G.cam, w = m.w * TS, h = m.h * TS; c.x = w < G.W ? (w - G.W) / 2 : clamp(c.x, 0, w - G.W); c.y = h < G.H ? (h - G.H) / 2 : clamp(c.y, 0, h - G.H); },
};

// ── 충돌 ──
function solidAt(x, y, fly) { const m = G.map, cx = x >> 4, cy = y >> 4; if (cx < 0 || cy < 0 || cx >= m.w || cy >= m.h) return true; const s = m.solid[cy * m.w + cx]; return fly ? s === 1 : s > 0; }
function mv(e, dx, dy) {
  const r = Math.min(e.r, 6), h = r * .6, f = e.def && e.def.fly, bad = (x, y) => solidAt(x - r, y - h, f) || solidAt(x + r, y - h, f) || solidAt(x - r, y + h, f) || solidAt(x + r, y + h, f);
  let ok = true; const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)); dx /= n; dy /= n;
  for (let i = 0; i < n; i++) {
    const stuck = bad(e.x, e.y);
    if (!bad(e.x + dx, e.y) || stuck) e.x += dx; else ok = false;
    if (!bad(e.x, e.y + dy) || stuck) e.y += dy; else ok = false;
  }
  return ok;
}

const tileAt = (x, y) => { const m = G.map, cx = x >> 4, cy = y >> 4; return cx < 0 || cy < 0 || cx >= m.w || cy >= m.h ? 0 : m.t[cy * m.w + cx]; };

// 목표에서 퍼지는 거리. 화살표가 벽 너머가 아니라 실제로 걸을 길을 가리키게 한다
function navTo(tx, ty) {
  const m = G.map, cx = tx >> 4, cy = ty >> 4, key = cx + ',' + cy + ',' + m.gateClosed, N = G.nav; if (N && N.key === key && G.t - N.at < 2) return N;
  const d = new Int16Array(m.w * m.h).fill(-1), q = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const X = cx + x, Y = cy + y; if (Math.abs(x) + Math.abs(y) < 4 && X >= 0 && Y >= 0 && X < m.w && Y < m.h && !m.solid[Y * m.w + X]) q.push([Math.abs(x) + Math.abs(y), Y * m.w + X]); }
  q.sort((a, b) => a[0] - b[0]); const q0 = q.length ? q[0][0] : 0, Q = q.filter(v => v[0] === q0).map(([k, i]) => { d[i] = k; return i; }); for (let h = 0; h < Q.length; h++) { const i = Q[h]; for (const j of [i + 1, i - 1, i + m.w, i - m.w]) if (j >= 0 && j < d.length && d[j] < 0 && !m.solid[j]) { d[j] = d[i] + 1; Q.push(j); } }
  return G.nav = { key, at: G.t, d };
}
// 지금 자리에서 목표 쪽으로 n칸 앞의 지점
function navAhead(N, n = 7) {
  const m = G.map, p = G.p; let x = p.x >> 4, y = p.y >> 4, i = y * m.w + x; if (N.d[i] < 0) { let b = null; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const j = (y + a) * m.w + x + c; if (N.d[j] >= 0 && (b === null || N.d[j] < N.d[b])) b = j; } if (b === null) return null; i = b; }
  const left = N.d[i]; for (let k = 0; k < n; k++) { let b = i; for (const j of [i + 1, i - 1, i + m.w, i - m.w]) if (N.d[j] >= 0 && N.d[j] < N.d[b]) b = j; if (b === i) break; i = b; } return { x: (i % m.w) * TS + 8, y: ((i / m.w) | 0) * TS + 8, left };
}

// 벽 모서리에 걸리면 열린 쪽으로 비켜 준다
function walkSlide(p, dx, dy) {
  const x = p.x, y = p.y; mv(p, dx, dy); const s = hyp(dx, dy) * .8;
  const free = (a, b) => ![[-5, -3], [5, -3], [-5, 3], [5, 3]].some(([i, j]) => solidAt(a + i, b + j));
  const sx = Math.abs(dx) > .1 && Math.abs(p.x - x) < .01, sy = Math.abs(dy) > .1 && Math.abs(p.y - y) < .01;
  if (sx && Math.abs(p.y - y) < .01) { for (const k of [4, -4, 9, -9]) if (free(x + Math.sign(dx) * 4, y + k)) { mv(p, 0, Math.sign(k) * s); return; } }
  if (sy && Math.abs(p.x - x) < .01) { for (const k of [4, -4, 9, -9]) if (free(x + k, y + Math.sign(dy) * 4)) { mv(p, Math.sign(k) * s, 0); return; } }
}

// ── 효과 ──
function shake(n) { G.shake = Math.max(G.shake, n * G.shakeOpt); }
function burst(x, y, n, c, sp = 60, glow = 0) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(.2, 1) * sp; G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, t: 0, max: rand(.25, .7), c, glow, s: Math.random() < .3 ? 2 : 1 }); } if (G.parts.length > 500) G.parts.splice(0, G.parts.length - 500); }
function num(x, y, s, c) { G.nums.push({ x: x + rand(-4, 4), y, s, c, t: 0 }); }
function drop(k, x, y, v = 1) { const a = rand(TAU), s = rand(20, 55); G.drops.push({ k, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 4, vz: rand(50, 90), v, t: 0 }); }

// ── 피해 ──
function hitEnemy(e, mult, ang, o = {}) {
  const p = G.p, st = p.st; if (e.hp <= 0) return false;
  if (e.prop) return hitProp(e);
  if ((e.def.boss && !e.on) || e.gone) return false;
  let d = st.atk * mult * BOOK.mult(e) * rand(.92, 1.08), crit = o.crit || Math.random() < st.crit;
  const tr = !o.skill && !o.tr && st.w.tr; if (tr) d *= traitMult(tr, e); if (o.skill) d *= st.skill; if (st.torch) d *= 1 + Math.min(.35, .5 * Math.max(0, 1 - S.hp / st.maxhp)); if (p.wind > 0) d *= 1.15; if (st.ash && S.hp < st.maxhp * .4) d *= 1.45; if (S.oil <= 0) d *= .7; if (e.freeze > 0) d *= 1.3;
  if (p.focus > 0 && !o.dot) { d *= 2; crit = true; p.focus = 0; } if (crit) d *= st.critd;
  if (e.type === 'knight' && !o.skill && !o.tech && (e.s === 'walk' || e.s === 'wind') && !(e.freeze > 0) && Math.abs(angDiff(ang + Math.PI, e.face || 0)) < 1.2 && st.w.base !== 'hammer') { d *= .25; SND.play('block'); burst(e.x + Math.cos(e.face) * 8, e.y - 10, 6, '#d0e4f4', 70, 1); }
  if ((e.type === 'beetle' && e.s !== 'rest' || e.type === 'crab' && e.s === 'walk') && !o.skill && !o.tech && !(e.freeze > 0) && !['hammer', 'axe'].includes(st.w.base)) { d *= .5; SND.play('block'); }
  if (e.ward) { if (o.skill && !o.dot) { e.ward = 0; SND.play('crit'); burst(e.x, e.y - 8, 24, '#f0d060', 110, 1); } else { d *= .5; SND.play('block'); } }
  if ((e.type === 'master' || e.type === 'night') && G.snuff > 0) d *= .5;
  d = Math.max(1, Math.round(d)); e.hp -= d; if (tr) traitHit(tr, e, d); if (p.blaze > 0 && !o.skill) traitHit('ember', e, d); e.flash = .09; e.awake = true;
  num(e.x, e.y - (e.def.boss ? 34 : 18), crit ? d + '!' : d, o.dot ? '#8fe07a' : crit ? '#ffd24a' : '#ffffff');
  if (!o.dot) {
    const kb = (o.kb ?? st.w.kb) * (e.def.boss ? 0 : e.def.heavy ? .3 : 1) * (e.elite ? .5 : 1); e.kx = Math.cos(ang) * kb; e.ky = Math.sin(ang) * kb;
    if (!e.def.heavy && !e.def.boss && !e.elite) e.stag = .16; burst(e.x, e.y - 8, crit ? 9 : 5, crit ? '#ffd24a' : '#ffffff', 80, 1);
    SND.play(crit ? 'crit' : 'hit'); G.stop = Math.max(G.stop, crit ? .075 : .04); shake(crit ? 3 : 1.2);
  }
  if (st.leech && !o.skill && p.sip > 0) { const h = Math.min(d * st.leech, p.sip); p.sip -= h; S.hp = Math.min(st.maxhp, S.hp + h); }
  if (e.hp <= 0) { kill(e); JOB.kill(o); } return true;
}
function hitProp(e) {
  if (e.type === 'brazier') { if (!e.lit) { e.lit = true; SND.play('ember'); burst(e.x, e.y - 14, 16, '#ffb04a', 70, 1); if (G.snuff > 0) { G.snuff = 0; UI.toast('불이 다시 붙었다'); } return true; } return false; }
  e.hp = 0; SND.play(e.type === 'pot' ? 'pot' : 'kill', { x: e.x, y: e.y });
  if (e.type === 'pot') { burst(e.x, e.y - 5, 10, '#b8805c', 60); drop('oil', e.x, e.y, 12); if (Math.random() < .5) drop('coin', e.x, e.y, randi(1, 3)); if (Math.random() < .1) drop('heart', e.x, e.y, 15); }
  if (e.type === 'wall') { const m = G.map; G.ents.forEach(w => { if (w.type === 'wall') { w.hp = 0; m.solid[w.cy * m.w + w.cx] = 0; burst(w.x, w.y - 6, 12, '#9a94b8', 70); } }); S.broken[m.id] = 1; shake(4); UI.toast('숨은 길이 드러났다'); }
  return true;
}
function kill(e) {
  const d = e.def, st = G.p.st, k = e.elite ? 3 : 1; e.hp = 0; SND.play('kill'); burst(e.x, e.y - 8, d.boss ? 90 : 16, '#6a5c98', d.boss ? 140 : 75); burst(e.x, e.y - 8, d.boss ? 60 : 6, '#ffcf7a', 60, 1);
  S.kills++; const q = S.quests.hunt; if (q && !e.small) { q.n++; const H = HUNTS[q.lv || 0]; if (H && q.n === H[0]) UI.toast('화로를 위하여: 쇠돌에게 돌아가자'); }
  const sm = e.small ? .25 : 1; GAME.addXp(Math.max(1, Math.round(d.xp * k * e.xpk * sm * (e.wanted ? 3 : 1)))); let g = Math.round(randi(d.gold[0], d.gold[1]) * k * st.gold * e.gk * sm) + (e.loot || 0); while (g > 0) { const v = Math.min(g, Math.max(4, Math.ceil(g / 8))); drop('coin', e.x, e.y, v); g -= v; }
  const oils = Math.random() < .7 * st.oilDrop || e.elite ? 1 + (st.oilDrop > 1.6) : 0; for (let i = 0; i < oils; i++) drop('oil', e.x, e.y, 10);
  if (Math.random() < .09 || e.elite) drop('heart', e.x, e.y, 18); if (e.elite) drop('shard', e.x, e.y, night('fierce') ? 2 : 1);
  BOOK.kill(e); if (!e.small && !(G.run && G.run.kind === 'dream')) maybeGear(e);
  if (e.mod === 'split' && e.elite && !e.small) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, x = e.x + Math.cos(a) * 16, y = e.y + Math.sin(a) * 16, o = makeEnemy(e.type, solidAt(x, y) ? e.x : x, solidAt(x, y) ? e.y : y); o.small = 1; o.summon = 1; o.hp = o.max = o.max * .4; o.r *= .75; o.awake = true; G.ents.push(o); }
  if (e.type === 'bomber' && !e.small) G.haz.push({ k: 'circle', x: e.x, y: e.y, r: 26, t: .7, T: .7, dmg: e.dmg, fx: 'boom', c2: '#ffb04a' });
  if (e.wanted) { S.wanted.hit = e.wanted; UI.banner(e.name, '현상수배를 끝냈다 · 마을의 가람에게 돌아가자'); GAME.save(); }
  if (st.reap) S.hp = Math.min(st.maxhp, S.hp + st.reap); if (st.w.tr === 'rush') G.p.rush = 4;
  if (d.boss) { if (night('deep')) dropGear(e.x + 18, e.y + 30, 'boss'); shake(10); G.stop = .25; GAME.bossEnd(e); }
}
function hurt(dmg, x, y, o = {}) {
  const p = G.p; if (G.mode !== 'play') return false; if (p.ward && JOB.block(o.soft)) return false;
  if (p.inv > 0) { if (p.dashT > 0 && !p.perf && !o.soft) { p.perf = true; p.focus = 2.2; G.slow = .55; SND.play('perfect'); num(p.x, p.y - 26, '!!', '#9adfff'); burst(p.x, p.y - 8, 14, '#9adfff', 90, 1); if (!S.flags.perf) { S.flags.perf = 1; UI.toast('완벽 회피! 다음 공격이 두 배로 들어간다'); } if (p.st.guard) S.hp = Math.min(p.st.maxhp, S.hp + p.st.maxhp * p.st.guard); } return false; }
  let d = dmg * p.st.def * rand(.92, 1.08); if (S.oil <= 0) d *= 1.4; d = Math.max(1, Math.round(d)); S.hp -= d; if (BOOK.fight) BOOK.fight.hit++; p.inv = o.soft ? .35 : .75; p.hurtT = .25;
  const a = Math.atan2(p.y - y, p.x - x); if (!o.soft) { p.vx = Math.cos(a) * 150; p.vy = Math.sin(a) * 150; G.stop = Math.max(G.stop, .06); }
  shake(o.soft ? 2 : 5); SND.play('hurt'); num(p.x, p.y - 22, '-' + d, '#ff6a6a'); burst(p.x, p.y - 8, 8, '#ff6a6a', 70); UI.hurt(); if (S.hp <= 0) GAME.die(); return true;
}

// ── 플레이어 ──
function aim() {
  const p = G.p; if (K.useMouse) return Math.atan2(K.mouse.y + G.cam.y - (p.y - 7), K.mouse.x + G.cam.x - p.x);
  let best = null, bd = 78; for (const e of G.ents) { if (e.hp <= 0 || e.gone || e.type === 'pot' || (e.type === 'brazier' && e.lit)) continue; const d = hyp(e.x - p.x, e.y - p.y), a = Math.atan2(e.y - p.y, e.x - p.x); if (d < bd && Math.abs(angDiff(a, p.face)) < 1.25) { bd = d; best = a; } }
  return best ?? p.face;
}
function setFace(p, a) { p.face = a; const c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) > Math.abs(s) * .9) { p.dir = 'side'; p.flip = c < 0; } else p.dir = s > 0 ? 'down' : 'up'; }
function updPlayer(dt) {
  const p = G.p, st = p.st; p.sip = Math.min(st.maxhp * .03, (p.sip || 0) + st.maxhp * .02 * dt); // 흡혈은 1초에 최대 체력의 2%까지
  for (const k of ['atkT', 'atkCd', 'dashCd', 'inv', 'skillCd', 'hurtT', 'focus', 'comboT', 'buf', 'lampT', 'slowT', 'tw', 'techCd', 'rush', 'jobCd', 'blkT', 'wind', 'blaze', 'soulT']) if (p[k] > 0) p[k] -= dt;
  JOB.tick(p, st, dt);
  let mx = held('right') - held('left'), my = held('down') - held('up'); const l = hyp(mx, my); if (l) { mx /= l; my /= l; }
  if (hit('attack') || held('attack') && p.atkCd <= 0) p.buf = .18;
  if (p.dashT > 0) {
    p.dashT -= dt; mv(p, Math.cos(p.dashA) * 285 * dt, Math.sin(p.dashA) * 285 * dt);
    if ((p.gh = (p.gh || 0) - dt) <= 0) { p.gh = .035; G.fx.push({ k: 'ghost', x: p.x, y: p.y, dir: p.dir, flip: p.flip, f: p.walk * 8 & 3, t: 0, max: .25 }); if (st.trail) G.haz.push({ k: 'fire', me: 1, x: p.x, y: p.y, r: 11, t: 1.3, tick: 0, m: .22 * st.trail }); }
  } else {
    const fl = tileAt(p.x, p.y) === 3 && !st.boots && G.map.T.sp ? G.map.T.sp.k : '', sp = st.spd * (p.atkT > 0 ? .38 : 1) * (p.lampT > 0 ? 0 : 1) * (fl === 'slow' ? .62 : 1) * (p.slowT > 0 ? .5 : 1) * (p.ward ? .5 : 1), ik = fl === 'ice' ? 1 - Math.exp(-2.6 * dt) : 1;
    p.ix = lerp(p.ix, mx * sp, ik); p.iy = lerp(p.iy, my * sp, ik); if (hyp(p.ix, p.iy) > 4) walkSlide(p, p.ix * dt, p.iy * dt);
    if (fl === 'hot' && (p.hotT = (p.hotT || 0) + dt) > .55) { p.hotT = 0; hurt(5 * TIER.dmg(G.tier), p.x, p.y, { soft: 1 }); }
    if (l) { p.walk += dt * sp / 92; if (p.atkT <= 0) setFace(p, Math.atan2(my, mx)); } else p.walk = 0;
    if (hit('dash') && p.dashCd <= 0) { p.dashT = .2; p.inv = Math.max(p.inv, .26); p.dashCd = st.dashCd; p.dashA = l ? Math.atan2(my, mx) : p.face; p.perf = false; p.atkT = 0; p.tw = .5; if (st.dancer) p.wind = 2.2; SND.play('dash'); burst(p.x, p.y, 6, '#8a84a8', 40); }
  }
  if (G.gust && G.gust.w <= 0) mv(p, Math.cos(G.gust.a) * 44 * dt, Math.sin(G.gust.a) * 44 * dt);
  mv(p, p.vx * dt, p.vy * dt); p.vx *= Math.exp(-9 * dt); p.vy *= Math.exp(-9 * dt);
  if (p.buf > 0 && p.atkCd <= 0 && p.dashT <= 0 && !p.ward) { if (p.tw > 0 && !(p.techCd > 0)) useTech(p, st); else attack(p, st); }
  if (hit('skill') && p.skillCd <= 0 && p.dashT <= 0 && !p.ward) skill(p, st);
  if (hit('job') && p.dashT <= 0) JOB.use(p);
  if (hit('swap') && S.flames.length > 1) { S.flame = (S.flame + 1) % S.flames.length; SND.play('ui'); }
  ['f1', 'f2', 'f3', 'f4', 'f5', 'f6'].forEach((k, i) => { if (hit(k) && S.flames[i]) { S.flame = i; SND.play('ui'); } });
  if (hit('potion')) useItem('pot'); if (hit('flask')) useItem('flask');
  // 기름
  G.safe = G.map.id === 'hub' || G.map.lamps.some(L => S.lamps[L.id] && hyp(L.x - p.x, L.y - p.y) < 74) || G.map.candles.some(L => L.on && hyp(L.x - p.x, L.y - p.y) < 56);
  const was = S.oil; if (G.safe) S.oil = Math.min(st.maxoil, S.oil + 9 * dt); else if (!(G.boss && G.boss.on)) S.oil = Math.max(0, S.oil - st.drain * dt); else S.oil = Math.min(st.maxoil, S.oil + 1.2 * dt);
  if (was > 25 && S.oil <= 25) UI.toast('기름이 얼마 남지 않았다'); if (was > 0 && S.oil <= 0) UI.toast('등불이 꺼졌다. 어둠 속에서는 약해진다');
}
function useItem(k) {
  const p = G.p, st = p.st, name = k === 'pot' ? '회복약' : '기름병', full = k === 'pot' ? S.hp >= st.maxhp : S.oil >= st.maxoil;
  if (!S[k] || full) { SND.play('no'); UI.toast(!S[k] ? name + '이 없다' : k === 'pot' ? '체력이 가득하다' : '기름이 가득하다'); return false; }
  S[k]--; if (k === 'pot' && BOOK.fight) BOOK.fight.pot++; SND.play(k === 'pot' ? 'drink' : 'pour'); burst(p.x, p.y - 8, 14, k === 'pot' ? '#7aff9a' : '#ffb04a', 50, 1);
  if (k === 'pot') { const h = Math.round(st.maxhp * healPct()); S.hp = Math.min(st.maxhp, S.hp + h); num(p.x, p.y - 22, '+' + h, '#7aff9a'); } else S.oil = Math.min(st.maxoil, S.oil + 70);
  return true;
}
function attack(p, st) {
  const a = aim(), w = st.w; p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0; const fin = p.combo === 2; p.buf = 0; p.atkCd = w.cd * (fin ? 1.35 : 1) / (p.rush > 0 ? 1.3 : 1); p.atkT = Math.min(.22, w.cd * .7); p.comboT = w.cd + .38; setFace(p, a);
  p.vx += Math.cos(a) * (fin ? 110 : 60); p.vy += Math.sin(a) * (fin ? 110 : 60);
  const r = w.range * (fin ? 1.2 : 1), arc = w.arc * (fin ? 1.2 : 1), x = p.x, y = p.y - 6; p.swing = { a, arc, side: p.combo & 1 ? -1 : 1 };
  G.fx.push({ k: 'slash', a, arc, r, t: 0, max: fin ? .2 : .15, c: p.focus > 0 ? '#9adfff' : w.col, side: p.swing.side, fin }); SND.play(fin ? 'swing3' : 'swing');
  const got = []; for (const e of G.ents) { if (e.hp <= 0) continue; const dx = e.x - x, dy = e.y - 5 - y, d = hyp(dx, dy), er = e.r; if (d < r + er && (d < er + 8 || Math.abs(angDiff(Math.atan2(dy, dx), a)) < arc / 2 + er / Math.max(d, 1) * .8)) if (hitEnemy(e, fin ? (st.drum ? 2.1 : 1.5) : 1, Math.atan2(dy, dx), { kb: w.kb * (fin ? 1.7 : 1), crit: p.sure > 0 }) && fin && !e.prop) got.push(e); } if (fin) traitFin(w.tr, got, a); if (p.sure > 0) p.sure--;
  let cut = 0; G.shots = G.shots.filter(s => { if (s.me || s.hard) return true; const dx = s.x - x, dy = s.y - y, d = hyp(dx, dy); if (d < r + 6 && Math.abs(angDiff(Math.atan2(dy, dx), a)) < arc / 2 + .25) { cut++; burst(s.x, s.y, 6, '#fff0c0', 60, 1); if (st.mirror) { const v = hyp(s.vx, s.vy) * 1.5 + 60; Object.assign(s, { me: 1, ret: 1, orb: null, turn: 0, home: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.2 }); return true; } return false; } return true; });
  if (cut) { SND.play('block'); S.oil = Math.min(st.maxoil, S.oil + cut * 2); }
  if (fin && st.burst) blast(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 24 + st.burst * 6, .55 * st.burst);
}
function blast(x, y, r, mult, col = '255,170,80') { G.fx.push({ k: 'boom', x, y, r, t: 0, max: .32, c: col }); burst(x, y, 16, '#ffb04a', 100, 1); SND.play('boom'); shake(3); for (const e of G.ents) if (e.hp > 0 && hyp(e.x - x, e.y - 5 - y) < r + e.r) hitEnemy(e, mult, Math.atan2(e.y - y, e.x - x), { skill: 1, kb: 120 }); }
// free: 불 지피기로 거듭 나가는 불꽃의 이름
function skill(p, st, free) {
  const id = free || S.flames[S.flame], f = FLAMES[id], cost = free ? 0 : f.cost * st.cost; if (S.oil < cost) { SND.play('no'); UI.toast('기름이 모자라다'); return; }
  S.oil -= cost; if (!free) { p.skillCd = f.cd; const n = p.dbl || 0; p.dbl = 0; for (let i = 1; i < n; i++) after(i * .3, () => { if (G.p === p && G.mode === 'play') skill(p, p.st, id); }); } const a = aim(); setFace(p, a); p.atkT = .15; SND.play(id);
  if (id === 'ember') G.shots.push({ me: 1, k: 'ember', x: p.x + Math.cos(a) * 10, y: p.y - 6 + Math.sin(a) * 10, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 5, life: .8, c: '#ffb04a' });
  if (id === 'vine') {
    let d = 46; if (K.useMouse) d = clamp(hyp(K.mouse.x + G.cam.x - p.x, K.mouse.y + G.cam.y - p.y), 20, 100); const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    G.fx.push({ k: 'vine', x, y, r: 44, t: 0, max: 2.5 }); for (const e of G.ents) if (e.hp > 0 && hyp(e.x - x, e.y - y) < 44 + e.r) { if (!e.prop) { e.root = e.def.boss ? 1.2 : 2.5; e.burn = 2.5; e.burnT = .5; } hitEnemy(e, .9, a, { skill: 1, kb: 0 }); }
  }
  const far = () => { let d = 60; if (K.useMouse) d = clamp(hyp(K.mouse.x + G.cam.x - p.x, K.mouse.y + G.cam.y - p.y), 20, 130); else { const e = G.ents.filter(e => !e.prop && e.hp > 0 && !e.gone && Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), a)) < .5).map(e => hyp(e.x - p.x, e.y - p.y)).sort((x, y) => x - y)[0]; if (e) d = Math.min(e, 130); } return [p.x + Math.cos(a) * d, p.y + Math.sin(a) * d]; };
  if (id === 'meteor') { const [x, y] = far(); for (let i = 0; i < 5; i++) { const b = i * 1.26, q = i ? 20 : 0, X = x + Math.cos(b) * q, Y = y + Math.sin(b) * q; G.fx.push({ k: 'fall', x: X, y: Y, t: -i * .11, max: .4 }); after(.4 + i * .11, () => blast(X, Y, 26, 1.3)); } }
  if (id === 'beam') { const len = 230; G.fx.push({ k: 'beam', x: p.x, y: p.y - 6, a, len, w: 20, t: 0, max: .4, c: '255,240,180' }); shake(3); for (const e of G.ents) { const dx = e.x - p.x, dy = e.y - 5 - p.y, al = dx * Math.cos(a) + dy * Math.sin(a), pe = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (e.hp > 0 && al > 0 && al < len && pe < 10 + e.r) hitEnemy(e, 2.6, a, { skill: 1, kb: 90 }); } }
  if (id === 'echo') for (let i = 0; i < 3; i++) after(.01 + i * .32, () => { const r = 46 + i * 18; G.fx.push({ k: 'wave', x: p.x, y: p.y - 4, r, t: 0, max: .4 }); SND.play('perfect'); G.shots = G.shots.filter(s => s.me || s.hard || hyp(s.x - p.x, s.y - p.y) > r + 10); for (const e of G.ents) if (e.hp > 0 && hyp(e.x - p.x, e.y - p.y) < r + e.r) hitEnemy(e, 1, Math.atan2(e.y - p.y, e.x - p.x), { skill: 1, kb: 150 }); });
  if (id === 'frost') { G.fx.push({ k: 'frost', x: p.x, y: p.y - 4, r: 66, t: 0, max: .45 }); for (const e of G.ents) if (e.hp > 0 && hyp(e.x - p.x, e.y - p.y) < 66 + e.r) { if (!e.prop) e.freeze = e.def.boss ? .9 : 2.4; hitEnemy(e, 1.5, Math.atan2(e.y - p.y, e.x - p.x), { skill: 1, kb: 60 }); } G.shots = G.shots.filter(s => s.me || hyp(s.x - p.x, s.y - p.y) > 66); }
}

// ── 세계 갱신 ──
const npcOn = n => n.rescue ? !S.saved[n.id] : !NPCS[n.id].show || !!NPCS[n.id].show();
const npcMark = n => { const N = NPCS[n.id]; return n.rescue || !!(N.mark && N.mark()) || !!(N.at && !S.flags['hi_' + n.id]); };
function updWorld(dt) {
  const p = G.p, m = G.map;
  G.shots = G.shots.filter(s => {
    if (s.turn) { const a = Math.atan2(s.vy, s.vx) + s.turn * dt, v = hyp(s.vx, s.vy); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; }
    if (s.home > 0) { s.home -= dt; const v = hyp(s.vx, s.vy), c0 = Math.atan2(s.vy, s.vx), a = c0 + clamp(angDiff(Math.atan2(p.y - 6 - s.y, p.x - s.x), c0), -1.8 * dt, 1.8 * dt); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; }
    if (s.orb) { const o = s.orb; o.t -= dt; o.a += o.w * dt; o.r = Math.min(o.R, o.r + 60 * dt); s.x = o.e.x + Math.cos(o.a) * o.r; s.y = o.e.y - 10 + Math.sin(o.a) * o.r * .85; if (o.e.hp <= 0) s.life = 0; else if (o.t <= 0) { const a = Math.atan2(p.y - 6 - s.y, p.x - s.x); s.vx = Math.cos(a) * o.sp; s.vy = Math.sin(a) * o.sp; s.orb = null; s.life = 2.2; } }
    else { if (G.gust && G.gust.w <= 0) { s.vx += Math.cos(G.gust.a) * 70 * dt; s.vy += Math.sin(G.gust.a) * 70 * dt; } s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    let dead = s.life <= 0 || (!s.orb && solidAt(s.x, s.y + 4, true));
    if (s.soul && s.to.hp > 0 && !s.to.gone) { const c0 = Math.atan2(s.vy, s.vx), a = c0 + clamp(angDiff(Math.atan2(s.to.y - 6 - s.y, s.to.x - s.x), c0), -7 * dt, 7 * dt); s.vx = Math.cos(a) * 210; s.vy = Math.sin(a) * 210; }
    if (s.ret) { for (const e of G.ents) if (!dead && !e.prop && e.hp > 0 && !e.gone && hyp(e.x - s.x, e.y - 6 - s.y) < e.r + s.r + 3) { dead = true; hitEnemy(e, s.m || .9, Math.atan2(s.vy, s.vx), { skill: 1, kb: 40, dot: s.soul }); } return !dead; }
    if (s.me) { for (const e of G.ents) if (!dead && e.hp > 0 && !e.gone && !(e.type === 'brazier' && e.lit) && hyp(e.x - s.x, e.y - 6 - s.y) < e.r + s.r + 2) dead = true; if (dead) blast(s.x, s.y, 30, 1.8); if (Math.random() < .6) G.parts.push({ x: s.x, y: s.y, vx: rand(-15, 15), vy: rand(-25, 5), t: 0, max: .4, c: pick(['#ffb04a', '#ff7a3a', '#ffe0a0']), glow: 1, s: 1 }); }
    else if (hyp(p.x - s.x, p.y - 6 - s.y) < s.r + 5) { if (hurt(s.dmg, s.x - s.vx, s.y - s.vy) || p.inv <= 0) dead = true; }
    if (dead && !s.me) burst(s.x, s.y, 3, s.c, 30, 1); return !dead;
  });
  G.haz = G.haz.filter(h => {
    if (h.k === 'circle' || h.k === 'line') {
      if ((h.t -= dt) > 0) return true; let inn;
      if (h.k === 'circle') { inn = hyp(p.x - h.x, (p.y - h.y) * 1.25) < h.r + 3; burst(h.x, h.y - 4, 12, h.c2 || '#d8c49a', 80); G.fx.push({ k: h.fx || 'spike', x: h.x, y: h.y, r: h.r, t: 0, max: .35, c: '255,120,90' }); }
      else { const dx = p.x - h.x, dy = p.y - h.y, al = dx * Math.cos(h.a) + dy * Math.sin(h.a), pe = Math.abs(-dx * Math.sin(h.a) + dy * Math.cos(h.a)); inn = al > -4 && al < h.len && pe < h.w / 2 + 3; G.fx.push({ k: 'beam', x: h.x, y: h.y, a: h.a, len: h.len, w: h.w, t: 0, max: .3, c: h.c }); }
      if (!h.q) { SND.play('boom'); shake(2.5); } if (inn && hurt(h.dmg, h.x, h.y) && h.slow) p.slowT = h.slow; if (h.after) h.after(h); return false;
    }
    if (h.k === 'ring') { h.r += h.sp * dt; const d = hyp(p.x - h.x, (p.y - h.y) * 1.15); if (!h.done && Math.abs(d - h.r) < 6) { if (p.inv <= 0) h.done = true; if (hurt(h.dmg, h.x, h.y)) h.done = true; } return h.r < h.max; }
    if (h.k === 'spin') { if (h.w0 > 0) { h.w0 -= dt; return true; } h.t -= dt; h.a += h.av * dt; if (h.e.hp <= 0) return false; h.x = h.e.x; h.y = h.e.y - 4; for (let i = 0; i < h.n; i++) { const a = h.a + i / h.n * TAU, dx = p.x - h.x, dy = p.y - h.y, al = dx * Math.cos(a) + dy * Math.sin(a), pe = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (al > 6 && al < h.len && pe < h.w / 2 + 2) hurt(h.dmg, h.x, h.y); } return h.t > 0; }
    if (h.k === 'pool') { h.t -= dt; h.age = (h.age || 0) + dt; if (h.age > .7 && hyp(p.x - h.x, (p.y - h.y) * 1.3) < h.r) hurt(h.dmg, h.x, h.y, { soft: 1 }); return h.t > 0; }
    if (h.k === 'cut') return updCut(h, dt);
    if (h.k === 'fire') { h.t -= dt; if ((h.tick -= dt) <= 0) { h.tick = .3; for (const e of G.ents) if (!e.prop && e.hp > 0 && hyp(e.x - h.x, e.y - h.y) < h.r + e.r) hitEnemy(e, h.m, 0, { skill: 1, dot: 1 }); } return h.t > 0; }
    return false;
  });
  G.drops = G.drops.filter(d => {
    d.t += dt; d.vz -= 260 * dt; d.z += d.vz * dt; if (d.z < 0) { d.z = 0; d.vz *= -.4; } const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt; if (!solidAt(nx, ny)) { d.x = nx; d.y = ny; } d.vx *= Math.exp(-4 * dt); d.vy *= Math.exp(-4 * dt);
    const L = hyp(p.x - d.x, p.y - 4 - d.y);
    if (d.k === 'gear') { if (d.t > .5 && L < 17) { if (takeGear(d.v)) return false; if (!d.full) { d.full = 1; SND.play('no'); UI.toast('가방이 가득 찼다. I를 눌러 안 쓰는 장비를 녹이자'); } } else if (L > 30) d.full = 0; return true; }
    if (d.t > .35 && L < 52) { const v = 190 * dt / Math.max(L, 1); d.x += (p.x - d.x) * v; d.y += (p.y - 4 - d.y) * v; }
    if (d.t > .3 && L < 10) { if (d.k === 'coin') { S.gold += d.v; SND.play('coin'); } if (d.k === 'oil') { S.oil = Math.min(p.st.maxoil, S.oil + d.v); SND.play('drop'); } if (d.k === 'heart') { S.hp = Math.min(p.st.maxhp, S.hp + d.v); num(p.x, p.y - 22, '+' + d.v, '#7aff9a'); SND.play('get'); } if (d.k === 'shard') { S.shard += d.v; SND.play('shard'); UI.toast(ic('shard') + '별조각을 얻었다'); } return false; }
    return d.t < 40;
  });
  G.ents = G.ents.filter(e => e.hp > 0);
  // 지도 밝히기
  const cx = p.x >> 4, cy = p.y >> 4; for (let y = -7; y <= 7; y++) for (let x = -9; x <= 9; x++) if (x * x * .6 + y * y < 49) { const X = cx + x, Y = cy + y; if (X >= 0 && Y >= 0 && X < m.w && Y < m.h) m.seen[Y * m.w + X] = 1; }
  VIG.tick(dt); DELVE.tick(dt); ROOM.tick(dt); if (G.mode !== 'play') return; GAME.callGuards(dt); EVENT.tick(dt);
  // 상호작용
  let best = null, bd = 25; const c = (x, y, o) => { const d = hyp(x - p.x, y - p.y); if (d < (o.rad || bd) && d < bd + (o.rad ? 20 : 0)) { bd = Math.min(bd, d); best = Object.assign(o, { x, y }); } };
  if (!G.vig) m.lamps.forEach(l => c(l.x, l.y, { txt: S.lamps[l.id] ? '쉬기' : '등 켜기', h: 40, f: () => S.lamps[l.id] ? UI.openLamp(l) : VIG.start(l) }));
  EVENT.near(c); ROOM.near(c); m.chests.forEach(x => { if (!S.chests[x.id]) c(x.x, x.y, { txt: '열기', h: 18, f: () => GAME.openChest(x) }); });
  m.notes.forEach(n => { if (!S.pages[n.id]) c(n.x, n.y, { txt: '읽기', h: 14, f: () => { S.pages[n.id] = 1; SND.play('page'); GAME.save(); UI.note(PAGES[n.id]); } }); });
  m.npcs.forEach(n => {
    if (!npcOn(n)) return; const N = NPCS[n.id];
    c(n.x, n.y, { txt: n.rescue ? '다가가기' : '말 걸기', h: 24, f: () => {
      n.dir = Math.abs(p.x - n.x) > Math.abs(p.y - n.y) ? 'side' : p.y > n.y ? 'down' : 'up'; n.flip = p.x < n.x;
      if (n.rescue) return UI.dialog(N.name, N.saved, () => { S.saved[n.id] = 1; SND.play('quest'); burst(n.x, n.y - 10, 30, '#ffe9a0', 60, 1); UI.banner(N.name, `${N.role} · 마을로 돌아갔다`); S.shard += 2; GAME.addXp(Math.round(60 * TIER.xp(G.tier))); GAME.save(); }, n.id);
      const t = N.talk(); S.flags['hi_' + n.id] = 1; UI.dialog(N.name, t.lines, t.done, n.id);
    } });
  });
  for (const w of m.ways) {
    if (w.show && !w.show()) continue; const run = G.run;
    if (w.deep) c(w.x, w.y, { txt: `${REG[regOf(w.to)].deep}로 내려가기`, h: 30, f: () => GAME.travel(w.to) });
    if (w.back) c(w.x, w.y, { rad: 34, txt: `${REG[w.to].name}${eul(REG[w.to].name, '으로', '로')} 올라가기`, h: 40, f: () => GAME.travel(w.to, w.at) });
    if (w.cave) c(w.x, w.y, { txt: S.caves[w.zone] ? '묻힌 굴 (보물을 찾았다)' : '묻힌 굴로 내려가기', h: 24, f: () => GAME.dive('cave', { zone: w.zone }) });
    if (w.well) c(w.x, w.y, { txt: '마른 우물', h: 34, f: () => GAME.openWell() });
    if (w.leave) c(w.x, w.y, { rad: 32, txt: '밖으로 나가기', h: 40, f: () => UI.ask('밖으로 나갈까? 다음에는 처음부터 다시 내려와야 한다.', [['계속 내려간다', () => { }], ['나간다', () => GAME.surface()]]) });
    if (w.down && run && run.kind !== 'dream') { const boss = m.D.boss, last = run.kind === 'deep' && run.n >= 30; if (!boss || G.bossEnt && G.bossEnt.hp <= 0) c(w.x, w.y, { txt: last ? '빛을 따라 올라가기' : '아래로 내려가기', h: 26, f: () => { const shut = DELVE.shut(); if (shut) { SND.play('no'); return UI.toast(shut); } if (last) GAME.surface(); else GAME.descend(); } }); }
    if (w.prize) c(w.x, w.y, G.prizeOpen ? { txt: '밖으로 돌아가기', h: 34, f: () => GAME.surface() } : { txt: m.foes() ? '잠긴 보물' : '보물 열기', h: 26, f: () => GAME.openPrize(w) });
  }
  m.candles.forEach(l => { if (!l.on) c(l.x, l.y, { txt: '촛불 켜기', h: 26, f: () => { l.on = true; SND.play('candle'); burst(l.x, l.y - 18, 26, '#ffd27a', 80, 1); const n = m.candles.filter(v => !v.on).length; S.oil = Math.min(p.st.maxoil, S.oil + 25); UI.toast(n ? `촛불을 켰다. 하나 더 남았다` : '두 촛불이 이어졌다. 내려가는 문이 열렸다'); if (!n) SND.play('gate'); } }); });
  if (m.cat && S.quests.cat && !S.quests.cat.found) c(m.cat.x, m.cat.y, { txt: '손 내밀기', h: 14, f: () => { S.quests.cat.found = 1; SND.play('cat'); UI.dialog('깜장이', ['냐아.', '고양이는 손등 냄새를 맡더니, 익숙한 듯 마을 쪽으로 걸어갔다.']); GAME.save(); } });
  if (m.great) c(m.great.x, m.great.y, { rad: 40, txt: '큰등 살피기', h: 12, f: () => GAME.great() });
  G.near = G.boss ? null : best; if (G.near && hit('use') && !G.fadeTo) G.near.f();
  // 출구
  if (!G.fadeTo && !G.boss) for (const e of m.exits) if (cx >= e.x && cx < e.x + e.w && cy >= e.y && cy < e.y + e.h) {
    if (m.id === 'hub' && !S.flags.met) { if (cx > 30) p.vx = -170; else if (cy < 10) p.vy = 170; else p.vx = 170; UI.toast('떠나기 전에 모란에게 인사하자'); } else if (e.road) GAME.roads(e.road); else GAME.travel(e.to, e.at);
  }
  // 보스 방
  const b = G.bossEnt; if (b && m.arena && !G.boss && !(S.bosses[m.id] && !m.D.dyn) && !m.gateClosed && b.hp > 0 && !G.fadeTo && nodeDist(m.arena.n, p.x / TS - .5, p.y / TS - .5) < -1) GAME.bossStart(b);
  // 싸우는 중에 문밖으로 나가게 되면 안으로 되돌린다. 문이 닫혀 있어 걸어서는 못 들어온다
  if (G.boss && m.gateClosed && nodeDist(m.arena.n, p.x / TS - .5, p.y / TS - .5) > 3) { const n = m.arena.n; GAME.poof(p.x, p.y); p.x = m.arena.x; p.y = m.arena.y + (n[3] || n[2]) * .6 * TS; p.vx = p.vy = p.ix = p.iy = 0; p.inv = Math.max(p.inv, .8); GAME.poof(p.x, p.y); }
  if (G.lvT > 0) G.lvT -= dt; else if (S.pend > 0 && !G.boss && p.hurtT <= 0 && !G.fadeTo) UI.openLevel();
  // 날씨: 사막의 바람과 도시의 통금 종
  if (m.T.wx && !G.boss && G.mode === 'play') {
    const was = G.wx; G.wx = (G.wx + dt) % 26; const at = v => was < v && G.wx >= v;
    if (m.T.wx === 'gust') { if (at(14)) { G.gust = { a: rand(TAU), w: 2, t: 6 }; SND.play('wind'); } }
    if (m.T.wx === 'bell') { if (at(14)) { SND.play('toll'); UI.toast('통금 종이 울린다. 그림자들이 빨라졌다'); G.toll = 8; } }
  }
  if (G.toll > 0) G.toll -= dt; if (G.gust) { if (G.gust.w > 0) G.gust.w -= dt; else if ((G.gust.t -= dt) <= 0) G.gust = null; }
}
function updFx(dt) {
  for (const l of ['parts', 'nums', 'fx']) { const a = G[l]; for (const q of a) { q.t += dt; if (l === 'parts') { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .96; q.vy *= .96; } } G[l] = a.filter(q => q.t < (q.max || .7)); }
  G.shake = Math.max(0, G.shake - dt * 22);
}
function updCam(dt) { const p = G.p, c = G.cam, k = 1 - Math.exp(-7 * dt); let tx = p.x - G.W / 2 + Math.cos(p.face) * 14, ty = p.y - 10 - G.H / 2 + Math.sin(p.face) * 10; if (G.boss) { tx = lerp(tx, G.boss.x - G.W / 2, .25); ty = lerp(ty, G.boss.y - G.H / 2, .25); } c.x = lerp(c.x, tx, k); c.y = lerp(c.y, ty, k); GAME.clampCam(); }
function update(dt) {
  G.t += dt; S.time += dt;
  if (G.fadeTo) { G.fade += dt * 3; if (G.fade >= 1) { const f = G.fadeTo; G.fadeTo = null; GAME.enter(f.zone, f.at); if (!f.at || Array.isArray(f.at)) { if (f.zone === 'hub') S.at = { zone: 'hub', lamp: null }; GAME.save(); if (f.zone === 'hub') SAFE.mirror(); } UI.zoneTitle(f.zone); const n = seeds(); if (f.zone === 'hub' && ACTS[n] && !S.flags['act' + n]) { S.flags['act' + n] = 1; UI.story(ACTS[n], () => GAME.save()); } } updFx(dt); return; }
  if (G.fade > 0) G.fade = Math.max(0, G.fade - dt * 2);
  const due = G.timers.filter(q => (q.t -= dt) <= 0); G.timers = G.timers.filter(q => q.t > 0); due.forEach(q => q.f()); if (G.mode !== 'play') return;
  let w = dt; if (G.slow > 0) { G.slow -= dt; w = dt * .35; }
  updPlayer(G.slow > 0 ? dt * .75 : dt); if (G.mode !== 'play') return; updEnemies(w); if (G.mode !== 'play') return; updWorld(w); updFx(dt); updCam(dt); GUIDE.tick(dt);
}
