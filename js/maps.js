'use strict';
// 지역, 지도 배치, 무작위 던전
// 지역 하나 = 지도 두 장: 바깥(forest)과 깊은 곳(forest2)
const REG = {
  forest:  { name: '속삭이는 숲', deep: '숲의 뿌리', sub: '나무들이 이름을 부른다', sub2: '오래된 것들이 뒤엉킨 곳', need: 0, road: 'east', seed: '숲의 불씨', mid: 'stag', boss: 'thorn', amb: [40, 56, 86], mob: ['soot', 'soot', 'moth', 'rooter'] },
  marsh:   { name: '가라앉은 늪', deep: '물 밑 나루', sub: '발자국이 남지 않는 길', sub2: '배들이 잠든 자리', need: 1, road: 'east', seed: '늪의 불씨', mid: 'toad', boss: 'ferry', amb: [38, 62, 72], mob: ['frog', 'frog', 'wisp', 'rooter', 'moth'] },
  library: { name: '잠긴 서고', deep: '금서 회랑', sub: '얼어붙은 문장들', sub2: '아무도 빌려 가지 않은 책들', need: 1, road: 'north', seed: '서고의 불씨', mid: 'tome', boss: 'libr', amb: [44, 52, 96], mob: ['book', 'book', 'wraith', 'knight'] },
  mine:    { name: '별쇠 광산', deep: '별이 떨어진 구덩이', sub: '캐낸 것은 쇠가 아니었다', sub2: '아직도 뜨거운 곳', need: 3, road: 'north', seed: '광산의 불씨', mid: 'borer', boss: 'forem', amb: [58, 46, 62], mob: ['beetle', 'bomber', 'soot', 'beetle'] },
  harbor:  { name: '안개 항구', deep: '부러진 등대', sub: '돌아온 배가 없다', sub2: '바다를 비추던 곳', need: 3, road: 'east', seed: '항구의 불씨', mid: 'anchor', boss: 'light', amb: [44, 60, 88], mob: ['crab', 'drown', 'wisp', 'crab'] },
  dune:    { name: '유리 사막', deep: '모래 밑 궁전', sub: '햇빛이 굳은 땅', sub2: '낮을 기다리다 잠든 왕', need: 3, road: 'west', seed: '사막의 불씨', mid: 'scorp', boss: 'sultan', amb: [74, 58, 82], mob: ['worm', 'vixen', 'beetle', 'vixen'] },
  snow:    { name: '종소리 설산', deep: '메아리 수도원', sub: '울린 적 없는 종이 울린다', sub2: '대답만 남은 방들', need: 6, road: 'north', seed: '설산의 불씨', mid: 'bear', boss: 'echo', amb: [64, 76, 116], mob: ['wolf', 'wolf', 'piper', 'knight'] },
  city:    { name: '이름 없는 도시', deep: '왕의 거리', sub: '아무도 서로를 부르지 않는다', sub2: '모두가 잊은 사람들', need: 6, road: 'west', seed: '도시의 불씨', mid: 'janus', boss: 'king', amb: [56, 50, 84], mob: ['mask', 'thief', 'judge', 'mask', 'wraith'] },
  spire:   { name: '별 없는 첨탑', deep: '하늘의 꼭대기', sub: '하늘이 있던 자리', sub2: '마지막으로 불을 끈 곳', need: 8, road: 'west', seed: '첨탑의 별씨', mid: 'nova', boss: 'master', amb: [56, 42, 92], mob: ['imp', 'shade', 'bellman', 'imp', 'shade'] },
};
const REGIONS = Object.keys(REG), LAMP_ZONES = REGIONS.flatMap(r => [r, r + '2']), regOf = id => id.replace('2', ''), LAMP_GOAL = 60;

