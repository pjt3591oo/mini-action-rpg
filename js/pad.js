'use strict';
// 게임패드(표준 배치)와 기록 지키기

// ── 게임패드 ──
// 놀 때는 버튼 하나가 BIND의 'Pad번호'가 되고, 창이 열려 있을 때는 같은 뜻의 키를 누른 것으로 친다
const PAD_PLAY = { attack: ['Pad2', 'Pad7'], dash: ['Pad0'], skill: ['Pad1'], use: ['Pad3'], swap: ['Pad4'], potion: ['Pad5'], flask: ['Pad11'], job: ['Pad6'], map: ['Pad8'], menu: ['Pad9'], up: ['PadU'], down: ['PadD'], left: ['PadL'], right: ['PadR'] };
const PAD_UI = { Pad0: 'Enter', Pad3: 'Enter', Pad1: 'Escape', Pad2: 'KeyX', Pad4: 'KeyQ', Pad5: 'KeyQ', Pad9: 'Escape', Pad8: 'Escape', PadU: 'ArrowUp', PadD: 'ArrowDown', PadL: 'ArrowLeft', PadR: 'ArrowRight' };
const PAD_NAME = { E: 'Y', J: 'X', K: 'A', Space: 'A', L: 'B', Q: 'LB', R: 'RB', T: 'R3', F: 'LT', I: 'Start', M: 'Back', W: '↑', A: '←', S: '↓', D: '→' };
for (const k in PAD_PLAY) BIND[k].push(...PAD_PLAY[k]);
const PAD = {
  on: false, was: {}, rep: {},
  read() {
    let l = []; try { l = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { return null; }
    const g0 = l.find(p => p && p.connected && p.buttons.length >= 10); if (!g0) return null;
    const n = {}, b = i => g0.buttons[i] && (g0.buttons[i].pressed || g0.buttons[i].value > .4), [x, y] = g0.axes; for (let i = 0; i < 12; i++) if (b(i)) n['Pad' + i] = 1;
    if (b(12) || y < -.45) n.PadU = 1; if (b(13) || y > .45) n.PadD = 1; if (b(14) || x < -.45) n.PadL = 1; if (b(15) || x > .45) n.PadR = 1; return n;
  },
  tick(dt) {
    const n = this.read(); if (!n) { if (this.live) { this.live = false; for (const c in this.was) K.down[c] = false; this.was = {}; this.set(false); if (G.mode === 'play') { UI.openMenu(); UI.toast('게임패드 연결이 끊겼다'); } } return; }
    this.live = true; if (Object.keys(n).length) { this.set(true); SND.unlock(); }
    for (const c of Object.keys(Object.assign({}, this.was, n))) {
      const now = n[c], was = this.was[c];
      if (UI.cur) {
        K.down[c] = false; const dir = 'UDLR'.includes(c[3]); if (now) this.rep[c] = was ? this.rep[c] - dt : .38;
        if (now && (!was || dir && this.rep[c] <= 0)) { if (was) this.rep[c] = .12; const code = PAD_UI[c], el0 = document.activeElement; if (el0 && el0.type === 'range' && (c === 'PadL' || c === 'PadR')) { c === 'PadL' ? el0.stepDown() : el0.stepUp(); el0.dispatchEvent(new Event('input')); el0.dispatchEvent(new Event('change')); } else if (code) UI.key({ code, key: code, repeat: false, target: document.activeElement || document.body, preventDefault() { } }); this.block = c; }
      } else { if (this.block === c) { if (!now) this.block = null; continue; } K.down[c] = !!now; if (now && !was) { K.hit[c] = true; if (c !== 'Pad0') K.useMouse = false; } }
    }
    this.was = n;
  },
  set(v) { if (this.on === v) return; this.on = v; document.body.classList.toggle('pad', v); this.labels(); },
  // 화면에 적힌 키 이름을 쓰고 있는 장치에 맞춘다
  labels() { for (const k of document.querySelectorAll('.hud kbd')) { const o = k.dataset.k || (k.dataset.k = k.textContent); k.textContent = this.on && PAD_NAME[o] || o; } },
  text(h) { return this.on ? h.replace(/<kbd>([^<]+)<\/kbd>/g, (m, k) => PAD_NAME[k] ? `<kbd>${PAD_NAME[k]}</kbd>` : m).replace('또는 왼쪽 클릭', '또는 <kbd>RT</kbd>').replace(' 또는 오른쪽 클릭', '').replace('<kbd>A</kbd> 또는 <kbd>A</kbd>', '<kbd>A</kbd>').replace(' 또는 방향키', ' 또는 왼쪽 막대') : h; },
  words(n) {
    if (!this.on) return; const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode);
    for (const t of l) { const v = t.data.replace(/^E (?=[가-힣▾])/, 'A ').replace('E 또는 클릭', 'A').replace('X / 오른쪽 클릭', 'X').replace('Q 다음 탭 · Esc 닫기', 'LB 다음 탭 · B 닫기'); if (v !== t.data) t.data = v; }
  },
  init() { new MutationObserver(ms => { if (PAD.on) for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) PAD.words(n); else if (n.nodeType === 3 && n.parentNode) PAD.words(n.parentNode); }).observe(document.getElementById('ui'), { childList: true, subtree: true }); },
};

