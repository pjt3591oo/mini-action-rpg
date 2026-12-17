'use strict';
// 적과 보스의 행동. 강한 공격은 모두 예고(wind, haz)를 거친다
// 같은 보스에게 거듭 지면 조금씩 약해진다. 여덟 번까지
function makeEnemy(type, x, y, elite, mod) {
  const def = EN[type], t = G.tier, soft = def.boss && !(G.run && G.run.kind === 'dream') ? Math.min(8, S.fails[type] || 0) : 0, hp = Math.round(def.hp * (1 - .07 * soft) * (def.boss && night('deep') ? 1.3 : 1) * (def.boss ? TIER.boss(t) : TIER.hp(t)) * (elite ? 2.6 : 1)); mod = elite && t >= 1.5 ? mod || pick(Object.keys(MODS)) : null;
  return { type, def, x, y, hx: x, hy: y, r: def.r * (elite ? 1.25 : 1), hp, max: hp, elite, mod, ward: mod === 'ward' ? 1 : 0, dmg: def.dmg * (1 - .09 * soft) * TIER.dmg(t) * (elite ? 1.3 : 1), xpk: TIER.xp(t), gk: TIER.gold(t), s: 'idle', t: rand(.3, 1.4), ph: rand(TAU), z: 0, kx: 0, ky: 0, face: 0, flip: false, anim: rand(2), n: 0, gone: type === 'worm' };
}
function shoot(e, a, sp, o = {}) { G.shots.push(Object.assign({ x: e.x + Math.cos(a) * (e.r + 2), y: e.y - 8 + Math.sin(a) * (e.r + 2), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3, dmg: e.dmg, life: 3, c: '#ff9a8a', k: 'orb' }, o)); }
const go = (e, a, sp, dt) => mv(e, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt);
const st = (e, s, t) => { e.s = s; e.t = t; };