// 지역의 겉모습. style: grass 들판 · library 직각 실내 · rock 동굴 · spire 허공
const LB = (F, G, SN, V, C, wall, W) => ({ F, G, SN, V, C, wall, W });
const THEME = {
  hub:     { style: 'grass', pal: { g: ['#3f6a5a', '#4d7c60', '#5f9068', '#7aa870'], d: ['#22403e', '#2a4c46', '#345a4c'], p: ['#8a7468', '#a08a76', '#b8a288'], fl: ['#ffe08a', '#ff9aa8', '#e8e0ff'] }, air: 'fly', song: 'hub' },
  forest:  { style: 'grass', pal: { g: ['#2f4f4a', '#3a6152', '#48745a', '#5d8a62'], d: ['#1a2c34', '#20383a', '#284640'], p: ['#6a5a58', '#7d6c62', '#95836f'], fl: ['#c8e08a', '#e8c0d0', '#a0d8d0'] }, deco: ['rock', 'shroom', 'bush'], air: 'fly', song: 'forest', gate: ['#5a3a44', '#7a5048', '#e8d0a0'] },
  marsh:   { style: 'grass', pal: { g: ['#344a44', '#41594a', '#516a50', '#6c8056'], d: ['#16282e', '#1c3236', '#24403e'], p: ['#5a5248', '#6c6250', '#83765c'], fl: ['#b8e8c0', '#e8d870', '#d0a8e0'] }, sp: { k: 'slow', at: .56, col: ['#1e3e48', '#27505a', '#33666c', '#6aa8a0'] }, deco: ['reed', 'shroom', 'stump'], air: 'mist', song: 'marsh', light: .9, gate: ['#2e4a44', '#4a6a54', '#b8e0a0'] },
  library: { style: 'library', lib: LB(['#4a5478', '#55608a', '#616e9a', '#7382ac'], '#323a5c', ['#b4cce4', '#d4e6f4'], ['#1a1c34', '#20233f'], ['#6a2f48', '#80405a', '#c9a24a'], 'shelf', ['#3c4670', '#2a3154', '#4c5886', '#7c86b4']), deco: ['books', 'candle', 'crystal'], air: 'snow', song: 'library', gate: ['#5a8ac0', '#9ac8ec', '#ffffff'] },
  mine:    { style: 'rock', lib: LB(['#4a3f4c', '#574a54', '#66565c', '#7a6866'], '#34293a', ['#8a7468', '#a88c74'], ['#17111e', '#1d1626'], null, 'rock', ['#5a4a52', '#3a2d3a', '#74606a', '#95808a']), sp: { k: 'hot', at: .7, col: ['#5a2426', '#8a3628', '#d0602e', '#ffb04a'] }, deco: ['ore', 'cart', 'rock', 'ore'], air: 'ash', song: 'mine', gate: ['#6a5a50', '#94806a', '#ffd08a'] },
  harbor:  { style: 'grass', pal: { g: ['#4a5560', '#57646c', '#677678', '#838f88'], d: ['#152634', '#1a2f40', '#22394c'], p: ['#6a5850', '#7e6a5a', '#96806a'], fl: ['#d8e4e0', '#a8b8b8', '#e0d0a0'] }, sp: { k: 'slow', at: .6, col: ['#1c3850', '#244a66', '#30607c', '#7ab0c8'] }, deco: ['crate', 'barrel', 'rock'], air: 'mist', song: 'harbor', light: .84, gate: ['#4a5a6a', '#6a7e90', '#c8e0f0'] },
  dune:    { style: 'grass', pal: { g: ['#8a6a5c', '#9c7a62', '#b08c6a', '#c8a67a'], d: ['#4a3448', '#583e4c', '#684a50'], p: ['#a88a78', '#b89c84', '#ccb296'], fl: ['#a8e0e0', '#ffe8b0', '#d0f0f0'] }, sp: { k: 'slow', at: .66, col: ['#8a7058', '#9a7e60', '#a88a66', '#d8c090'] }, deco: ['glassy', 'rock', 'bone'], air: 'sand', wx: 'gust', song: 'dune', gate: ['#6a9aa8', '#a0d8dc', '#ffffff'] },
  snow:    { style: 'grass', pal: { g: ['#8a9cc0', '#9cb0d0', '#b0c4e0', '#cadcf0'], d: ['#3a4a70', '#44567e', '#52668e'], p: ['#7c8ab0', '#8a98bc', '#9caaca'], fl: ['#ffffff', '#e8f4ff', '#c0d8ff'] }, sp: { k: 'ice', at: .6, col: ['#5a86b8', '#6c9ccc', '#86b6de', '#e0f4ff'] }, deco: ['crystal', 'rock', 'bellr'], air: 'snow', song: 'snow', gate: ['#6a94c8', '#a8d0f0', '#ffffff'] },
  city:    { style: 'library', lib: LB(['#4c4a5e', '#58566a', '#656278', '#777388'], '#34324a', ['#6a5a7a', '#7a6a8a'], ['#14121f', '#191628'], ['#5a3350', '#6e4262', '#a89058'], 'city', ['#5a5270', '#3a344e', '#6e6686', '#928aac']), deco: ['post', 'crate', 'candle'], air: 'ash', wx: 'bell', song: 'city', gate: ['#4a3a5a', '#6e5a80', '#e0c8ff'] },
  spire:   { style: 'spire', deco: ['pillar', 'ruin', 'crystal', 'candle'], air: 'rise', song: 'spire', gate: ['#5a3a8a', '#9a6ad0', '#ffe0ff'] },
  deep:    { style: 'rock', lib: LB(['#2c2a48', '#353254', '#403c62', '#504a76'], '#1c1a34', ['#5a4a7a', '#6e5a90'], ['#08080f', '#0c0b18'], null, 'rock', ['#38345a', '#201d3a', '#4a4574', '#665f98']), deco: ['crystal', 'bone', 'candle'], air: 'rise', song: 'deep', gate: ['#3a2a6a', '#6a4aa0', '#e0c8ff'] },
};
// 굴은 지역의 색을 어둡게 물려받는다
const CAVE_WALL = { forest: ['#4a4438', '#2e2a28', '#625a48', '#84785e'], marsh: ['#3c4a44', '#242e2e', '#50625a', '#6e8478'], library: ['#3c4670', '#2a3154', '#4c5886', '#7c86b4'], mine: ['#5a4a52', '#3a2d3a', '#74606a', '#95808a'], harbor: ['#44525e', '#2a3440', '#5a6a78', '#7e909c'], dune: ['#7a5c50', '#4e3a3c', '#967464', '#b8947c'], snow: ['#54688e', '#384868', '#6c82aa', '#9cb2d4'], city: ['#4a4460', '#2e2a42', '#5e5878', '#847c9e'], spire: ['#4c4474', '#302a50', '#625a8e', '#8a80b4'] };
for (const r in CAVE_WALL) { const W = CAVE_WALL[r]; THEME['cave_' + r] = { style: 'rock', lib: LB([W[1], mixHex(W[1], W[0], .4), mixHex(W[1], W[0], .75), W[0]], mixHex(W[1], '#000000', .35), [W[2], W[3]], ['#0b0a14', '#100e1c'], null, 'rock', W), sp: THEME[r].sp, deco: ['rock', 'shroom', 'bone', 'candle'], air: 'ash', song: 'cave', gate: [W[0], W[2], W[3]] }; }
function mixHex(a, b, u) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); }
const themeOf = id => THEME[MAPS[id].theme || 'hub'];

