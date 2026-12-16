'use strict';
// 깃든 힘: 무기에 무작위로 붙어 싸우는 방법을 바꾼다. 저장: it.tr = 이름
// 귀한 무기는 가끔, 별빛 무기는 절반쯤 지닌다
const TRAIT_ODDS = [0, 0, .14, .5];
const TRAITS = {
  echo:   { name: '메아리', desc: '무기 기술이 절반의 힘으로 한 번 더 나간다' },
  breath: { name: '잰 숨', desc: '무기 기술을 두 배로 자주 쓴다' },
  arc:    { name: '번개심', desc: '셋째 베기가 옆의 적 셋에게 튄다. 옆에 없으면 같은 적을 한 번 더 친다' },
  ember:  { name: '불먹이', desc: '벤 적이 불붙고, 불붙은 적에게 피해 +12%' },
  rime:   { name: '서리날', desc: '셋째 베기가 적을 잠시 얼린다. 보스는 얼지 않는다' },
  moon:   { name: '초승달', desc: '셋째 베기에서 빛이 날아간다' },
  sip:    { name: '기름샘', desc: '베면 기름이 조금 차오른다' },
  reaper: { name: '마무리', desc: '체력이 35% 아래인 적에게 피해 +70%' },
  first:  { name: '선수', desc: '체력이 가득한 적에게 피해 +70%. 보스에게는 체력이 80% 위일 때 +25%' },
  rush:   { name: '몰아치기', desc: '적을 쓰러뜨리면 4초 동안 공격 속도 +30%' },
};
const traitText = it => it.tr ? `<b class="tr">${TRAITS[it.tr].name}</b> ${TRAITS[it.tr].desc}` : '';
function rollTrait(it) { if (it.kind === 'w' && Math.random() < TRAIT_ODDS[it.r]) it.tr = pick(Object.keys(TRAITS)); return it; }
// 피해 계산에 곱하는 값
function traitMult(tr, e) {
  const h = e.hp / e.max; if (tr === 'reaper' && h < .35) return 1.7; if (tr === 'ember' && e.burn > 0) return 1.12;
  if (tr === 'first') return e.def.boss ? (h > .8 ? 1.25 : 1) : h >= .999 ? 1.7 : 1; return 1;
}
// 베기나 기술이 맞은 뒤. 여기서 준 피해는 다시 힘을 부르지 않는다 (o.tr)
function traitHit(tr, e, d) {
  if (tr === 'ember' && !(e.burn > 1.5)) { e.burn = 2; e.burnT = Math.min(e.burnT || .5, .5); }
  if (tr === 'sip') S.oil = Math.min(G.p.st.maxoil, S.oil + 1.5);
}
function traitFin(tr, hits, a) {
  const p = G.p; if (!tr) return;
  if (tr === 'moon') { G.haz.push({ k: 'cut', me: 1, x: p.x + Math.cos(a) * 12, y: p.y - 6 + Math.sin(a) * 12, a, m: .7, hits: new Set(), T: .45, life: .45, v: 220, r: 15, c: p.st.w.col, k2: 'star' }); return; }
  if (!hits.length) return;
  if (tr === 'rime') for (const e of hits) if (!e.prop && !e.def.boss && e.hp > 0) { e.freeze = Math.max(e.freeze || 0, .9); burst(e.x, e.y - 8, 8, '#bfe8ff', 50, 1); }
  if (tr === 'arc') {
    let src = hits[0], n = 0; const done = new Set(hits); while (n++ < 3) {
      let b = null, bd = 78; for (const e of G.ents) if (!e.prop && e.hp > 0 && !e.gone && !done.has(e)) { const d = hyp(e.x - src.x, e.y - src.y); if (d < bd) { bd = d; b = e; } }
      if (!b) { if (src.hp > 0) hitEnemy(src, .5, a, { tr: 1, kb: 0 }); break; }
      const g = Math.atan2(b.y - src.y, b.x - src.x); G.fx.push({ k: 'beam', x: src.x, y: src.y - 8, a: g, len: bd, w: 4, t: 0, max: .18, c: '160,220,255' }); done.add(b); hitEnemy(b, .6, g, { tr: 1, kb: 30 }); src = b;
    }
  }
}
