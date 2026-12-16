'use strict';
// 아이템 아이콘: 20x20 도트. ICON[이름] = 이미지 주소, ICV[이름] = 그림 원본
const ICON = {}, ICV = {};
function buildIcons() {
  const put = (k, f) => { const p = new Px(20, 20); f(p); p.out(); ICV[k] = p.c; ICON[k] = p.c.toDataURL(); };
  const WOOD = '#8a5f48', WOOD2 = '#6a4450', STEEL = '#b9c0d8', STEEL2 = '#7f88ac', LITE = '#f2f5ff', GOLD = '#e8b84a', GOLD2 = '#a8702a', PALE = '#fff0a0';
  const FIRE = ['#c8452e', '#f08a3a', '#ffc85a', '#fff2c0'];
  const drop = (p, x, y, s, R) => p.poly([[x, y - s * 1.7], [x + s, y], [x + s * .75, y + s * .9], [x - s * .75, y + s * .9], [x - s, y]], R[0]).ball(x, y + s * .1, s * .72, s * .85, [R[1], R[1], R[2]], 1).ball(x, y + s * .35, s * .4, s * .5, [R[2], R[3]], 1);

  // 무기
  put('poker', p => p.line(3, 16, 14, 5, STEEL2, 2).line(3, 15, 13, 5, STEEL).line(14, 4, 17, 6, STEEL2, 2).line(14, 4, 13, 2, STEEL).line(2, 17, 5, 14, WOOD2, 3));
  put('sickle', p => { p.line(4, 17, 10, 10, WOOD, 3).line(4, 16, 9, 10, '#b88464'); for (let i = 0; i <= 26; i++) { const a = 2.5 + i / 26 * 3.5, w = i > 19 ? 1 : i > 10 ? 2 : 3; p.r(11 + Math.cos(a) * 6, 8.5 + Math.sin(a) * 6, w, w, i % 3 ? '#a8d8a0' : '#e4ffe0'); } });
  put('spear', p => p.line(2, 17, 12, 7, WOOD, 2).line(2, 16, 11, 7, '#b88464').poly([[11, 5], [18, 1], [15, 9]], '#a9d4f5').line(12, 7, 17, 2, LITE).line(9, 7, 13, 11, GOLD, 2));
  put('hammer', p => p.line(3, 17, 11, 9, WOOD, 3).line(3, 16, 10, 9, '#b88464').poly([[6, 6], [11, 1], [18, 8], [13, 13]], GOLD).poly([[8, 6], [11, 3], [13, 5], [10, 8]], PALE).line(13, 12, 17, 8, GOLD2, 2));
  put('star', p => p.line(7, 12, 16, 3, '#ffe08a', 3).line(7, 11, 15, 3, '#ffffff').p(17, 2, '#ffffff').line(4, 10, 9, 15, GOLD2, 2).line(2, 17, 5, 14, WOOD2, 3).p(15, 9, PALE).p(9, 3, PALE).p(18, 7, PALE));

  put('twin', p => p.line(3, 17, 12, 3, STEEL, 2).line(16, 17, 8, 3, STEEL, 2).line(4, 15, 12, 4, LITE).ball(4, 16, 2.6, 2.6, ['#b04a6a', '#f0b8c8']).ball(15, 16, 2.6, 2.6, ['#b04a6a', '#f0b8c8']).r(9, 10, 2, 2, GOLD));
  put('hook', p => { p.line(3, 3, 11, 11, WOOD, 2).ball(3, 3, 2.4, 2.4, [STEEL2, STEEL]); for (let i = 0; i <= 22; i++) { const a = -.6 + i / 22 * 3.6; p.r(11 + Math.cos(a) * 5.5, 12 + Math.sin(a) * 5, 2, 2, i % 4 ? '#9ac0c8' : LITE); } p.poly([[4, 12], [8, 9], [7, 14]], '#d8f0f4'); });
  put('axe', p => p.line(4, 18, 13, 3, WOOD, 3).line(4, 17, 12, 3, '#b88464').poly([[9, 3], [18, 2], [19, 11], [12, 9]], '#d8a070').line(18, 2, 19, 11, LITE, 2).r(10, 4, 3, 4, STEEL2));
  put('needle', p => p.poly([[18, 1], [9, 12], [7, 10]], '#b8f0f0').line(17, 2, 8, 11, '#ffffff').line(8, 11, 3, 17, '#68b0b8', 2).ball(3.5, 16.5, 2.4, 2.4, [GOLD2, GOLD, PALE]));

  // 장식
  put('crow', p => p.ball(10, 10, 8, 8, [GOLD2, GOLD, PALE]).ball(9, 10, 3.6, 3, ['#2c2640', '#413a5a']).ball(12, 7.5, 2.2, 2.2, ['#2c2640', '#413a5a']).line(14, 8, 15, 8, '#f08a3a').line(5, 12, 7, 11, '#2c2640', 2).p(12, 7, '#ffffff'));
  put('moth', p => p.ball(5.5, 7, 4.5, 5, ['#8a6d84', '#c4a5a8', '#ecd8c4']).ball(6.5, 14, 3, 3.5, ['#8a6d84', '#c4a5a8']).ball(5.5, 7, 1.6, 1.8, ['#e0603f'], 1).mirror().r(9, 5, 2, 12, '#463650').line(8, 4, 7, 2, '#8a6d84').line(11, 4, 12, 2, '#8a6d84'));
  put('tank', p => p.r(4, 6, 12, 12, '#7d6a3c').r(4, 6, 2, 12, GOLD).r(6, 9, 8, 7, '#2a1a20').r(6, 11, 8, 5, '#f08a3a').r(6, 11, 8, 1, PALE).r(7, 2, 6, 2, GOLD).r(8, 4, 4, 2, GOLD2).r(4, 17, 12, 1, GOLD2));
  put('glass', p => p.ball(6.5, 7, 4.5, 4.5, ['#6a9ad0', '#a8d8f8', '#e8fbff']).ball(13.5, 7, 4.5, 4.5, ['#6a9ad0', '#8ac0e8', '#c8ecff']).poly([[2, 8], [18, 8], [10, 18]], '#8ac0e8').line(10, 5, 8, 9, '#3a5a8a').line(8, 9, 11, 11, '#3a5a8a').line(11, 11, 9, 15, '#3a5a8a').r(5, 5, 2, 2, '#ffffff'));
  put('bell', p => p.poly([[7, 5], [13, 5], [16, 15], [4, 15]], GOLD).line(7, 6, 5, 14, PALE, 2).line(14, 7, 15, 14, GOLD2).r(3, 14, 14, 2, GOLD2).r(8, 2, 4, 3, GOLD2).r(5, 9, 10, 3, '#4a3a70').r(9, 16, 2, 2, '#6a4c50'));
  put('wick', p => { for (let i = 0; i < 12; i++) p.r(8 + Math.sin(i * .8) * 2, 7 + i, 3, 1, i % 3 ? '#c83a48' : '#8a2438'); drop(p, 10, 6, 3, ['#a82a3a', '#e0525e', '#ffb0a0', '#ffffff']); });
  put('flower', p => { for (let k = 0; k < 6; k++) { const a = k * TAU / 6 - Math.PI / 2; p.ball(10 + Math.cos(a) * 5, 10 + Math.sin(a) * 5, 3, 3, ['#7ab8e8', '#b8e8ff', '#ffffff']); } p.ball(10, 10, 2.5, 2.5, [GOLD, PALE]); });
  put('cat', p => { p.ball(10, 10.5, 6.5, 6.5, [GOLD2, GOLD, PALE]).r(4, 10, 12, 1, GOLD2).r(9, 13, 2, 4, '#4a2c20').r(8, 12, 4, 2, '#4a2c20').poly([[4, 6], [4, 1], [8, 4]], '#2c2640').poly([[16, 6], [16, 1], [12, 4]], '#2c2640'); });
  put('nametag', p => p.line(10, 1, 6, 5, '#c83a48').line(10, 1, 14, 5, '#c83a48').poly([[4, 8], [7, 5], [13, 5], [16, 8], [16, 18], [4, 18]], '#d8b888').r(4, 8, 2, 10, '#f0d8b0').r(9, 7, 2, 2, '#4a3550').line(7, 11, 13, 11, '#5a3422').line(7, 13, 11, 13, '#5a3422').line(7, 15, 12, 15, '#5a3422'));

  put('drum', p => p.r(3, 6, 14, 10, '#a84a3a').r(3, 6, 3, 10, '#d8705a').ball(10, 6, 7, 3, ['#d8c49a', '#f2e8d0']).line(4, 9, 8, 15, GOLD).line(8, 9, 12, 15, GOLD).line(12, 9, 16, 15, GOLD).line(15, 1, 9, 5, WOOD, 2));
  put('mirror', p => p.ball(10, 8, 6.5, 7, [GOLD2, GOLD, PALE]).ball(10, 8, 4.8, 5.2, ['#6a9ad0', '#a8d8f8', '#f0fbff']).line(7, 9, 11, 4, '#ffffff').r(9, 15, 3, 4, GOLD2));
  put('ash', p => p.ball(10, 12, 7, 6, ['#3a3848', '#5a5668', '#85809a']).r(7, 4, 6, 3, '#5a5668').r(6, 6, 8, 1, '#c83a48').r(8, 11, 4, 4, '#c8452e').r(9, 12, 2, 2, '#ffc85a').p(5, 2, '#85809a').p(14, 3, '#85809a'));
  put('boots', p => p.poly([[6, 2], [12, 2], [12, 11], [17, 13], [17, 16], [5, 16]], '#5a4a5a').r(6, 2, 2, 13, '#8a7488').r(5, 16, 13, 2, STEEL2).p(6, 18, LITE).p(9, 18, LITE).p(12, 18, LITE).p(15, 18, LITE).line(8, 7, 12, 7, GOLD));

  // 주운 장신구
  put('g_ring', p => { for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; p.r(9 + Math.cos(a) * 5.5, 11 + Math.sin(a) * 5.5, 2, 2, a > 3.4 && a < 5.6 ? PALE : a < 2 ? GOLD2 : GOLD); } p.poly([[10, 1], [14, 4], [10, 8], [6, 4]], '#e0525e').line(8, 4, 10, 2, '#ffd0c8'); });
  put('g_bead', p => p.ball(10, 10, 7.5, 7.5, ['#3a2a68', '#6a5490', '#a88ae0', '#e8dcff']).ball(11, 12, 3.5, 3, ['#5ac8c8', '#c0fff0']).r(6, 5, 2, 2, '#ffffff'));
  put('g_plume', p => p.line(3, 18, 8, 12, '#d8c49a').poly([[6, 14], [5, 8], [11, 2], [17, 1], [17, 7], [12, 13]], '#5d8ad0').poly([[6, 14], [5, 8], [11, 2], [17, 1]], '#9ac4f4').line(6, 14, 16, 2, '#f2f5ff').line(12, 12, 10, 10, '#34497c').line(15, 9, 13, 7, '#34497c'));

  // 소지품
  const bottle = (p, R) => p.r(8, 2, 4, 3, WOOD).r(8, 5, 4, 3, '#c8dcf0').ball(10, 12.5, 6, 5.5, ['#8aa4c4', '#c8dcf0', '#e8f4ff']).ball(10, 13.5, 4.8, 4, R).r(6, 10, 1, 3, '#ffffff');
  put('pot', p => bottle(p, ['#a82a48', '#e0525e', '#ff9aa0']));
  put('flask', p => p.r(7, 2, 6, 2, GOLD2).r(8, 4, 4, 2, GOLD).r(4, 6, 12, 12, '#c8dcf0').r(5, 8, 10, 9, '#f08a3a').r(5, 8, 10, 2, '#ffc85a').r(6, 9, 1, 6, '#fff2c0').r(13, 11, 2, 6, '#c8652e'));
  put('gold', p => p.ball(7, 13, 5, 4.5, [GOLD2, GOLD, PALE]).ball(13.5, 12, 4.5, 4.5, [GOLD2, GOLD, PALE]).ball(10, 6.5, 5, 4.8, [GOLD2, GOLD, PALE]).r(9, 4, 2, 5, GOLD2));
  put('shard', p => p.poly([[10, 1], [15, 8], [11, 18], [5, 11]], '#8a9af0').poly([[10, 1], [11, 8], [11, 18], [5, 11]], '#b8c8ff').line(10, 2, 8, 10, '#ffffff').p(16, 3, '#ffffff').p(4, 5, '#ffffff'));
  put('page', p => p.poly([[4, 2], [15, 1], [17, 16], [13, 18], [5, 17]], '#efe3c8').poly([[13, 18], [14, 14], [17, 16]], '#b39c6c').line(7, 5, 13, 5, '#8a7a5a').line(7, 8, 14, 8, '#8a7a5a').line(7, 8, 12, 8, '#b02848').line(7, 11, 14, 11, '#8a7a5a').line(8, 14, 11, 14, '#8a7a5a'));

  // 불꽃과 불씨
  put('ember', p => drop(p, 10, 12, 6, FIRE));
  put('vine', p => { drop(p, 10, 12, 6, ['#2f7a4a', '#5fb85a', '#b0f08a', '#f4ffd8']); p.line(3, 16, 6, 12, '#2f7a4a', 2).line(16, 16, 14, 12, '#2f7a4a', 2); });
  put('frost', p => { drop(p, 10, 12, 6, ['#3a6ac0', '#6ab4f0', '#b8ecff', '#ffffff']); p.p(4, 5, '#ffffff').p(16, 6, '#ffffff'); });
  put('meteor', p => { p.line(17, 2, 10, 9, '#ffd86a', 3).line(14, 1, 8, 8, '#f08a3a').line(18, 6, 12, 11, '#f08a3a'); p.ball(7, 13, 5, 5, ['#8a3628', '#e08030', '#ffd86a', '#ffffff']); });
  put('beam', p => { p.poly([[2, 8], [18, 3], [18, 17], [2, 12]], '#e8c860').poly([[2, 9], [18, 7], [18, 13], [2, 11]], '#ffffff').r(1, 7, 3, 6, GOLD2); });
  put('echo', p => { for (const [r, c] of [[8, '#6a4aa0'], [5.5, '#a880e0'], [3, '#e8d8ff']]) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; p.p(10 + Math.cos(a) * r, 10 + Math.sin(a) * r, c); } p.ball(10, 10, 1.8, 1.8, ['#ffffff']); });

  // 깨달음
  put('p_hide', p => p.ball(6.5, 7.5, 4.8, 4.8, ['#a82a48', '#e0525e', '#ff9aa0']).ball(13.5, 7.5, 4.8, 4.8, ['#a82a48', '#e0525e', '#f0707a']).poly([[2, 9], [18, 9], [10, 18]], '#d0445a').r(9, 7, 2, 7, '#ffffff').r(7, 9, 6, 2, '#ffffff'));
  put('p_edge', p => { drop(p, 13, 11, 5, FIRE); p.line(3, 17, 14, 4, STEEL, 3).line(3, 16, 13, 4, LITE); });
  put('p_crit', p => { p.ball(10, 10, 8, 8, ['#e0525e'], 1).ball(10, 10, 5.5, 5.5, ['#f2e8d8'], 1).ball(10, 10, 3, 3, ['#e0525e'], 1).r(9, 9, 2, 2, PALE); p.line(11, 8, 17, 2, STEEL, 2); });
  put('p_wick', p => { for (let k = 0; k < 8; k++) { const a = k * TAU / 8; p.line(10 + Math.cos(a) * 6, 10 + Math.sin(a) * 6, 10 + Math.cos(a) * 8, 10 + Math.sin(a) * 8, GOLD); } drop(p, 10, 11, 3.6, FIRE); });
  put('p_step', p => p.poly([[8, 4], [13, 4], [13, 11], [17, 13], [17, 16], [7, 16]], '#8a5f48').r(8, 4, 5, 2, '#d8b888').r(7, 16, 11, 2, '#4a3550').line(2, 7, 5, 7, '#9adfff').line(1, 10, 5, 10, '#9adfff').line(2, 13, 5, 13, '#9adfff'));
  put('p_burst', p => { for (let k = 0; k < 8; k++) { const a = k * TAU / 8, r = k & 1 ? 6 : 8.5; p.poly([[10 + Math.cos(a) * r, 10 + Math.sin(a) * r], [10 + Math.cos(a + 1) * 4, 10 + Math.sin(a + 1) * 4], [10 + Math.cos(a - 1) * 4, 10 + Math.sin(a - 1) * 4]], FIRE[1]); } p.ball(10, 10, 4.5, 4.5, [FIRE[2], FIRE[3]], 1); });
  put('p_trail', p => { drop(p, 4, 14, 2.4, FIRE); drop(p, 9, 13, 3, FIRE); drop(p, 15, 11, 3.8, FIRE); });
  put('p_reap', p => p.ball(6, 12, 3.4, 3.4, ['#a82a48', '#e0525e', '#ff9aa0']).ball(12, 12, 3.4, 3.4, ['#a82a48', '#e0525e']).poly([[3, 13], [15, 13], [9, 18]], '#d0445a').line(4, 6, 10, 2, '#a8d8a0', 2).line(10, 2, 16, 5, '#e4ffe0', 2).line(16, 5, 17, 9, '#a8d8a0', 2));
  put('p_focus', p => { p.ball(10, 10, 8, 8, ['#2a2e68', '#3d4494', '#6a74d0']).ball(10, 10, 5, 5, ['#12143a'], 1); drop(p, 10, 11, 3, FIRE); });
  put('p_coat', p => p.poly([[6, 3], [14, 3], [18, 8], [16, 18], [4, 18], [2, 8]], '#4d6fa8').poly([[6, 3], [10, 3], [10, 18], [4, 18], [2, 8]], '#7fa4d4').line(10, 5, 10, 17, '#26344c').r(6, 2, 8, 3, '#e0603f').p(12, 9, PALE).p(12, 13, PALE));
  put('p_purse', p => { p.ball(10, 12, 7, 6, ['#6a4450', '#8a5f48', '#b88464']).r(7, 4, 6, 3, '#8a5f48').r(6, 6, 8, 1, GOLD); drop(p, 10, 13, 2.6, FIRE); });
  put('p_wide', p => { for (let i = 0; i <= 24; i++) { const a = -2.2 + i / 24 * 2.6; p.r(7 + Math.cos(a) * 9, 13 + Math.sin(a) * 9, 2, 2, i % 3 ? GOLD : PALE); } p.line(4, 16, 12, 8, STEEL, 2); });
  put('p_quick', p => p.line(3, 15, 10, 4, LITE, 2).line(7, 16, 14, 5, STEEL, 2).line(11, 17, 18, 6, STEEL2, 2));
  put('p_luck', p => { for (const [x, y] of [[7, 7], [13, 7], [7, 13], [13, 13]]) p.ball(x, y, 3.4, 3.4, ['#2f7a4a', '#5fb85a', '#b0f08a']); p.line(10, 10, 12, 18, '#2f7a4a', 2); });
  put('p_thrift', p => { drop(p, 10, 9, 4, FIRE); p.poly([[2, 13], [18, 13], [14, 18], [6, 18]], '#b88464').r(2, 13, 16, 1, '#e8c8a0'); });
  // 직업 기술
  const SH = (p, a, b, c) => p.poly([[3, 3], [17, 3], [17, 10], [10, 18], [3, 10]], a).poly([[10, 3], [17, 3], [17, 10], [10, 18]], b).poly([[6, 6], [14, 6], [14, 10], [10, 14], [6, 10]], c), STEP = (p, a, b) => p.line(2, 13, 8, 9, a, 2).line(3, 16, 10, 12, a, 2).line(8, 15, 17, 4, b, 3).line(9, 14, 17, 4, '#ffffff').line(7, 11, 12, 16, GOLD2, 2);
  put('j_watch', p => { SH(p, '#7f92ac', '#5f7590', '#41536c'); drop(p, 10, 10, 2.6, FIRE); });
  put('j_wall', p => { SH(p, '#f2f5ff', '#b9c0d8', '#4a6aa0'); p.r(9, 6, 2, 7, GOLD).r(7, 8, 6, 2, GOLD); });
  put('j_torch', p => { SH(p, '#c85a50', '#8a3440', '#5e2234'); drop(p, 10, 9, 4, FIRE); });
  put('j_runner', p => STEP(p, '#93c07e', STEEL));
  put('j_shadow', p => { STEP(p, '#4f7484', '#5ab8a8'); p.ball(15, 14, 2.6, 2.6, ['#e0525e'], 1).p(15, 14, '#ffffff'); });
  put('j_dancer', p => { for (let i = 0; i <= 20; i++) { const a = i / 20 * 4.6; p.r(10 + Math.cos(a) * 7, 10 + Math.sin(a) * 6, 2, 2, i > 14 ? '#ffffff' : '#e0508a'); } p.line(6, 13, 14, 5, STEEL, 2).line(6, 5, 14, 13, STEEL2, 2); });
  put('j_stoker', p => { drop(p, 7, 12, 4, FIRE); drop(p, 14, 12, 3.4, FIRE); });
  put('j_star', p => { drop(p, 5, 14, 2.8, FIRE); drop(p, 10, 9, 3.6, FIRE); drop(p, 15, 14, 2.8, FIRE); p.p(3, 4, PALE).p(17, 5, PALE); });
  put('j_soul', p => { const S2 = ['#2f7a88', '#5ac0b8', '#a8ffe8', '#f4fffb']; drop(p, 6, 13, 3, S2); drop(p, 14, 13, 3, S2); drop(p, 10, 7, 3, S2); });
  put('p_guard', p => p.poly([[3, 3], [17, 3], [17, 10], [10, 18], [3, 10]], '#5a78b0').poly([[10, 3], [17, 3], [17, 10], [10, 18]], '#3c5688').r(9, 6, 2, 7, '#fff').r(7, 8, 6, 2, '#fff'));
}
const ic = (k, cls = '') => `<img class="ic ${cls}" src="${ICON[k]}" alt="">`;