// 노드: [x, y, 반지름] 또는 [x, y, 반너비, 반높이]
const west = y => [{ x: 1, y: y - 4, w: 3, h: 9, to: 'hub', at: [39, 18] }];
const L = s => s.split(' ').map(q => { const [a, b] = q.replace('!', '').split('-'); return q.endsWith('!') ? [a, b, 1, 'secret'] : [a, b, 1.35]; });
const M = (w, h, seed, nodes, links, o = {}) => Object.assign({ w, h, seed, nodes, links: L(links) }, o);
const MAPS = {
  hub: {
    w: 46, h: 36, seed: 11, style: 'grass',
    nodes: { mid: [23, 18, 14.6], east: [40, 18, 3], north: [23, 4, 2.6], west: [6, 18, 3] },
    links: [['mid', 'east', 1.6], ['mid', 'north', 1.6], ['mid', 'west', 1.6]],
    start: [23, 22],
    exits: [{ x: 42, y: 15, w: 2, h: 7, road: 'east' }, { x: 20, y: 1, w: 7, h: 3, road: 'north' }, { x: 2, y: 15, w: 3, h: 7, road: 'west' }],
  },
  forest: {
    w: 80, h: 62, seed: 23,
    nodes: { start: [6, 31, 4], a: [18, 31, 5], lamp1: [20, 15, 5], b: [32, 39, 6], lamp2: [30, 53, 5], c: [43, 26, 6], lamp3: [57, 13, 5], d: [58, 36, 5.5], lamp4: [9, 50, 3.6], cat: [42, 8, 3.2], page: [45, 52, 3.2], cave: [72, 24, 3.6], boss: [71, 50, 7.2] },
    links: L('start-a a-lamp1 a-b b-lamp2 b-c lamp1-c c-lamp3 c-d d-boss lamp2-lamp4! lamp3-cat lamp2-page d-cave'), exits: west(31),
  },
  forest2: M(84, 66, 211, { start: [8, 10, 4.2], a: [21, 14, 5.5], lamp1: [34, 8, 4.8], b: [20, 30, 6], c: [38, 25, 5.5], lamp2: [10, 44, 5], d: [33, 44, 6.4], lamp3: [53, 34, 5.2], e: [56, 15, 5.6], page: [74, 10, 3.6], npc: [70, 24, 3.6], cave: [24, 58, 3.8], lamp4: [44, 58, 3.8], f: [66, 42, 5], boss: [72, 57, 7.4] }, 'start-a a-lamp1 a-b b-lamp2 b-c lamp1-c c-e e-page e-npc b-d d-lamp3 lamp3-e d-cave cave-lamp4! lamp3-f f-boss lamp2-d'),
  marsh: M(82, 62, 301, { start: [6, 12, 4], a: [18, 10, 5], b: [31, 16, 5.6], lamp1: [44, 9, 5], c: [34, 31, 6.2], lamp2: [16, 34, 5], d: [51, 28, 6], lamp3: [66, 16, 5], e: [62, 41, 5.6], cave: [20, 50, 4], page: [75, 30, 3.6], lamp4: [41, 52, 3.8], boss: [71, 53, 7] }, 'start-a a-b b-lamp1 b-c c-lamp2 c-d d-lamp3 d-e lamp2-cave lamp3-page cave-lamp4! e-boss lamp1-d', { exits: west(12) }),
  marsh2: M(76, 74, 311, { start: [38, 7, 4], a: [38, 20, 5.6], lamp1: [22, 14, 5], b: [56, 18, 5.6], c: [20, 32, 6], d: [40, 36, 6.4], lamp2: [62, 34, 5], e: [12, 50, 5.4], lamp3: [31, 54, 5.2], f: [52, 51, 5.8], npc: [68, 10, 3.6], page: [8, 22, 3.4], cave: [68, 52, 3.8], lamp4: [10, 66, 3.8], boss: [44, 65, 7.2] }, 'start-a a-lamp1 a-b b-npc lamp1-c lamp1-page c-d a-d b-lamp2 lamp2-d c-e e-lamp3 d-f f-cave lamp2-f lamp3-f e-lamp4! lamp3-boss f-boss'),
  library: {
    w: 78, h: 72, seed: 37,
    nodes: { start: [38, 65, 3, 3], hall: [38, 54, 8, 5], lamp1: [17, 52, 6, 4], e: [60, 54, 6, 5], w2: [16, 34, 7, 5], lamp2: [61, 34, 6, 5], c: [38, 34, 7, 6], lamp3: [15, 14, 6, 5], page: [70, 66, 4, 2], cave: [26, 66, 3, 2], lamp4: [64, 14, 4, 3], boss: [38, 13, 9, 7] },
    links: [['start', 'hall', 1], ['hall', 'lamp1', 1], ['hall', 'e', 1], ['lamp1', 'w2', 1], ['e', 'lamp2', 1], ['w2', 'c', 1], ['lamp2', 'c', 1], ['w2', 'lamp3', 1], ['lamp2', 'lamp4', 1, 'secret'], ['e', 'page', 1], ['lamp1', 'cave', 1], ['c', 'boss', 1]],
    exits: [{ x: 35, y: 67, w: 7, h: 2, to: 'hub', at: [23, 6] }],
  },
  library2: M(86, 70, 377, { start: [43, 35, 4, 4], a: [43, 52, 7, 4], lamp1: [24, 60, 5, 4], b: [62, 58, 6, 5], lamp2: [76, 42, 5, 4], c: [60, 30, 6, 5], d: [25, 40, 6, 5], lamp3: [10, 26, 5, 5], e: [27, 18, 7, 5], npc: [8, 48, 3, 3], page: [78, 60, 3, 3], cave: [8, 10, 3, 3], lamp4: [78, 22, 4, 3], boss: [54, 11, 10, 6] }, 'start-a a-lamp1 a-b b-lamp2 lamp2-c c-start lamp1-d d-start d-lamp3 d-npc lamp3-e e-cave b-page lamp2-lamp4! e-boss c-boss'),
  mine: M(84, 64, 401, { start: [42, 58, 3.8], a: [42, 46, 5.6], b: [26, 42, 5.4], lamp1: [12, 50, 5], c: [60, 44, 5.8], lamp2: [74, 54, 5], d: [42, 28, 6.4], e: [20, 24, 5.6], lamp3: [68, 26, 5], page: [8, 32, 3.4], cave: [76, 38, 3.8], lamp4: [8, 12, 3.8], f: [54, 16, 5], boss: [32, 10, 7.2] }, 'start-a a-b b-lamp1 a-c c-lamp2 a-d b-e e-page d-e c-lamp3 lamp3-cave lamp3-f d-f e-lamp4! f-boss', { exits: [{ x: 38, y: 60, w: 9, h: 3, to: 'hub', at: [23, 6] }] }),
  mine2: M(80, 76, 411, { start: [10, 8, 4], a: [26, 10, 5.4], lamp1: [44, 8, 5], b: [62, 14, 5.8], c: [70, 30, 5.4], lamp2: [52, 30, 5.2], d: [34, 26, 5.8], e: [14, 28, 5.2], lamp3: [12, 46, 5], f: [32, 46, 6.2], g: [54, 48, 5.6], npc: [72, 48, 3.6], page: [8, 62, 3.4], cave: [26, 64, 3.8], lamp4: [74, 66, 3.8], boss: [50, 66, 7.4] }, 'start-a a-lamp1 lamp1-b b-c c-lamp2 lamp2-d a-d d-e e-lamp3 lamp3-f lamp2-g f-g g-npc lamp3-page f-cave npc-lamp4! g-boss'),
  harbor: M(88, 58, 501, { start: [6, 28, 4], a: [18, 24, 5.4], b: [32, 28, 5.8], lamp1: [24, 10, 5], c: [46, 18, 5.8], lamp2: [38, 44, 5], d: [58, 32, 6], e: [64, 12, 5.4], lamp3: [78, 22, 5], page: [14, 44, 3.6], cave: [44, 6, 3.6], lamp4: [58, 50, 3.8], boss: [77, 44, 7.2] }, 'start-a a-lamp1 a-b b-c b-lamp2 a-page lamp1-cave c-d c-e e-lamp3 d-lamp3 lamp2-d lamp2-lamp4! d-boss', { exits: west(28) }),
  harbor2: M(80, 78, 511, { start: [10, 70, 4], a: [24, 64, 5.4], lamp1: [12, 52, 5], b: [40, 60, 5.8], c: [58, 66, 5.4], lamp2: [70, 54, 5], d: [52, 46, 6], e: [30, 44, 5.6], lamp3: [14, 32, 5], f: [38, 28, 6], npc: [72, 36, 3.6], page: [72, 70, 3.4], cave: [58, 30, 3.8], lamp4: [10, 14, 3.8], boss: [40, 11, 7.6] }, 'start-a a-lamp1 a-b b-c c-lamp2 c-page lamp2-d b-e d-e lamp1-e e-lamp3 d-npc lamp3-f d-f f-cave lamp3-lamp4! f-boss'),
  dune: M(90, 62, 601, { start: [83, 30, 4], a: [70, 28, 6], lamp1: [76, 12, 5], b: [54, 34, 6.4], lamp2: [66, 50, 5.2], c: [44, 16, 6], d: [36, 42, 6.2], lamp3: [22, 22, 5.2], e: [20, 48, 5.4], page: [50, 54, 3.6], cave: [28, 8, 3.8], lamp4: [58, 8, 3.8], boss: [10, 34, 7] }, 'start-a a-lamp1 a-b b-lamp2 b-c b-d c-lamp3 d-lamp3 d-e lamp2-page lamp3-cave c-lamp4! e-boss lamp2-d', { exits: [{ x: 86, y: 26, w: 3, h: 9, to: 'hub', at: [7, 18] }] }),
  dune2: M(84, 72, 611, { start: [42, 66, 3, 3], a: [42, 53, 8, 4], b: [22, 54, 6, 5], lamp1: [9, 62, 4, 4], c: [62, 52, 6, 5], lamp2: [76, 60, 4, 4], d: [22, 36, 7, 5], e: [42, 36, 6, 5], f: [64, 34, 6, 5], lamp3: [76, 20, 5, 5], npc: [8, 40, 3, 3], page: [60, 66, 3, 2], cave: [8, 22, 3, 3], g: [24, 18, 6, 4], lamp4: [58, 18, 4, 3], boss: [42, 11, 8, 7] }, 'start-a a-b b-lamp1 a-c c-lamp2 b-d a-e d-e e-f c-f f-lamp3 d-npc c-page d-g g-cave lamp3-lamp4! g-boss', { style: 'library', theme: 'dune2' }),
  snow: M(82, 70, 701, { start: [40, 64, 3.8], a: [40, 52, 5.8], b: [22, 48, 5.8], lamp1: [10, 58, 5], c: [60, 50, 5.8], lamp2: [73, 60, 5], d: [66, 32, 6], e: [42, 34, 6.2], lamp3: [18, 30, 5.2], page: [76, 44, 3.4], cave: [8, 18, 3.8], f: [32, 16, 5.6], lamp4: [76, 16, 3.8], boss: [56, 11, 7.2] }, 'start-a a-b b-lamp1 a-c c-lamp2 c-d a-e d-e b-lamp3 lamp3-e c-page lamp3-cave lamp3-f d-lamp4! f-boss', { exits: [{ x: 36, y: 66, w: 9, h: 3, to: 'hub', at: [23, 6] }] }),
  snow2: M(86, 72, 711, { start: [8, 64, 3, 4], a: [24, 62, 6, 4], lamp1: [42, 64, 5, 4], b: [62, 60, 7, 5], lamp2: [77, 48, 5, 4], c: [58, 42, 6, 5], d: [36, 44, 7, 5], e: [14, 44, 6, 5], lamp3: [12, 26, 5, 5], f: [34, 24, 6, 5], g: [58, 24, 6, 4], npc: [76, 66, 3, 3], page: [78, 30, 3, 3], cave: [10, 10, 3, 3], lamp4: [76, 12, 4, 3], boss: [42, 9, 10, 6] }, 'start-a a-lamp1 lamp1-b b-npc b-lamp2 lamp2-c c-d d-e e-lamp3 a-e lamp3-f d-f f-g c-g lamp2-page lamp3-cave g-lamp4! g-boss', { style: 'library', theme: 'snow2' }),
  city: M(88, 68, 801, { start: [81, 34, 4, 4], a: [66, 34, 7, 5], b: [66, 52, 6, 5], lamp1: [80, 60, 4, 4], c: [66, 15, 6, 5], lamp2: [81, 10, 4, 4], d: [44, 34, 8, 6], e: [44, 54, 7, 5], f: [43, 13, 7, 5], lamp3: [23, 52, 6, 5], g: [22, 14, 6, 5], page: [8, 60, 3, 3], cave: [8, 8, 3, 3], lamp4: [54, 63, 3, 2], boss: [14, 33, 8, 7] }, 'start-a a-b b-lamp1 a-c c-lamp2 a-d b-e c-f d-e d-f e-lamp3 f-g lamp3-page g-cave e-lamp4! d-boss', { exits: [{ x: 84, y: 30, w: 2, h: 9, to: 'hub', at: [7, 18] }] }),
  city2: M(88, 80, 811, { start: [8, 40, 4, 4], a: [23, 40, 6, 5], b: [23, 22, 6, 5], lamp1: [8, 14, 4, 4], c: [23, 60, 6, 5], lamp2: [8, 70, 4, 4], d: [44, 60, 7, 5], e: [44, 40, 7, 6], f: [44, 20, 7, 5], g: [66, 24, 6, 5], lamp3: [79, 12, 4, 4], h: [66, 62, 6, 5], npc: [44, 74, 4, 2], page: [56, 6, 4, 2], cave: [79, 72, 4, 3], lamp4: [66, 8, 4, 3], boss: [68, 43, 9, 7] }, 'start-a a-b b-lamp1 a-c c-lamp2 c-d a-e d-e b-f e-f f-g g-lamp3 d-h d-npc f-page h-cave g-lamp4! h-boss g-boss'),
  spire: {
    w: 82, h: 68, seed: 53,
    nodes: { start: [8, 58, 4], p1: [21, 51, 5.5], lamp1: [12, 37, 5], p2: [36, 55, 5.5], lamp2: [51, 59, 5], p3: [38, 38, 7], p4: [59, 44, 5.5], lamp3: [71, 31, 5], p5: [23, 24, 5.5], lamp4: [8, 14, 4], page: [70, 57, 3.6], cave: [72, 14, 3.8], p6: [53, 25, 6], boss: [38, 12, 8] },
    links: L('start-p1 p1-lamp1 p1-p2 p2-lamp2 p2-p3 lamp1-p5 p3-p4 p4-lamp3 lamp3-p6 p3-p6 p3-p5 p5-lamp4! lamp2-page lamp3-cave p6-boss'),
    exits: [{ x: 2, y: 54, w: 3, h: 9, to: 'hub', at: [7, 18] }],
  },
  spire2: M(84, 84, 911, { start: [42, 77, 4], a: [42, 65, 5.8], b: [26, 60, 5.4], lamp1: [12, 66, 5], c: [60, 60, 5.4], lamp2: [73, 68, 5], d: [70, 45, 5.8], e: [42, 48, 6.8], f: [16, 44, 5.8], lamp3: [10, 27, 5], g: [30, 30, 5.8], h: [58, 30, 5.8], page: [76, 30, 3.6], cave: [10, 10, 3.8], lamp4: [74, 14, 4], boss: [42, 13, 8.6] }, 'start-a a-b b-lamp1 a-c c-lamp2 c-d d-e b-f f-e f-lamp3 lamp3-g e-g e-h d-h h-page lamp3-cave h-lamp4! g-boss h-boss'),
};
THEME.dune2 = { style: 'library', lib: LB(['#8a6a62', '#9a7a6c', '#ac8c78', '#c0a288'], '#5e4450', ['#c8a67a', '#d8bc90'], ['#241826', '#2c1e2e'], ['#2f6a74', '#3c828a', '#e0c070'], 'city', ['#8a6658', '#5a4046', '#a47e6a', '#c8a486']), deco: ['glassy', 'bone', 'candle'], air: 'sand', song: 'dune', gate: THEME.dune.gate };
THEME.snow2 = { style: 'library', lib: LB(['#5c6c96', '#687aa4', '#788cb4', '#90a4c8'], '#42507a', ['#c8dcf0', '#e4f0fa'], ['#1c2240', '#22294a'], ['#3a4a86', '#4a5c9c', '#d0d8f0'], 'city', ['#5a6a98', '#3c4870', '#7080b0', '#a0b0d8']), sp: { k: 'ice', at: .7, col: THEME.snow.sp.col }, deco: ['bellr', 'candle', 'crystal'], air: 'snow', song: 'snow', gate: THEME.snow.gate };

