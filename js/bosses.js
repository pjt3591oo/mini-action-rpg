'use strict';
// 문지기와 보스. 공용 기술 묶음(MOVE)을 보스마다 다르게 짜서 쓴다
// 흐름: 쉬면서 움직임(idle) → 예비 동작(wind) → 박자마다 공격(beat) → 쉼
// 체력이 절반이 되면 2단계가 되어 기술 목록과 박자가 바뀐다
const HZ = (k, o) => G.haz.push(Object.assign({ k }, o));
const arenaR = () => { const n = G.map.arena.n; return [n[2] * TS, (n[3] || n[2]) * TS]; };
// pre 예비 동작, n 박자 수 [1단계, 2단계], gap 박자 간격, rest 끝난 뒤 쉬는 시간, f(e, i, o) 박자마다 하는 일
const MOVE = {
  fan: { pre: .5, n: [3, 4], gap: .5, rest: 1, f(e, i, o) { const a = e.a0(), n = o.k + (e.p2 ? 2 : 0); for (let j = 0; j < n; j++) shoot(e, a + (j - (n - 1) / 2) * (o.sp || .24) + (i & 1 ? .12 : 0), o.v || 138, { c: e.cf.c, k: e.cf.k }); SND.play('shoot'); } },
  ring: { pre: .55, n: [3, 4], gap: .55, rest: 1.1, f(e, i, o) { const n = (o.k || 11) + (e.p2 ? 3 : 0); for (let j = 0; j < n; j++) shoot(e, j / n * TAU + i * .17, o.v || 92, { c: e.cf.c, k: e.cf.k }); SND.play('shoot'); } },
  spiral: { pre: .5, n: [26, 36], gap: .085, rest: 1.4, f(e, i, o) { if (!i) e.a = e.a0(); e.a += o.turn || .37; const m = o.arms || 2; for (let j = 0; j < m; j++) shoot(e, e.a + j / m * TAU, o.v || 104, { c: e.cf.c, k: e.cf.k }); } },
  homing: { pre: .5, n: [3, 4], gap: .42, rest: 1.2, f(e, i, o) { for (const q of [-1, 1]) shoot(e, e.a0() + q * (1 + i * .25), o.v || 96, { c: e.cf.c, home: 2, life: 3.6, r: 4 }); SND.play('shoot'); } },
  orbit: { pre: .4, n: [1, 1], gap: 1.5, rest: .9, f(e, i, o) { const n = (o.k || 7) + (e.p2 ? 3 : 0); for (let j = 0; j < n; j++) shoot(e, 0, 0, { c: e.cf.c, k: e.cf.k, life: 9, orb: { e, a: j / n * TAU, r: 10, R: o.R || 46, w: 2.4, t: 1.5 + j * .16, sp: 170 } }); SND.play('echo'); } },
  // 한쪽 벽에서 밀려오는 줄. 빈 곳 하나로 지나간다
  wall: { pre: .6, n: [2, 3], gap: 1.15, rest: 1.2, f(e) { const A = G.map.arena, [W, H] = arenaR(), v = e.sd = -(e.sd || 1), hole = rand(-.6, .6) * H, n = Math.ceil(H * 2 / 15); for (let j = 0; j <= n; j++) { const q = -H + j * 15; if (Math.abs(q - hole) < (e.p2 ? 21 : 26)) continue; const y = A.y + q; let x = A.x - v * (W - 12); for (let k = 0; k < 8 && solidAt(x, y + 4, true); k++) x += v * 14; if (!solidAt(x, y + 4, true)) G.shots.push({ x, y: y - 4, vx: v * 92, vy: 0, r: 4, dmg: e.dmg, life: W * 2 / 92, c: e.cf.c, k: 'orb', hard: 1 }); } SND.play('warn'); } },
  rain: { pre: .35, n: [7, 11], gap: .27, rest: 1, f(e, i, o) { const p = G.p, A = G.map.arena, [W, H] = arenaR(); HZ('circle', { x: p.x, y: p.y, r: o.r || 18, t: .78, T: .78, dmg: e.dmg, fx: o.fx, c2: o.c2 }); if (e.p2 || i % 2) { const b = rand(TAU), q = rand(.2, .9); HZ('circle', { x: A.x + Math.cos(b) * W * q, y: A.y + Math.sin(b) * H * q, r: (o.r || 18) * 1.2, t: .8, T: .8, dmg: e.dmg, fx: o.fx, c2: o.c2, q: 1 }); } } },
  // 바둑판처럼 터진다. 첫 박자의 빈칸이 둘째 박자에 터진다
  mines: { pre: .4, n: [2, 4], gap: 1.05, rest: 1.2, f(e, i, o) { const A = G.map.arena, [W, H] = arenaR(), s = 40; for (let y = -Math.floor(H / s) * s; y <= H; y += s) for (let x = -Math.floor(W / s) * s; x <= W; x += s) { const q = Math.abs(Math.round(x / s) + Math.round(y / s)) % 2; if (q !== i % 2 || solidAt(A.x + x, A.y + y)) continue; HZ('circle', { x: A.x + x, y: A.y + y, r: 19, t: .95, T: .95, dmg: e.dmg, fx: o.fx, c2: o.c2, q: 1 }); } SND.play('warn'); after(.95, () => { SND.play('boom'); shake(4); }); } },
  rows: { pre: .35, n: [2, 4], gap: 1.1, rest: 1.1, f(e, i, o) { const A = G.map.arena, [W, H] = arenaR(), v = (e.p2 || o.v) && i % 2 === 0, off = i % 2 * 24, sp = v ? W : H; for (let q = -sp + off, j = 0; q <= sp; q += 48, j++) HZ('line', v ? { x: A.x + q, y: A.y - H - 8, a: Math.PI / 2, len: H * 2 + 16, w: 22, t: .98, T: .98, dmg: e.dmg, c: e.cf.h, q: j > 0 } : { x: A.x - W - 8, y: A.y + q, a: 0, len: W * 2 + 16, w: 22, t: .98, T: .98, dmg: e.dmg, c: e.cf.h, q: j > 0 }); SND.play('warn'); } },
  cross: { pre: .3, n: [3, 4], gap: .78, rest: 1.1, f(e, i, o) { const n = (o.k || 4) + (e.p2 ? 1 : 0); if (!i) e.a = e.a0(); for (let j = 0; j < n; j++) HZ('line', { x: e.x, y: e.y - 4, a: e.a + i * .4 + j / n * TAU, len: 175, w: 16, t: .78, T: .78, dmg: e.dmg, c: e.cf.h, q: j > 0 }); SND.play('warn'); } },
  // 겨눈 쪽으로 빠르게 한 줄씩
  lance: { pre: .3, n: [4, 6], gap: .42, rest: 1, f(e, i, o) { HZ('line', { x: e.x, y: e.y - 5, a: e.a0(), len: 210, w: o.w || 14, t: .56, T: .56, dmg: e.dmg, c: e.cf.h, slow: o.slow }); SND.play('warn'); } },
  wave: { pre: .6, n: [2, 3], gap: .72, rest: 1.1, f(e) { SND.play('bell'); shake(4); HZ('ring', { x: e.x, y: e.y, r: 8, sp: 128, max: 190, dmg: e.dmg }); } },
  // 도는 빛줄기
  spin: { pre: .4, n: [1, 1], gap: 3.6, rest: 1, f(e, i, o) { e.sd = -(e.sd || 1); HZ('spin', { e, x: e.x, y: e.y, a: e.a0() + Math.PI / (o.k || 2), av: e.sd * (e.p2 ? 1.15 : .92), n: (o.k || 2) + (e.p2 && o.k !== 1 ? 1 : 0), w: 15, len: 220, w0: .7, t: 2.9, dmg: e.dmg, c: e.cf.h }); SND.play('beam'); } },
  // 제 주위를 휘두른다. 멀어지면 된다
  whirl: { pre: .2, n: [2, 3], gap: .8, rest: .9, f(e, i, o) { HZ('circle', { x: e.x, y: e.y, r: (o.r || 56) + i * 8, t: .74, T: .74, dmg: e.dmg * 1.1, fx: 'puff' }); SND.play('warn'); } },
  pools: { pre: .35, n: [5, 8], gap: .24, rest: .7, f(e, i, o) { const p = G.p, A = G.map.arena, [W, H] = arenaR(); HZ('pool', { c: o.c, x: clamp(p.x + rand(-30, 30), A.x - W + 12, A.x + W - 12), y: clamp(p.y + rand(-26, 26), A.y - H + 12, A.y + H - 12), r: 20, t: 6.5, dmg: e.dmg * .5 }); } },
  summon: { pre: .6, n: [1, 1], gap: .4, rest: 1.3, can: e => G.ents.filter(o => !o.prop && o !== e).length < 2, f(e, i, o) { for (let j = 0; j < (e.p2 ? 3 : 2); j++) { const b = rand(TAU), x = e.x + Math.cos(b) * 50, y = e.y + Math.sin(b) * 44; if (solidAt(x, y)) continue; const q = makeEnemy(pick(o.of), x, y); q.awake = q.summon = 1; q.hp = q.max = q.max * .7; G.ents.push(q); burst(x, y, 14, e.cf.c, 60, 1); } } },
  // 모래바람으로 밀면서 쏜다
  gust: { pre: .5, n: [6, 9], gap: .5, rest: 1.2, f(e, i) { if (!i) { G.gust = { a: Math.atan2(G.p.y - e.y, G.p.x - e.x), w: .5, t: e.p2 ? 4 : 3 }; SND.play('wind'); } MOVE.fan.f(e, i, { k: 3, sp: .34, v: 96 }); } },
  // 몸으로 움직이는 기술
  charge: { pre: .52, n: [2, 3] },
  leap: { pre: .4, n: [1, 2] },
  dig: { pre: .4, n: [2, 3] },
};
// c 탄환 색, h 줄무늬 색, k 탄환 모양, walk 걸음, p1·p2 단계별 기술 [이름, 옵션]
// tele 기술 전에 자리를 옮길 확률, again 같은 기술이 메아리치는 시간, dark 불을 끄는 주기
const BOSS = {
  stag: { c: '#c8e08a', h: '200,220,120', k: 'seed', walk: 'chase', p1: [['charge', { n: 2, hit: 'fan' }], ['rain', {}], ['fan', { k: 5 }]], p2: [['charge', { n: 4, hit: 'ring' }], ['rain', {}], ['whirl', {}], ['ring', { k: 10 }]] },
  toad: { c: '#b8e070', h: '240,140,170', walk: 'still', p1: [['leap', { n: 2, rings: 1 }], ['lance', { w: 18 }], ['summon', { of: ['frog'] }], ['ring', { k: 10 }]], p2: [['leap', { n: 3, rings: 1 }], ['lance', { w: 18 }], ['pools', {}], ['ring', { k: 12 }], ['summon', { of: ['frog', 'wisp'] }]] },
  tome: { c: '#f4e8c8', h: '150,200,255', k: 'page', walk: 'float', p1: [['fan', { k: 5 }], ['orbit', { k: 7 }], ['rows', {}]], p2: [['fan', { k: 5 }], ['orbit', { k: 9 }], ['rows', {}], ['spiral', { arms: 2 }], ['summon', { of: ['book'] }]] },
  borer: { c: '#ffd08a', h: '255,180,110', walk: 'chase', p1: [['dig', { n: 2 }], ['charge', { n: 2, hit: 'rain' }], ['rain', {}]], p2: [['dig', { n: 4 }], ['charge', { n: 3, hit: 'ring' }], ['mines', {}], ['lance', {}]] },
  anchor: { c: '#9ae0d0', h: '122,200,190', walk: 'chase', p1: [['lance', { w: 18, slow: 1 }], ['whirl', { r: 60 }], ['wave', {}]], p2: [['lance', { w: 20, slow: 1 }], ['whirl', { r: 66 }], ['leap', { n: 2, rings: 1 }], ['cross', { k: 3 }], ['summon', { of: ['drown'] }]] },
  scorp: { c: '#c8ffff', h: '160,230,235', walk: 'strafe', p1: [['rain', { r: 16 }], ['fan', { k: 6 }], ['dig', { n: 1 }]], p2: [['rain', { r: 18 }], ['fan', { k: 7 }], ['dig', { n: 3 }], ['mines', {}], ['charge', { n: 3 }]] },
  bear: { c: '#e0f0ff', h: '190,220,255', walk: 'chase', p1: [['leap', { n: 2, rings: 1 }], ['charge', { n: 2 }], ['wave', {}]], p2: [['leap', { n: 3, rings: 2 }], ['charge', { n: 3, hit: 'ring' }], ['wave', {}], ['whirl', { r: 62 }], ['summon', { of: ['wolf'] }]] },
  janus: { c: '#e0c8ff', h: '224,200,255', walk: 'strafe', tele: .5, p1: [['cross', { k: 4 }], ['fan', { k: 5 }], ['charge', { n: 2 }]], p2: [['cross', { k: 4 }], ['ring', { k: 12 }], ['charge', { n: 4 }], ['orbit', { k: 8 }], ['lance', {}]] },
  nova: { c: '#ffc0f0', h: '255,170,230', walk: 'float', p1: [['spiral', { arms: 3, turn: .23 }], ['rain', { fx: 'boom', c2: '#ffc0f0' }], ['ring', { k: 13 }]], p2: [['spiral', { arms: 4, turn: .2 }], ['rain', { fx: 'boom', c2: '#ffc0f0' }], ['spin', { k: 2 }], ['homing', {}], ['orbit', { k: 10 }]] },
  ferry: { c: '#8affe0', h: '122,230,200', walk: 'float', p1: [['wall', {}], ['homing', {}], ['pools', {}], ['lance', { w: 18, slow: 1 }]], p2: [['wall', {}], ['homing', {}], ['rows', { v: 1 }], ['pools', {}], ['summon', { of: ['wisp', 'drown'] }], ['wave', {}]] },
  forem: { c: '#ffb04a', h: '255,150,80', k: 'ember', walk: 'chase', p1: [['leap', { n: 2, rings: 1 }], ['rain', { fx: 'boom', c2: '#ffb04a', r: 20 }], ['pools', { c: 'fire' }], ['fan', { k: 5 }]], p2: [['leap', { n: 3, rings: 1 }], ['rain', { fx: 'boom', c2: '#ffb04a', r: 21 }], ['spin', { k: 2 }], ['pools', { c: 'fire' }], ['mines', { fx: 'boom', c2: '#ffb04a' }], ['summon', { of: ['bomber', 'beetle'] }]] },
  light: { c: '#fff4c8', h: '255,240,180', walk: 'center', p1: [['spin', { k: 2 }], ['fan', { k: 5 }], ['rain', {}]], p2: [['spin', { k: 2 }], ['wall', {}], ['homing', {}], ['cross', { k: 5 }], ['summon', { of: ['crab', 'wisp'] }]] },
  sultan: { c: '#f0d088', h: '240,208,136', walk: 'float', tele: .4, p1: [['gust', {}], ['mines', {}], ['orbit', { k: 8 }], ['wall', {}]], p2: [['gust', {}], ['mines', {}], ['wall', {}], ['spiral', { arms: 3 }], ['summon', { of: ['vixen', 'worm'] }], ['rows', {}]] },
  echo: { c: '#c8e0ff', h: '200,224,255', walk: 'float', tele: .6, again: .55, p1: [['ring', { k: 9 }], ['cross', { k: 3 }], ['fan', { k: 4 }]], p2: [['ring', { k: 10 }], ['cross', { k: 4 }], ['lance', {}], ['wave', {}], ['rain', {}], ['orbit', { k: 6 }]] },
  king: { c: '#f0d890', h: '240,216,144', walk: 'strafe', p1: [['rows', {}], ['summon', { of: ['mask'] }], ['charge', { n: 3 }], ['orbit', { k: 8 }]], p2: [['rows', {}], ['charge', { n: 4, hit: 'ring' }], ['spin', { k: 2 }], ['wave', {}], ['wall', {}], ['summon', { of: ['mask', 'thief'] }], ['cross', { k: 4 }]] },
  night: { c: '#d8c8ff', h: '190,170,255', walk: 'float', tele: .45, dark: 16, p1: [['homing', {}], ['spiral', { arms: 3 }], ['rows', { v: 1 }], ['orbit', { k: 10 }], ['pools', {}]], p2: [['spiral', { arms: 4, turn: .21 }], ['mines', {}], ['spin', { k: 2 }], ['wall', {}], ['wave', {}], ['homing', {}], ['summon', { of: ['shade', 'mask'] }], ['rain', { r: 21 }]] },
};