const AI = {
  soot(e, d, a, dt) {
    if (e.s === 'hop') { go(e, e.a, e.def.spd * 1.3, dt); e.z = Math.sin(clamp(1 - e.t / .4, 0, 1) * Math.PI) * 8; if (e.t <= 0) { e.z = 0; st(e, 'idle', rand(.35, .8)); } }
    else if (e.t <= 0) { e.a = a + rand(-.35, .35); st(e, 'hop', .4); }
  },
  moth(e, d, a, dt) {
    e.z = 8 + Math.sin(e.ph * 4) * 3;
    if (e.s === 'dive') { go(e, e.a, 190, dt); e.hot = 1; if (e.t <= 0) { e.hot = 0; st(e, 'idle', rand(1.2, 2.2)); } }
    else if (e.s === 'wind') { if (e.t <= 0) { e.a = a; st(e, 'dive', .42); } }
    else { const w = a + Math.sin(e.ph * 1.7) * 1.3 + (d < 42 ? Math.PI : 0); go(e, w, e.def.spd, dt); if (e.t <= 0 && d < 85) st(e, 'wind', .38); }
  },
  rooter(e, d, a) {
    if (e.s === 'wind') { if (e.t <= 0) { const n = e.elite ? 5 : d < 60 ? 3 : 1; for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * .32, 118, { c: '#c8e08a', k: 'seed' }); SND.play('shoot'); st(e, 'idle', rand(1.3, 2)); } }
    else if (e.t <= 0 && d < 165) st(e, 'wind', .5);
  },
  book(e, d, a, dt) {
    e.z = 9 + Math.sin(e.ph * 3) * 3;
    if (e.s === 'wind') { if (e.t <= 0) { for (let i = -1; i <= 1; i++) shoot(e, a + i * .26, 135, { c: '#f4e8c8', k: 'page' }); SND.play('shoot'); st(e, 'idle', rand(1.4, 2.3)); } }
    else { go(e, d < 66 ? a + Math.PI : d > 105 ? a : a + Math.PI / 2 * (e.ph % 2 > 1 ? 1 : -1), e.def.spd, dt); if (e.t <= 0 && d < 150) st(e, 'wind', .45); }
  },
  wraith(e, d, a, dt) {
    e.z = 3 + Math.sin(e.ph * 2) * 2; const p = G.p;
    if (e.s === 'idle') { go(e, a, e.def.spd, dt); if (e.t <= 0 && d < 140) { burst(e.x, e.y - 8, 14, '#28386c', 50); const b = p.face + Math.PI + rand(-.7, .7); for (const r of [26, 20, 14]) { const x = p.x + Math.cos(b) * r, y = p.y + Math.sin(b) * r; if (!solidAt(x, y, true)) { e.x = x; e.y = y; break; } } burst(e.x, e.y - 8, 14, '#4a62a0', 50); SND.play('warn'); st(e, 'wind', e.elite ? .42 : .55); } }
    else if (e.s === 'wind') { if (e.t <= 0) { G.fx.push({ k: 'claw', x: e.x, y: e.y - 6, a, r: 30, arc: 2.2, t: 0, max: .18, c: '#8fe8ff' }); SND.play('swing'); if (d < 33) hurt(e.dmg, e.x, e.y); st(e, 'rest', .9); } }
    else if (e.t <= 0) st(e, 'idle', rand(1.1, 2));
  },
  knight(e, d, a, dt) {
    if (e.s === 'charge') { e.hot = 1; if (!go(e, e.a, 205, dt) && e.t < .4) { shake(3); e.t = 0; } if (e.t <= 0) { e.hot = 0; st(e, 'rest', 1); } }
    else if (e.s === 'wind') { if (e.t > .15) e.face = e.a = a; if (e.t <= 0) st(e, 'charge', .5); }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'walk', rand(.8, 1.6)); }
    else { e.s = 'walk'; e.face += clamp(angDiff(a, e.face), -2.4 * dt, 2.4 * dt); go(e, a, e.def.spd, dt); if (e.t <= 0 && d < 95) { SND.play('warn'); st(e, 'wind', .6); } }
  },
  imp(e, d, a, dt) {
    e.z = 6 + Math.sin(e.ph * 5) * 2;
    if (e.s === 'fuse') { if (e.t <= 0) { G.fx.push({ k: 'boom', x: e.x, y: e.y, r: 34, t: 0, max: .35, c: '255,120,150' }); SND.play('boom'); shake(4); if (d < 38) hurt(e.dmg, e.x, e.y); for (const o of G.ents) if (o !== e && !o.prop && o.hp > 0 && !o.def.boss && hyp(o.x - e.x, o.y - e.y) < 38) { o.hp -= 40; o.flash = .1; if (o.hp <= 0) kill(o); } e.hp = 0; burst(e.x, e.y, 26, '#ff9aa0', 110, 1); } }
    else { go(e, a + Math.sin(e.ph * 3) * .5, e.def.spd, dt); if (d < 24) { SND.play('warn'); st(e, 'fuse', .62); } }
  },
  bellman(e, d, a, dt) {
    if (e.s === 'wind') { if (e.t <= 0) { SND.play('bell'); shake(5); G.haz.push({ k: 'ring', x: e.x, y: e.y, r: 8, sp: 130, max: 120, dmg: e.dmg }); if (d < 26) hurt(e.dmg, e.x, e.y); if (e.elite) G.haz.push({ k: 'ring', x: e.x, y: e.y, r: -30, sp: 130, max: 120, dmg: e.dmg }); st(e, 'rest', 1.1); } }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'idle', rand(.8, 1.5)); }
    else { go(e, a, e.def.spd, dt); if (e.t <= 0 && d < 85) { SND.play('warn'); st(e, 'wind', .8); } }
  },
  shade(e, d, a, dt) {
    if (e.s === 'dash') { e.hot = 1; go(e, e.a, 330, dt); ghost(e); if (e.t <= 0) { e.hot = 0; if (e.n-- > 0) { e.a = a; st(e, 'wind', .25); } else st(e, 'rest', .75); } }
    else if (e.s === 'wind') { if (e.t > .1) e.a = a; if (e.t <= 0) st(e, 'dash', .22); }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'idle', rand(.6, 1.5)); }
    else if (e.s === 'hop') { go(e, e.a, 240, dt); ghost(e); if (e.t <= 0) st(e, 'idle', rand(.2, .6)); }
    else { const w = e.ph % 4 > 2 ? 1 : -1; go(e, a + w * (d < 55 ? 2 : 1.2), e.def.spd, dt); if (G.p.atkT > .12 && d < 42 && !e.dg) { e.dg = 1; if (Math.random() < .35) { e.a = a + Math.PI + w * .6; st(e, 'hop', .16); } } if (G.p.atkT <= 0) e.dg = 0; if (e.t <= 0 && d < 115) { SND.play('warn'); e.n = e.elite ? 2 : Math.random() < .4 ? 1 : 0; st(e, 'wind', .42); } }
  },

  // 한 번에 크게 뛴다. 내려앉는 자리가 보인다
  frog(e, d, a, dt) {
    if (e.s === 'leap') { const u = clamp(1 - e.t / .5, 0, 1), k = Math.min(1, dt / Math.max(e.t + dt, .02)); mv(e, (e.tx - e.x) * k, (e.ty - e.y) * k); e.z = Math.sin(u * Math.PI) * 26; if (e.t <= 0) { e.z = 0; burst(e.x, e.y, 8, '#6aa8a0', 50); st(e, 'idle', rand(.7, 1.5)); } }
    else if (e.s === 'wind') { if (e.t <= 0) { const q = Math.min(d, 92); e.tx = e.x + Math.cos(a) * q; e.ty = e.y + Math.sin(a) * q; G.haz.push({ k: 'circle', x: e.tx, y: e.ty, r: e.elite ? 22 : 15, t: .5, T: .5, dmg: e.dmg, q: 1, fx: 'puff' }); st(e, 'leap', .5); } }
    else if (e.t <= 0 && d < 130) st(e, 'wind', .34);
  },
  // 곁을 맴돌다 따라오는 불을 놓는다
  wisp(e, d, a, dt) {
    e.z = 10 + Math.sin(e.ph * 3) * 3;
    if (e.s === 'wind') { if (e.t <= 0) { const n = e.elite ? 3 : 1; for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * .7, 82, { c: '#8fe0ff', home: 1.5, life: 3.4, r: 4 }); SND.play('shoot'); st(e, 'idle', rand(1.8, 2.8)); } }
    else { go(e, d < 62 ? a + Math.PI : a + 1.2 * (e.ph % 6 > 3 ? 1 : -1), e.def.spd, dt); if (e.t <= 0 && d < 150) st(e, 'wind', .5); }
  },
  // 등껍질은 단단하다. 구른 뒤 뒤집힌 때가 빈틈
  beetle(e, d, a, dt) {
    if (e.s === 'charge') { e.hot = 1; if (!go(e, e.a, 178, dt)) { e.a += 2.4 + rand(1); shake(1.5); } if (e.t <= 0) { e.hot = 0; st(e, 'rest', 1.5); } }
    else if (e.s === 'wind') { e.a = a; if (e.t <= 0) st(e, 'charge', e.elite ? 1.3 : .85); }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'walk', rand(.8, 1.6)); }
    else { e.s = 'walk'; go(e, a, e.def.spd, dt); if (e.t <= 0 && d < 110) { SND.play('warn'); st(e, 'wind', .55); } }
  },
  // 폭탄을 던지고 물러난다. 쓰러질 때도 터진다
  bomber(e, d, a, dt) {
    const p = G.p;
    if (e.s === 'wind') { if (e.t <= 0) { const n = e.elite ? 3 : 1; for (let i = 0; i < n; i++) { const x = p.x + (i ? rand(-40, 40) : 0), y = p.y + (i ? rand(-34, 34) : 0); G.fx.push({ k: 'lob', x0: e.x, y0: e.y - 12, x, y, t: 0, max: .9 }); G.haz.push({ k: 'circle', x, y, r: 25, t: .95, T: .95, dmg: e.dmg, fx: 'boom', c2: '#ffb04a' }); } SND.play('swing'); st(e, 'idle', rand(1.6, 2.5)); } }
    else { if (d < 74) go(e, a + Math.PI, e.def.spd, dt); else if (d > 120) go(e, a, e.def.spd, dt); if (e.t <= 0 && d < 150) st(e, 'wind', .45); }
  },
  // 옆으로 다가와 집게로 문다. 문 직후에는 껍질이 열린다
  crab(e, d, a, dt) {
    if (e.s === 'wind') { if (e.t <= 0) { G.fx.push({ k: 'claw', x: e.x, y: e.y - 5, a: e.a, r: 36, arc: 2.6, t: 0, max: .2, c: '#f0a868' }); SND.play('swing3'); if (d < 40 + (e.elite ? 8 : 0) && Math.abs(angDiff(a, e.a)) < 1.5) hurt(e.dmg, e.x, e.y); st(e, 'rest', 1.1); } }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'walk', rand(.3, .9)); }
    else { e.s = 'walk'; go(e, a + (e.ph % 2.4 > 1.2 ? .95 : -.95), e.def.spd * (d > 70 ? 1.25 : 1), dt); if (e.t <= 0 && d < 34) { e.a = a; SND.play('warn'); st(e, 'wind', .5); } }
  },
  // 그물을 던진다. 걸리면 느려진다
  drown(e, d, a, dt) {
    if (e.s === 'wind') { if (e.t <= 0) st(e, 'rest', .9); }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'idle', rand(.7, 1.6)); }
    else { go(e, a, e.def.spd, dt); if (e.t <= 0 && d < 112) { SND.play('warn'); const n = e.elite ? 3 : 1; for (let i = 0; i < n; i++) G.haz.push({ k: 'line', x: e.x, y: e.y - 5, a: a + (i - (n - 1) / 2) * .5, len: 124, w: 17, t: .72, T: .72, dmg: e.dmg, c: '122,200,190', q: i > 0, slow: 1.3 }); st(e, 'wind', .72); } }
  },
  // 모래 밑으로 다가와 발밑에서 솟는다
  worm(e, d, a, dt) {
    if (!e.wi) { e.wi = 1; e.gone = true; }
    if (e.s === 'rise') { if (e.t <= 0) { e.gone = false; e.n = e.elite ? 5 : 3; SND.play('boom'); burst(e.x, e.y, 16, '#c08c64', 80); st(e, 'up', .5); } }
    else if (e.s === 'up') { if (e.t <= 0) { if (e.n-- > 0) { for (let i = -1; i <= 1; i++) shoot(e, a + i * .4, 112, { c: '#ffb080' }); SND.play('shoot'); e.t = .62; } else { e.gone = true; burst(e.x, e.y, 14, '#c08c64', 60); st(e, 'dig', rand(1.2, 2)); } } }
    else { if (Math.random() < .3) burst(e.x, e.y, 1, '#c08c64', 24); const v = e.def.spd * (d > 120 ? 1.3 : 1) * dt; if (d > 3) { e.x += Math.cos(a) * v; e.y += Math.sin(a) * v; } /* 땅속이라 나무나 기둥에 걸리지 않는다 */ if (e.t <= 0 && d < 26 && !solidAt(e.x, e.y)) { G.haz.push({ k: 'circle', x: e.x, y: e.y, r: 19, t: .62, T: .62, dmg: e.dmg }); SND.play('warn'); st(e, 'rise', .62); } }
  },
  // 빠르게 스쳐 지나가며 유리 조각을 남긴다
  vixen(e, d, a, dt) {
    if (e.s === 'dash') { e.hot = 1; go(e, e.a, 265, dt); ghost(e); if (e.t <= 0) { e.hot = 0; for (const k of e.elite ? [-.5, 0, .5] : [-.28, .28]) shoot(e, a + k, 128, { c: '#c8ffff' }); SND.play('shoot'); st(e, 'idle', rand(1.1, 1.9)); } }
    else if (e.s === 'wind') { if (e.t > .1) e.a = a + e.n * .22; if (e.t <= 0) st(e, 'dash', .3); }
    else { go(e, a + (d < 70 ? 1.9 : .8) * (e.ph % 5 > 2.5 ? 1 : -1), e.def.spd * .7, dt); if (e.t <= 0 && d < 125) { e.n = pick([-1, 1]); st(e, 'wind', .38); } }
  },
  // 빙 돌다가 덮친다. 여럿이면 차례로 덤빈다
  wolf(e, d, a, dt) {
    if (e.s === 'charge') { e.hot = 1; go(e, e.a, 225, dt); e.z = Math.sin(clamp(1 - e.t / .36, 0, 1) * Math.PI) * 7; if (e.t <= 0) { e.hot = 0; e.z = 0; st(e, 'rest', .5); } }
    else if (e.s === 'wind') { if (e.t > .08) e.a = a; if (e.t <= 0) st(e, 'charge', .36); }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'idle', rand(.6, 1.7)); }
    else { const w = Math.sin(e.hx) > 0 ? 1 : -1; go(e, a + w * (d < 58 ? 2 : d < 90 ? 1.45 : .5), e.def.spd, dt); if (e.t <= 0 && d < 92) { if (G.ents.some(o => o !== e && o.type === 'wolf' && o.s === 'wind')) e.t = .25; else st(e, 'wind', .34); } }
  },
  // 곡을 연주해 곁의 적을 빠르게 한다. 먼저 쓰러뜨려야 한다
  piper(e, d, a, dt) {
    if (e.s === 'play') { if ((e.sh = (e.sh || 0) - dt) <= 0) { e.sh = e.elite ? .16 : .24; e.a += .62; shoot(e, e.a, 88, { c: '#c8e4ff', k: 'note' }); } if (e.t <= 0) st(e, 'idle', rand(1.8, 2.8)); }
    else if (e.s === 'wind') { if (e.t <= 0) { for (const o of G.ents) if (!o.prop && o !== e && o.awake && hyp(o.x - e.x, o.y - e.y) < 130) { o.haste = 4; burst(o.x, o.y - 10, 6, '#c8e4ff', 40, 1); } SND.play('bell'); e.a = a; st(e, 'play', 1.3); } }
    else { go(e, d < 90 ? a + Math.PI : d > 130 ? a : a + 1.6, e.def.spd, dt); if (e.t <= 0 && d < 150) st(e, 'wind', .6); }
  },
  // 보고 있지 않으면 빠르게 다가온다
  mask(e, d, a, dt) {
    const back = Math.abs(angDiff(Math.atan2(e.y - G.p.y, e.x - G.p.x), G.p.face)) > 1.35;
    if (e.s === 'wind') { if (e.t <= 0) { G.fx.push({ k: 'claw', x: e.x, y: e.y - 6, a, r: 28, arc: 2, t: 0, max: .18, c: '#d8c8ff' }); SND.play('swing'); if (d < 31) hurt(e.dmg, e.x, e.y); st(e, 'rest', .8); } }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'idle', rand(.2, .6)); }
    else { go(e, a, e.def.spd * (back ? 2.7 : .75), dt); if (back && Math.random() < .15) burst(e.x, e.y - 8, 1, '#8c84a4', 20); if (e.t <= 0 && d < 26) { SND.play('warn'); st(e, 'wind', .42); } }
  },
  // 금화를 훔쳐 달아난다. 잡으면 돌려받는다
  thief(e, d, a, dt) {
    if (e.s === 'flee') { go(e, a + Math.PI + Math.sin(e.ph * 2) * .6, e.def.spd * .92, dt); if (Math.random() < .1) burst(e.x, e.y - 8, 1, '#ffe07a', 30, 1); if (e.t <= 0) st(e, 'idle', 1); }
    else if (e.s === 'dash') {
      go(e, e.a, 235, dt);
      if (d < 13 && hurt(e.dmg, e.x, e.y)) { const g = Math.min(S.gold, Math.round(S.gold * .06) + 5); S.gold -= g; e.loot = (e.loot || 0) + g; if (g) { UI.toast(`등 도둑이 금화 ${g}을 훔쳤다. 쓰러뜨리면 되찾는다`); SND.play('coin'); } st(e, 'flee', 5); return; }
      if (e.t <= 0) st(e, 'idle', rand(.6, 1.2));
    }
    else if (e.s === 'wind') { if (e.t > .1) e.a = a; if (e.t <= 0) st(e, 'dash', .34); }
    else { go(e, a + Math.sin(e.ph * 2.4), e.def.spd * .8, dt); if (e.t <= 0 && d < 80) st(e, 'wind', .32); }
  },
  // 판결: 발밑을 내리치고 네 방향으로 선고한다
  judge(e, d, a, dt) {
    if (e.s === 'wind') { if (e.t <= 0) { shake(4); st(e, 'rest', 1.2); } }
    else if (e.s === 'rest') { if (e.t <= 0) st(e, 'idle', rand(.8, 1.6)); }
    else { go(e, a, e.def.spd, dt); if (e.t <= 0 && d < 120) { SND.play('warn'); const p = G.p, o = e.n++ % 2 ? Math.PI / 4 : 0; G.haz.push({ k: 'circle', x: p.x, y: p.y, r: 24, t: .85, T: .85, dmg: e.dmg }); if (d < 80 || e.elite) for (let i = 0; i < 4; i++) G.haz.push({ k: 'line', x: e.x, y: e.y - 4, a: o + i * TAU / 4, len: 92, w: 15, t: .85, T: .85, dmg: e.dmg, c: '255,120,130', q: 1 }); st(e, 'wind', .85); } }
  },

  // ── 가시어미: 움직이지 않지만 땅 전체가 무기 ──
  thorn(e, d, a) {
    const p = G.p, p2 = e.hp < e.max * .5; if (p2 && !e.p2) { e.p2 = 1; phase(e); }
    if (e.s === 'spikes') { if (e.t <= 0) { G.haz.push({ k: 'circle', x: p.x + (e.n % 3 === 2 ? rand(-30, 30) : 0), y: p.y + (e.n % 3 === 2 ? rand(-30, 30) : 0), r: 16, t: .72, T: .72, dmg: e.dmg }); e.t = p2 ? .24 : .32; if (--e.n <= 0) st(e, 'idle', 1.3); } }
    else if (e.s === 'burst') { if (e.t <= 0) { const k = p2 ? 14 : 11; for (let i = 0; i < k; i++) shoot(e, i / k * TAU + e.n * .16, 88, { c: '#c8e08a', k: 'seed' }); SND.play('shoot'); e.t = .5; if (--e.n <= 0) st(e, 'idle', 1.3); } }
    else if (e.s === 'sweep') { if (e.t <= 0) { const k = p2 ? 7 : 5; for (let i = 0; i < k; i++) G.haz.push({ k: 'line', x: e.x, y: e.y - 4, a: e.a + i * TAU / k, len: 150, w: 15, t: .85, T: .85, dmg: e.dmg * 1.15, c: '200,220,120', q: i > 0 }); SND.play('warn'); e.a += .42; e.t = .95; if (--e.n <= 0) st(e, 'idle', 1.5); } }
    else if (e.t <= 0) {
      const adds = G.ents.filter(o => !o.prop && o !== e).length, o = ['spikes', 'burst', 'sweep']; if (adds < 2 && e.last !== 'sum') o.push('sum');
      const c = pick(o.filter(v => v !== e.last)); e.last = c; e.a = a;
      if (c === 'spikes') { e.n = p2 ? 9 : 6; st(e, c, .2); } if (c === 'burst') { e.n = p2 ? 4 : 3; st(e, c, .5); } if (c === 'sweep') { e.n = p2 ? 3 : 2; st(e, c, .1); }
      if (c === 'sum') { for (let i = 0; i < (p2 ? 3 : 2); i++) { const b = rand(TAU), x = e.x + Math.cos(b) * 48, y = e.y + Math.sin(b) * 44; if (!solidAt(x, y)) { const n = makeEnemy(pick(['soot', 'moth']), x, y); n.awake = 1; n.summon = 1; G.ents.push(n); burst(x, y, 12, '#6f9a4a', 50); } } st(e, 'idle', 1.6); }
    }
  },
  // ── 사서장: 순간이동과 문장의 줄 ──
  libr(e, d, a, dt) {
    const p = G.p, A = G.map.arena, L = (A.n[2]) * TS, H = (A.n[3]) * TS, p2 = e.hp < e.max * .5; e.z = 6 + Math.sin(e.ph * 2) * 3; if (p2 && !e.p2) { e.p2 = 1; phase(e); }
    if (e.s === 'fan') { if (e.t <= 0) { const n = p2 ? 7 : 5; for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * .24 + (e.n & 1 ? .12 : 0), 140, { c: '#f4e8c8', k: 'page' }); SND.play('shoot'); e.t = .46; if (--e.n <= 0) st(e, 'idle', 1.1); } }
    else if (e.s === 'rows') { if (e.t <= 0) { const v = p2 && e.n % 2 === 0, o = e.n % 2 * 24, span = v ? L : H; for (let q = -span + o, i = 0; q <= span; q += 48, i++) G.haz.push(v ? { k: 'line', x: A.x + q, y: A.y - H - 8, a: Math.PI / 2, len: H * 2 + 16, w: 22, t: 1, T: 1, dmg: e.dmg * 1.1, c: '150,200,255', q: i > 0 } : { k: 'line', x: A.x - L - 8, y: A.y + q, a: 0, len: L * 2 + 16, w: 22, t: 1, T: 1, dmg: e.dmg * 1.1, c: '150,200,255', q: i > 0 }); SND.play('warn'); e.t = p2 ? .95 : 1.2; if (--e.n <= 0) st(e, 'idle', 1.2); } }
    else if (e.s === 'ink') { if (e.t <= 0) { G.haz.push({ k: 'pool', x: clamp(p.x + rand(-26, 26), A.x - L, A.x + L), y: clamp(p.y + rand(-22, 22), A.y - H, A.y + H), r: 21, t: 6, dmg: e.dmg * .5 }); e.t = .22; if (--e.n <= 0) st(e, 'idle', .7); } }
    else if (e.s === 'spiral') { if ((e.sh = (e.sh || 0) - dt) <= 0) { e.sh = .085; e.a += .37; shoot(e, e.a, 105, { c: '#b4a0ff' }); shoot(e, e.a + Math.PI, 105, { c: '#b4a0ff' }); } if (e.t <= 0) st(e, 'idle', 1.5); }
    else {
      go(e, a + (d < 80 ? Math.PI : 1.5), e.def.spd, dt);
      if (e.t <= 0) {
        burst(e.x, e.y - 14, 24, '#6866b4', 80, 1); for (let i = 0; i < 20; i++) { const x = A.x + rand(-L + 16, L - 16), y = A.y + rand(-H + 24, H - 10); if (hyp(x - p.x, y - p.y) > 62) { e.x = x; e.y = y; break; } } burst(e.x, e.y - 14, 24, '#9adfff', 80, 1);
        const c = pick(['fan', 'rows', 'ink'].concat(p2 ? ['spiral', 'spiral'] : []).filter(v => v !== e.last)); e.last = c; if (c === 'fan') { e.n = p2 ? 5 : 4; st(e, c, .55); } if (c === 'rows') { e.n = p2 ? 4 : 2; st(e, c, .3); } if (c === 'ink') { e.n = p2 ? 9 : 6; st(e, c, .3); } if (c === 'spiral') { e.a = a; st(e, c, 2.6); SND.play('warn'); }
      }
    }
  },
  // ── 온: 등지기의 모든 기술. 후반에는 불을 끈다 ──
  master(e, d, a, dt) {
    const p = G.p, A = G.map.arena, p2 = e.hp < e.max * .55; if (p2 && !e.p2) { e.p2 = 1; phase(e); e.sn = 1.5; }
    if (p2 && G.snuff <= 0 && (e.sn -= dt) <= 0) { G.snuff = 1; e.sn = 15; G.ents.forEach(o => { if (o.type === 'brazier') { o.lit = false; burst(o.x, o.y - 14, 8, '#6a5c98', 40); } }); SND.play('gate'); UI.toast(S.flags.snuff ? '불이 꺼졌다. 화로를 쳐라' : '온이 불을 껐다. 화로를 쳐서 되살려라'); S.flags.snuff = 1; }
    if (e.s === 'dash') { e.hot = 1; go(e, e.a, 350, dt); ghost(e); if (e.t <= 0) { e.hot = 0; if (--e.n > 0) { e.a = a; st(e, 'wind', p2 ? .3 : .38); } else st(e, 'idle', p2 ? .6 : .85); } }
    else if (e.s === 'wind') { if (e.t > .1) e.a = a; if (e.t <= 0) st(e, 'dash', .24); }
    else if (e.s === 'fire') { if (e.t <= 0) { const n = p2 ? 7 : 5; for (let i = 0; i < n; i++) shoot(e, a + (i - (n - 1) / 2) * .28, 150 + (e.n & 1) * 25, { c: '#ffb04a', k: 'ember', r: 4 }); SND.play('ember'); e.t = .55; if (--e.n <= 0) st(e, 'idle', .7); } }
    else if (e.s === 'leap') { const u = clamp(1 - e.t / .55, 0, 1); e.x = lerp(e.fx, e.tx, u); e.y = lerp(e.fy, e.ty, u); e.z = Math.sin(u * Math.PI) * 46; if (e.t <= 0) { e.z = 0; SND.play('bell'); shake(6); for (let i = 0; i < (p2 ? 3 : 2); i++) G.haz.push({ k: 'ring', x: e.x, y: e.y, r: 6 - i * 46, sp: 135, max: 170, dmg: e.dmg * .9 }); st(e, 'idle', p2 ? .8 : 1.1); } }
    else if (e.s === 'stars') { if (e.t <= 0) { for (let i = 0; i < 2; i++) { const t = i === 0, b = rand(TAU), r = rand(20, 110); G.haz.push({ k: 'circle', x: t ? p.x : clamp(A.x + Math.cos(b) * r, A.x - 120, A.x + 120), y: t ? p.y : A.y + Math.sin(b) * r * .9, r: 20, t: .8, T: .8, dmg: e.dmg, fx: 'boom', c2: '#ffe0a0' }); } e.t = p2 ? .2 : .28; if (--e.n <= 0) st(e, 'idle', .8); } }
    else {
      go(e, a + (d < 60 ? 2 : .9) * (e.ph % 5 > 2.5 ? 1 : -1), e.def.spd, dt);
      if (e.t <= 0) { const c = pick(['slash', 'fire', 'leap', 'stars'].filter(v => v !== e.last)); e.last = c; SND.play('warn'); if (c === 'slash') { e.n = p2 ? 4 : 3; st(e, 'wind', .5); } if (c === 'fire') { e.n = p2 ? 4 : 3; st(e, c, .5); } if (c === 'stars') { e.n = p2 ? 12 : 8; st(e, c, .3); } if (c === 'leap') { e.fx = e.x; e.fy = e.y; e.tx = p.x; e.ty = p.y; G.haz.push({ k: 'circle', x: p.x, y: p.y, r: 24, t: .55, T: .55, dmg: e.dmg, q: 1 }); st(e, c, .55); } }
    }
  },
};
function ghost(e) { if ((e.gh = (e.gh || 0) - 1) <= 0) { e.gh = 3; G.fx.push({ k: 'ghost', who: e.type, img: e._s && e._s.img, k2: e._s && e._s.k, x: e.x, y: e.y, dir: e.dir || 'side', flip: e.flip, f: 1, t: 0, max: .25, c: '#b04a6a' }); } }
function phase(e) { shake(8); SND.play('phase'); G.slow = .5; burst(e.x, e.y - 14, 50, '#ff9a8a', 130, 1); G.shots = []; G.haz = G.haz.filter(h => h.me); st(e, 'idle', 1); e.hot = 0; e.z = 0; }