const LAMP_NAMES = {
  forest: '이끼 모퉁이의 등,젖은 바위의 등,바람받이의 등,잊힌 굴의 등', forest2: '뿌리 문의 등,누운 나무의 등,두 갈래의 등,흙 속의 등',
  marsh: '갈대밭의 등,외나무다리의 등,물안개의 등,가라앉은 집의 등', marsh2: '첫 나루의 등,빈 배의 등,긴 장대의 등,물풀 아래의 등',
  library: '서쪽 열람실의 등,동쪽 서가의 등,필사실의 등,금서고의 등', library2: '낙서 벽의 등,찢긴 목록의 등,잠긴 책상의 등,읽지 않은 책의 등',
  mine: '갱도 입구의 등,멈춘 수레의 등,첫 광맥의 등,막힌 굴의 등', mine2: '식은 화로의 등,빈 승강기의 등,검은 구덩이의 등,별똥 자리의 등',
  harbor: '그물 널던 곳의 등,낡은 부두의 등,고래뼈의 등,밀물 아래의 등', harbor2: '젖은 계단의 등,방파제의 등,깨진 유리의 등,등대 밑의 등',
  dune: '우물 자리의 등,유리 언덕의 등,해시계의 등,묻힌 천막의 등', dune2: '물 긷던 방의 등,은쟁반의 등,왕비의 정원 등,벽 뒤의 등',
  snow: '눈썰매 길의 등,얼어붙은 폭포의 등,산마루의 등,눈 밑의 등', snow2: '손님방의 등,부엌의 등,종지기 방의 등,고해실의 등',
  city: '닫힌 시장의 등,빈 우체통의 등,분수 광장의 등,뒷골목의 등', city2: '이름 없는 여관의 등,오래된 학교의 등,왕궁 담벼락의 등,지하실의 등',
  spire: '부서진 난간의 등,낮은 구름의 등,종루의 등,외딴 조각의 등', spire2: '천 번째 계단의 등,바람의 방 등,별자리 방의 등,마지막 창의 등',
};
for (const id of LAMP_ZONES) {
  const D = MAPS[id], r = regOf(id); D.theme = D.theme || r; D.style = D.style || THEME[r].style; D.boss = id === r ? REG[r].mid : REG[r].boss; D.exits = D.exits || [];
  D.lamps = {}; LAMP_NAMES[id].split(',').forEach((n, i) => D.lamps['lamp' + (i + 1)] = n);
  const big = Object.keys(D.nodes).filter(k => /^[a-h]$|^p\d|^hall$|^w2$/.test(k)); D.big = big;
  D.chests = { [big[1]]: { gold: 40, pot: 1 }, lamp3: { gear: 'w' }, [big[big.length - 1]]: { gold: 45, shard: 1 }, lamp4: { gear: 'c', shard: 1 }, lamp2: { gold: 30, flask: 1 } };
}
// 처음 배우는 숲은 직접 배치하고, 나머지는 지역의 적 목록에서 정해진 씨앗으로 뽑는다
MAPS.forest.spawn = { a: ['soot', 3], lamp1: ['moth', 3], b: ['soot', 3, 'rooter', 2], lamp2: ['rooter', 2, 'moth', 2], c: ['soot', 4, 'moth', 2, 'rooter', 1], lamp3: ['rooter', 3, 'soot', 2], d: ['soot', 3, 'moth', 3, 'rooter', 2], lamp4: ['soot*', 1], cat: ['moth', 2], page: ['rooter*', 1], cave: ['soot', 3] };
const HEAVY = { knight: 2, bellman: 2.4, shade: 1.6, judge: 2, crab: 1.4, piper: 1.4, bomber: 1.3 };
function autoSpawn(D, id, mob, dens = 1) {
  const rnd = mulberry(D.seed + 7), sp = {};
  for (const k in D.nodes) {
    if (['start', 'boss', 'npc', 'stairs', 'prize', 'wellrest'].includes(k) || k.startsWith('sp')) continue; const n = D.nodes[k], size = n.length === 4 ? Math.sqrt(n[2] * n[3]) : n[2], cnt = {}, side = ['page', 'cave', 'lamp4'].includes(k);
    if (side && k !== 'cave') { cnt[pick2(mob, rnd) + '*'] = 1; }
    else { let b = (size * 1.2 - .5) * dens * (k.startsWith('lamp') ? .85 : 1); while (b > 0) { const t = pick2(mob, rnd); cnt[t] = (cnt[t] || 0) + 1; b -= HEAVY[t] || 1; } if (D.big && D.big.indexOf(k) === 3) cnt[pick2(mob, rnd) + '*'] = 1; }
    sp[k] = Object.entries(cnt).flat();
  }
  return sp;
}
const pick2 = (a, r) => a[Math.floor(r() * a.length)];
for (const id of LAMP_ZONES) if (!MAPS[id].spawn) MAPS[id].spawn = autoSpawn(MAPS[id], id, REG[regOf(id)].mob.concat(id.endsWith('2') && regOf(id) === 'forest' ? ['rooter', 'moth'] : []), id.endsWith('2') ? 1.12 : 1);