function bossAI(e, d, a, dt) {
  const p = G.p, C = e.cf || (e.cf = BOSS[e.type]), p2 = e.hp < e.max * .5; e.a0 = () => Math.atan2(G.p.y - e.y, G.p.x - e.x);
  if (p2 && !e.p2) { e.p2 = 1; e.gone = false; phase(e); return; }
  if (e.def.fly && e.s !== 'leap') e.z = 7 + Math.sin(e.ph * 2) * 3;
  if (C.dark && e.p2 && G.snuff <= 0 && (e.sn = (e.sn ?? 2) - dt) <= 0) { e.sn = C.dark; G.snuff = 1; G.ents.forEach(o => { if (o.type === 'brazier') o.lit = false; }); SND.play('gate'); UI.toast('불이 꺼졌다. 화로를 쳐라'); }
  const mv0 = MOVE[e.mv], o = e.o || {}, rest = t => { st(e, 'idle', t * (e.p2 ? .82 : 1)); e.hot = 0; };
  const hitWall = () => {
    shake(5); SND.play('boom');
    if (o.hit === 'rain') for (let i = 0; i < 5; i++) HZ('circle', { x: p.x + rand(-60, 60), y: p.y + rand(-50, 50), r: 17, t: .8 + i * .08, T: .8 + i * .08, dmg: e.dmg, q: i }); else if (o.hit) MOVE[o.hit].f(e, 0, { k: 7 });
  };
  switch (e.s) {
    case 'wind':
      if (e.mv === 'charge' && e.t > .14) e.a = a; if (e.t > 0) return;
      if (e.mv === 'charge') return st(e, 'charge', .46);
      if (e.mv === 'leap') { e.fx = e.x; e.fy = e.y; e.tx = p.x; e.ty = p.y; HZ('circle', { x: p.x, y: p.y, r: 27, t: .6, T: .6, dmg: e.dmg, fx: 'puff', q: 1 }); return st(e, 'leap', .6); }
      if (e.mv === 'dig') { e.gone = true; burst(e.x, e.y, 24, '#a08060', 90); SND.play('gate'); return st(e, 'under', .9); }
      e.i = 0; return st(e, 'beat', 0);
    case 'beat': {
      if (e.t > 0) return; const i = e.i; mv0.f(e, i, o);
      if (C.again) { const x = e.x, y = e.y; after(C.again, () => { if (e.hp <= 0) return; const X = e.x, Y = e.y; e.x = x; e.y = y; G.fx.push({ k: 'wave', x, y: y - 8, r: 26, t: 0, max: .3 }); mv0.f(e, i + 1, o); e.x = X; e.y = Y; }); }
      if (++e.i >= e.n) rest(mv0.rest + (mv0.gap > 1 ? mv0.gap * .75 : .1)); else e.t = mv0.gap * (e.p2 ? .9 : 1); return;
    }
    case 'charge': e.hot = 1; ghost(e); if (!go(e, e.a, 270, dt) && e.t < .36) { hitWall(); e.t = 0; } if (e.t <= 0) { e.hot = 0; if (--e.n > 0) st(e, 'wind', e.p2 ? .34 : .44); else rest(1.1); } return;
    case 'leap': {
      const u = clamp(1 - e.t / .6, 0, 1); e.x = lerp(e.fx, e.tx, u); e.y = lerp(e.fy, e.ty, u); e.z = Math.sin(u * Math.PI) * 50;
      if (e.t <= 0) { e.z = 0; shake(7); SND.play('boom'); for (let i = 0; i < (o.rings || 0) + (e.p2 ? 1 : 0); i++) HZ('ring', { x: e.x, y: e.y, r: 8 - i * 46, sp: 130, max: 165, dmg: e.dmg * .9 }); if (--e.n > 0) st(e, 'wind', .42); else rest(1.2); } return;
    }
    case 'under': go(e, a, 150, dt); if (Math.random() < .5) burst(e.x, e.y, 2, '#a08060', 30); if (e.t <= 0 || d < 8) { HZ('circle', { x: e.x, y: e.y, r: 30, t: .62, T: .62, dmg: e.dmg * 1.1 }); SND.play('warn'); st(e, 'rise', .62); } return;
    case 'rise': if (e.t <= 0) { e.gone = false; burst(e.x, e.y, 30, '#a08060', 110); MOVE.ring.f(e, e.n, { k: 8 }); if (--e.n > 0) st(e, 'wind', .55); else rest(1.3); } return;
    default: {
      const sp = e.def.spd;
      if (C.walk === 'chase') { if (d > 34) go(e, a, sp, dt); } else if (C.walk === 'strafe') go(e, a + (d < 60 ? 2 : .9) * (e.ph % 5 > 2.5 ? 1 : -1), sp, dt); else if (C.walk === 'float') go(e, a + (d < 74 ? Math.PI : 1.45), sp, dt);
      else if (C.walk === 'center') { const A = G.map.arena; if (hyp(A.x - e.x, A.y - e.y) > 6) go(e, Math.atan2(A.y - e.y, A.x - e.x), sp, dt); }
      if (e.t > 0) return;
      if (C.tele && Math.random() < C.tele) { const A = G.map.arena, [W, H] = arenaR(); burst(e.x, e.y - 12, 20, C.c, 80, 1); for (let i = 0; i < 20; i++) { const b = rand(TAU), q = rand(.75), x = A.x + Math.cos(b) * W * q, y = A.y + Math.sin(b) * H * q; if (hyp(x - p.x, y - p.y) > 58 && !solidAt(x, y, true)) { e.x = x; e.y = y; break; } } burst(e.x, e.y - 12, 20, C.c, 80, 1); SND.play('dash'); }
      const L = C[e.p2 ? 'p2' : 'p1'].filter(([k]) => k !== e.mv && (!MOVE[k].can || MOVE[k].can(e))), [k, op] = pick(L); e.mv = k; e.o = op; e.a = a; e.n = op.n || MOVE[k].n[e.p2 ? 1 : 0]; SND.play('warn'); st(e, 'wind', MOVE[k].pre);
    }
  }
}
