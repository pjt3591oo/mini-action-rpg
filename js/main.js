'use strict';
// 시작과 주 반복
function step(dt) {
  UI.tick(dt);
  if (G.mode === 'play') {
    if (hit('map')) UI.openMenu('map'); else if (hit('status')) UI.openMenu('char'); else if (hit('menu')) UI.openMenu();
    else if (G.stop > 0) G.stop -= dt; else update(dt);
  } else {
    G.t += dt; if (G.mode !== 'title') updFx(dt);
    if (G.mode === 'title') { G.cam.x = G.map.great.x - G.W / 2 + Math.sin(G.t * .12) * 50; G.cam.y = G.map.great.y - G.H / 2 - 14 + Math.cos(G.t * .09) * 16; GAME.clampCam(); }
  }
  SND.scene(dt); K.hit = {};
}
let _last = 0, _err = 0, _errT = 0;
// 한 번의 오류로 화면이 멈추지 않게 한다. 되풀이되면 마지막 등으로 돌려보낸다
function trouble(e) {
  console.error(e); const now = performance.now(); _err = now - _errT < 4000 ? _err + 1 : 1; _errT = now; K.hit = {};
  if (_err < 20 || G.mode === 'title') return; _err = 0;
  try { while (UI.cur) { UI.cur.root.remove(); UI.cur = null; } UI.queue = []; G.fade = 0; G.fadeTo = null; G.p = null; G.run = null; GAME.enter(S.at.zone, S.at.lamp); S.hp = G.p.st.maxhp; G.mode = 'play'; UI.toast('길이 잠시 흐려졌다. 마지막 등으로 돌아왔다'); } catch (x) { UI.title(); }
}
function frame(ts) { const dt = Math.min(.04, (ts - _last) / 1000 || 0); _last = ts; requestAnimationFrame(frame); try { PAD.tick(dt); step(dt); render(); } catch (e) { trouble(e); } }
addEventListener('load', () => { if (window.__miss) return; try { sessionStorage.removeItem('deungjigi.retry'); } catch (e) { /* 없어도 된다 */ } buildArt(); buildArt2(); buildEventArt(); buildRoomArt(); buildIcons(); initRender(); initInput(cv); UI.loadOpt(); UI.initHud(); PAD.init(); UI.title(); requestAnimationFrame(frame); });