const ZONES = { hub: { name: '여명 마을', sub: '아침을 기다리는 곳', amb: [62, 66, 118] }, cave: { name: '묻힌 굴', sub: '', amb: [34, 36, 58] }, deep: { name: '마른 우물', sub: '', amb: [30, 28, 56] } };
for (const r of REGIONS) { const R = REG[r]; ZONES[r] = { name: R.name, sub: R.sub, amb: R.amb }; ZONES[r + '2'] = { name: R.deep, sub: R.sub2, amb: R.amb.map(v => Math.round(v * .86)) }; }
for (const z in ZONES) ZONES[z].music = z === 'cave' ? 'cave' : z === 'deep' ? 'deep' : THEME[regOf(z)].song;

// ── 무작위 던전 한 층 ──
// o: { theme, tier, mob, boss, last, label }
function makeFloor(o) {
  const seed = o.seed || randi(1, 1e6), rnd = mulberry(seed), D = { dyn: 1, w: 58, h: 46, seed, style: 'rock', theme: o.theme, tier: o.tier, nodes: {}, links: [], exits: [], floor: o, seals: [] };
  if (o.boss) { D.nodes = { start: [29, 39, 3.6], boss: [29, 17, 9] }; D.links = [['start', 'boss', 1.4]]; D.boss = o.boss; D.open = 1; D.stairs = 'boss'; return D; }
  // 4x3 칸을 걸어 다니며 방을 놓는다
  const at = {}, want = 7 + Math.floor(rnd() * 3), cells = []; let cx = Math.floor(rnd() * 4), cy = Math.floor(rnd() * 3);
  const put = (x, y) => { const k = x + ',' + y; if (!at[k]) { at[k] = 'n' + cells.length; cells.push([x, y]); D.nodes[at[k]] = [8 + x * 14 + (rnd() - .5) * 4, 8 + y * 15 + (rnd() - .5) * 3, 3.6 + rnd() * 1.9]; } return at[k]; };
  // 층마다 자라는 모양이 다르다: 고르게 퍼지거나, 뱀처럼 길거나, 가운데서 갈라진다
  const grow = Math.floor(rnd() * 3); put(cx, cy); let guard = 0;
  while (cells.length < want && guard++ < 200) { const [x, y] = cells[rnd() < .75 && grow ? (grow === 1 ? cells.length - 1 : Math.min(1, cells.length - 1)) : Math.floor(rnd() * cells.length)], [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rnd() * 4)], X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X > 3 || Y > 2 || at[X + ',' + Y]) continue; const a = at[x + ',' + y]; D.links.push([a, put(X, Y), 1.2]); }
  const adj = {}; for (const [a, b] of D.links) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
  const dist = { n0: 0 }, q = ['n0']; while (q.length) { const a = q.shift(); for (const b of adj[a] || []) if (!(b in dist)) { dist[b] = dist[a] + 1; q.push(b); } }
  const far = Object.keys(dist).sort((a, b) => dist[b] - dist[a]), end = far[0], rest = far.slice(1, -1);
  // 샛길 하나
  for (const [x, y] of cells) if (at[(x + 1) + ',' + y] && rnd() < .25) { const a = at[x + ',' + y], b = at[(x + 1) + ',' + y]; if (!(adj[a] || []).includes(b)) { D.links.push([a, b, 1]); break; } }
  const ren = (a, b) => { D.nodes[b] = D.nodes[a]; delete D.nodes[a]; D.links.forEach(l => { if (l[0] === a) l[0] = b; if (l[1] === a) l[1] = b; }); };
  ren('n0', 'start'); ren(end, o.last ? 'prize' : 'stairs'); D.stairs = o.last ? null : 'stairs'; D.nodes[o.last ? 'prize' : 'stairs'][2] = Math.max(4.4, D.nodes[o.last ? 'prize' : 'stairs'][2]);
  if (!o.last) D.seals = rest.slice(0, 2); D.goal = o.last ? 'prize' : 'seal';
  D.big = Object.keys(D.nodes).filter(k => k[0] === 'n'); D.spawn = autoSpawn(D, 'cave', o.mob, .8 + Math.min(.35, o.tier * .03));
  const ck = D.big[Math.floor(rnd() * D.big.length)]; D.chests = rnd() < .55 ? { [ck]: rnd() < .4 ? { gold: 30, pot: 1 } : rnd() < .6 ? { gold: 60 } : { gold: 20, shard: 1 } } : {};
  D.pcg = 1; D.lobes = []; D.clumps = []; LAND.texture(D, rnd);
  if (o.last) D.spawn.prize = [pick2(o.mob, rnd) + '*', 2, pick2(o.mob, rnd), 2]; else DELVE.dress(D, o, rest, rnd);
  return D;
}