// ── 기록 지키기 ──
// 쓸 수 있는 기록인지 확인한다. 손상된 기록으로 놀다가 멈추는 일을 막는다
function checkSave(d) {
  if (!d || typeof d !== 'object' || d.v !== 1) return null;
  const s = Object.assign(newSave(), migrate(d)), num = k => Number.isFinite(s[k]);
  if (!['lvl', 'xp', 'gold', 'shard', 'hp', 'oil', 'pot', 'flask', 'forge', 'kills', 'time'].every(num) || !Array.isArray(s.bag) || !Array.isArray(s.eq) || !Array.isArray(s.flames)) return null;
  s.bag = s.bag.filter(i => i && /^#\d+$/.test(i.id) && (i.kind === 'w' ? WEAPONS[i.base] : CHARMS[i.base]) && RARITY[i.r] && Array.isArray(i.af) && i.af.length && i.af.every(a => AFFIX[a[0]] && Number.isFinite(a[1])));
  for (const i of s.bag) { if (!Number.isFinite(i.lv)) i.lv = 0; if (i.tr && !TRAITS[i.tr]) delete i.tr; }
  if (!s.bag.some(i => i.kind === 'w')) return null; if (!s.bag.some(i => i.id === s.weapon && i.kind === 'w')) s.weapon = s.bag.find(i => i.kind === 'w').id;
  s.eq = s.eq.filter(id => s.bag.some(i => i.id === id && i.kind === 'c')).slice(0, 2); s.flames = s.flames.filter(f => FLAMES[f]); if (!s.flames.length) s.flames = ['ember']; if (!s.flames[s.flame]) s.flame = 0;
  if (!s.at || !MAPS[s.at.zone] || s.at.zone === 'cave' || s.at.zone === 'deep') s.at = { zone: 'hub', lamp: null }; if (s.boon && !BOONS[s.boon.k]) s.boon = null; if (s.year && !NIGHTS[s.night]) s.night = 'thick'; if (s.shop && !Array.isArray(s.shop.list)) s.shop = null;
  if (d.gen !== 2) { s.seen = {}; s.rm = {}; s.gen = 2; } for (const k of ['rm', 'rmN', 'mural']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; if (!Number.isFinite(s.land)) s.land = randi(1, 2147483646); if (s.job && !JOBS[s.job]) s.job = null; if (!s.book || typeof s.book !== 'object') s.book = {}; return s;
}
const SAFE = {
  read(k) { try { return checkSave(JSON.parse(localStorage.getItem(k))); } catch (e) { return null; } },
  put(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  // 마을에 들어올 때마다 한 벌 더 남긴다
  mirror() { const v = localStorage.getItem(SAVE_KEY); if (v && this.read(SAVE_KEY)) this.put(SAVE_KEY + '.bak', v); },
  // 새로 시작할 때 지난 기록을 옮겨 둔다
  shelve() { const v = localStorage.getItem(SAVE_KEY); if (v) this.put(SAVE_KEY + '.prev', v); },
  line: d => `${ZONES[d.at.zone].name} · ${d.job ? jobName(d.job) + ' ' : ''}레벨 ${d.lvl}${d.year ? ` · ${yearName(d.year)}` : ''} · 불씨 ${REGIONS.filter(r => d.bosses[r + '2']).length}/9 · 등 ${Object.keys(d.lamps).length}/72`,
  out() {
    if (G.mode !== 'title' && S.flags.met) GAME.save(); const v = localStorage.getItem(SAVE_KEY); if (!v) { UI.toast('내보낼 기록이 없다'); return; }
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([v], { type: 'application/json' })), d = JSON.parse(v); a.href = u; a.download = `등지기-레벨${d.lvl}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); UI.toast('기록을 파일로 내보냈다');
  },
  in() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => { const f = i.files[0]; if (!f) return; let d = null; try { const t = f.size < 4e6 ? await f.text() : ''; if (t && !/[<>]/.test(t)) d = checkSave(JSON.parse(t)); } catch (e) { /* 아래에서 알린다 */ } this.take(d); }; i.click();
  },
  // 기록 관리 창. 처음 화면과 설정에서 연다
  manage(back) {
    const prev = this.read(SAVE_KEY + '.prev'), bak = this.read(SAVE_KEY + '.bak');
    UI.modal('shop', b => {
      b.append(el('h2', '', '기록 관리'), el('p', 'q', '기록은 이 브라우저에만 있다. 방문 기록을 지우면 함께 사라지니 가끔 파일로 내보내 두자.'));
      b.append(btn('파일로 내보내기', () => this.out(), { sub: '지금까지의 기록을 파일 하나로 저장한다' }), btn('파일에서 가져오기', () => this.in(), { sub: '내보낸 파일로 이어서 한다. 다른 컴퓨터에서도 된다' }));
      if (bak) b.append(btn('마지막으로 마을에 들렀을 때로 돌아가기', () => this.take(bak), { sub: this.line(bak) }));
      if (prev) b.append(btn('보관해 둔 지난 기록으로 바꾸기', () => this.take(prev), { sub: this.line(prev) }));
      b.append(btn('나간다', () => UI.close(back), { cls: 'out' }));
    }, { key: e => { if (e.code === 'Escape') { UI.close(back); return true; } } });
  },
  take(d) {
    if (!d) { SND.play('no'); UI.toast('등지기의 기록 파일이 아니거나 손상되었다'); return; }
    UI.cur && UI.close(); UI.ask(`이 기록으로 바꿀까? ${this.line(d)}. 지금 기록은 따로 보관된다.`, [['아니, 그대로 둔다', () => { if (G.mode === 'title') UI.title(); }], ['바꾼다', () => { this.shelve(); this.put(SAVE_KEY, JSON.stringify(d)); GAME.start(true); UI.toast('기록을 가져왔다'); }]]);
  },
};
