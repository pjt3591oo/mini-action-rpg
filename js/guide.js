'use strict';
// 게임 안 안내: 갈 곳을 가리키는 화살표, 할 말이 있는 사람 표시, 처음 겪는 상황의 도움말
const GUIDE = {
  t: 0, path: null, ahead: null, at: null,
  tick(dt) {
    if ((this.t -= dt) > 0) return; this.t = .25; const p = G.p, m = G.map, st = p.st, at = this.at = G.vig ? VIG.goal() : mainGoal()[2]; this.ahead = null;
    if (at && !G.boss) this.ahead = navAhead(navTo(at[0], at[1]));
    // 도움말: 조건이 처음 맞을 때 한 번
    if (G.boss && !S.tips.dash) UI.tip('dash'); if (G.boss) return;
    const near = (x, y, r) => hyp(x - p.x, y - p.y) < r, foe = G.ents.filter(e => !e.prop && e.hp > 0 && e.awake && near(e.x, e.y, 150)), way = k => m.ways.some(w => w[k] && (!w.show || w.show()) && near(w.x, w.y, 70)), sp = m.T.sp;
    const on = {
      move: m.id === 'hub' && !S.flags.met, talk: m.id === 'hub' && m.npcs.some(n => npcOn(n) && npcMark(n) && near(n.x, n.y, 80)),
      fight: foe.length > 0, dash: S.tips.fight && foe.some(e => e.s === 'wind' || e.s === 'hop') && S.kills > 1, potion: S.hp < st.maxhp * .45 && S.pot > 0, lamp: m.lamps.some(l => !S.lamps[l.id] && near(l.x, l.y, 90)),
      tech: S.kills >= 12 && foe.length > 0, skill: S.kills >= 5 && S.oil > 30 && foe.length > 0, oil: S.oil < st.maxoil * .6 && !G.safe, gear: S.bag.length > 1, job: S.job && S.kills >= 8 && foe.length > 0, char: S.lvl >= 3 && G.safe, shard: m.id === 'hub' && S.shard > 0, swap: S.flames.length > 1 && foe.length > 0,
      gate: m.gateClosed && m.gate.some(([x, y]) => near(x * TS + 8, y * TS + 8, 60)), wall: G.ents.some(e => e.type === 'wall' && near(e.x, e.y, 60)), elite: foe.some(e => e.elite), ward: foe.some(e => e.ward), reflect: S.kills > 10 && G.shots.some(s => !s.me && near(s.x, s.y, 90)),
      cave: way('cave'), well: way('well'), seal: m.D.dyn && m.candles.length > 0, gust: !!G.gust, toll: G.toll > 0, roads: m.id === 'hub' && REGIONS.filter(unlocked).length > 1 && seeds() > 0, wanted: S.wanted.id === m.id && !S.wanted.hit, land: S.flags.rolled && m.D.pcg && !m.D.dyn,
    };
    if (sp && tileAt(p.x, p.y) === 3 && !st.boots) on[sp.k] = 1;
    for (const k in on) if (on[k] && !S.tips[k]) UI.tip(k);
  },
  draw(ox, oy) {
    const p = G.p, m = G.map, W = G.W, H = G.H, bob = Math.sin(G.t * 5) * 2;
    const mark = (x, y, c) => { x = R(x); y = R(y); g.fillStyle = INK; g.fillRect(x - 3, y - 11, 6, 13); g.fillStyle = c; g.fillRect(x - 1, y - 9, 2, 6); g.fillRect(x - 1, y - 1, 2, 2); };
    for (const n of m.npcs) if (npcOn(n) && npcMark(n) && onScr(n.x - ox, n.y - oy)) mark(n.x - ox, n.y - 26 - oy + bob, '#ffd24a');
    for (const e of G.ents) if (e.wanted && onScr(e.x - ox, e.y - oy)) mark(e.x - ox, e.y - 52 - oy + bob, '#ff6a5a');
    if (G.mode !== 'play' || G.boss || !this.at) return;
    // 목표가 보이면 그 위에, 아니면 걸을 방향의 화면 가장자리에
    const x = this.at[0] - ox, y = this.at[1] - oy, seen = x > 20 && y > 30 && x < W - 20 && y < H - 20; g.globalAlpha = .95;
    if (seen && hyp(this.at[0] - p.x, this.at[1] - p.y) > 26) this.arrow(x, y - 52 + bob, Math.PI / 2, 5);
    else if (!seen && this.ahead) { const a = Math.atan2(this.ahead.y - p.y, this.ahead.x - p.x), q = 46 + bob; this.a = this.a === undefined ? a : this.a + angDiff(a, this.a) * .12; this.arrow(p.x - ox + Math.cos(this.a) * q, p.y - 8 - oy + Math.sin(this.a) * q * .9, this.a, 5); }
    g.globalAlpha = 1;
  },
  arrow(x, y, a, s) {
    const c = Math.cos(a), n = Math.sin(a); for (const [o, col] of [[2, INK], [0, '#ffd24a']]) { g.fillStyle = col; const L = s + o; for (let i = -L; i <= L; i++) for (let j = -L; j <= L; j++) { const u = i * c + j * n, v = -i * n + j * c; if (u > -s * .7 - o * .6 && u < s + o * .7 && Math.abs(v) < (s + o - u) * .62 + o * .3) g.fillRect(R(x) + i, R(y) + j, 1, 1); } }
  },
};