function updEnemies(dt) {
  const p = G.p;
  for (const e of G.ents) {
    if (e.prop || e.hp <= 0) continue; const D = e.def; e.anim += dt; e.ph += dt; if (e.flash > 0) e.flash -= dt;
    const dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy), a = Math.atan2(dy, dx);
    if (D.boss) { if (!e.on) continue; }
    else if (!e.awake) { if (d < (G.safe ? 34 : e.den ? 48 : 122)) { e.awake = true; e.t = Math.max(e.t, .35); } else continue; }
    else if (d > 290 && !G.boss) { e.awake = false; e.x = e.hx; e.y = e.hy; e.hp = e.max; st(e, 'idle', .5); e.hot = 0; continue; }
    if (e.burn > 0) { e.burn -= dt; if ((e.burnT -= dt) <= 0) { e.burnT = .5; hitEnemy(e, .22, 0, { skill: 1, dot: 1 }); if (e.hp <= 0) continue; } }
    mv(e, e.kx * dt, e.ky * dt); e.kx *= Math.exp(-8 * dt); e.ky *= Math.exp(-8 * dt);
    if (e.mod === 'fire' && (e.ft = (e.ft || 1) - dt) <= 0) { e.ft = 1.1; G.haz.push({ k: 'pool', c: 'fire', x: e.x, y: e.y, r: 13, t: 3, dmg: e.dmg * .5 }); }
    if (e.wanted && !e.seen) { e.seen = 1; UI.banner(e.name, `현상수배 · ${MODS[e.mod].name} 적`); }
    if (e.freeze > 0) { e.freeze -= dt; e.hot = 0; continue; }
    if (e.stag > 0) { e.stag -= dt; continue; }
    let k = dt; if (e.haste > 0) { e.haste -= dt; k *= 1.35; } if (e.mod === 'fast') k *= 1.28; if (night('swift')) k *= 1.15; if (G.toll > 0 && !D.boss) k *= 1.3; if (e.root > 0) { e.root -= dt; if (D.boss) k = dt * .5; }
    e.t -= k; const ox = e.x, oy = e.y; SND.at = e; (AI[e.type] || bossAI)(e, d, a, k); SND.at = null;
    if (e.root > 0 && !D.boss) { e.x = ox; e.y = oy; }
    if (e.s !== 'dash' && e.s !== 'charge') e.flip = dx < 0; const A = e.s === 'dash' || e.s === 'wind' ? e.a : a; e.dir = Math.abs(Math.cos(A)) > .6 ? 'side' : Math.sin(A) > 0 ? 'down' : 'up'; if (e.hp <= 0) continue;
    if (D.boss && G.map.arena) { // 보스는 제 방을 벗어나지 않는다
      const A = G.map.arena, n = A.n; if (n.length === 4) { e.x = clamp(e.x, A.x - n[2] * TS, A.x + n[2] * TS); e.y = clamp(e.y, A.y - n[3] * TS, A.y + n[3] * TS); }
      else { const q = hyp(e.x - A.x, e.y - A.y), R0 = (n[2] - .6) * TS; if (q > R0) { e.x = A.x + (e.x - A.x) / q * R0; e.y = A.y + (e.y - A.y) / q * R0; } }
    }
    if (e.gone) continue; const D2 = hyp(p.x - e.x, p.y - e.y), rr = e.r + 5;
    if (e.hot ? D2 < rr + 4 : D.touch && D2 < rr - 1 && e.z < 14) { if (hurt(e.dmg * (e.hot || D.touch ? 1 : .6), e.x, e.y)) { if (D.leech) { S.oil = Math.max(0, S.oil - D.leech); drop('oil', p.x, p.y, 4); } if (D.fly && e.type === 'moth') st(e, 'idle', 1.5); } }
    if (D.boss && (e.type === 'thorn' || e.type === 'toad') && D2 < e.r + 5 && e.z < 4) { p.x = e.x + Math.cos(a) * (e.r + 5); p.y = e.y + Math.sin(a) * (e.r + 5); }
    for (const o of G.ents) if (o !== e && !o.prop && !o.def.boss && !D.boss) { const x = e.x - o.x, y = e.y - o.y, l = hyp(x, y), m = e.r + o.r; if (l < m && l > .01) mv(e, x / l * (m - l) * .25, y / l * (m - l) * .25); }
  }
}
