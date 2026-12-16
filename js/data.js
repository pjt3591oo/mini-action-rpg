'use strict';
// 게임 데이터: 무기, 장식, 불꽃, 깨달음, 적의 능력치
// 무기의 피해는 장비 단계 0 기준이다. 단계가 오르면 loot.js에서 곱한다
const WEAPONS = {
  poker:  { name: '낡은 부지깽이', dmg: 10, range: 27, arc: 1.9, cd: .30, kb: 90,  col: '#b9b4c4', desc: '난롯가에서 들고 나왔다. 손에 익은 것이 장점이다.' },
  sickle: { name: '가지치기 낫',   dmg: 12, range: 27, arc: 2.9, cd: .31, kb: 70,  col: '#a8d8a0', desc: '넓게 휩쓴다. 여럿에게 둘러싸였을 때 좋다.' },
  spear:  { name: '서고지기의 창', dmg: 14.5, range: 42, arc: .85, cd: .34, kb: 110, col: '#a9d4f5', desc: '멀리, 곧게 찌른다. 높은 책장의 먼지를 털던 물건.' },
  twin:   { name: '쌍가위',       dmg: 8.5, range: 24, arc: 2.1, cd: .18, kb: 40,  col: '#f0b8c8', desc: '짧고 아주 빠르다. 붙어서 몰아칠 때 좋다.' },
  hook:   { name: '닻 갈고리',    dmg: 21, range: 47, arc: 1.3, cd: .48, kb: 60,  col: '#9ac0c8', desc: '가장 멀리 닿는다. 휘두른 뒤가 빈다.' },
  axe:    { name: '광부의 도끼',  dmg: 18.5, range: 29, arc: 2.5, cd: .42, kb: 150, col: '#d8a070', desc: '묵직하게 넓다. 한 번에 여럿을 밀어낸다.' },
  hammer: { name: '종지기의 망치', dmg: 26, range: 31, arc: 2.2, cd: .56, kb: 220, col: '#e8c27a', desc: '느리고 무겁다. 방패도 밀어낸다.' },
  needle: { name: '유리 바늘',    dmg: 12, range: 38, arc: .7, cd: .24, kb: 50,  col: '#b8f0f0', crit: .08, desc: '가늘고 빠르다. 치명타 확률이 8% 높다.' },
  star:   { name: '별쇠 검',       dmg: 13.5, range: 32, arc: 2.2, cd: .27, kb: 80,  col: '#fff1b8', desc: '떨어진 별로 벼렸다. 가볍고 빠르다.' },
};

const FLAMES = {
  ember: { name: '잉걸불', cost: 14, cd: .5, col: '#ffb04a', desc: '날아가 터진다. 공격력의 180%.' },
  vine:  { name: '덩굴불', cost: 20, cd: 1.2, col: '#8fe07a', desc: '앞쪽 땅의 적을 2.5초 묶고 태운다.' },
  frost: { name: '서리불', cost: 28, cd: 1.6, col: '#9adfff', desc: '주위를 얼린다. 언 적은 피해를 30% 더 받는다.' },
  meteor:{ name: '별똥불', cost: 34, cd: 1.8, col: '#ffd86a', desc: '겨눈 곳에 별똥 다섯이 떨어진다. 하나에 130%.' },
  beam:  { name: '등대불', cost: 30, cd: 1.3, col: '#fff4c8', desc: '곧은 빛이 모든 것을 꿰뚫는다. 공격력의 260%.' },
  echo:  { name: '메아리불', cost: 36, cd: 2.4, col: '#d0b0ff', desc: '빛의 고리가 세 번 퍼진다. 탄환을 지우고 적을 민다.' },
};
const FLAME_FROM = { forest2: 'vine', library2: 'frost', mine2: 'meteor', harbor2: 'beam', snow2: 'echo' };

const CHARMS = {
  crow:    { name: '까마귀 동전', desc: '얻는 금화 +50%' },
  moth:    { name: '나방 날개', desc: '회피 재사용 시간 -35%' },
  tank:    { name: '깊은 기름통', desc: '최대 기름 +50' },
  glass:   { name: '유리 심장', desc: '공격력 +35%, 최대 체력 -25%' },
  bell:    { name: '눈먼 종', desc: '빛 반경 +25%, 기름 소모 -25%' },
  wick:    { name: '붉은 심지', desc: '베기로 준 피해의 4%만큼 회복' },
  flower:  { name: '서리꽃', desc: '불꽃 기름 소모 -30%' },
  drum:    { name: '가죽 북', desc: '셋째 베기 피해 +60%' },
  mirror:  { name: '손거울', desc: '쳐낸 탄환이 적에게 되돌아간다' },
  ash:     { name: '재 주머니', desc: '체력이 40% 아래면 공격력 +45%' },
  boots:   { name: '징 박은 장화', desc: '물·얼음·달군 바닥에 영향받지 않는다' },
  cat:     { name: '고양이 방울', desc: '이동 속도 +12%' },
  nametag: { name: '이름표', desc: '쓰러질 때 한 번 되살아난다. 등에서 쉬면 다시 채워진다' },
};

const PERKS = {
  hide:  { name: '굳은살', max: 6, desc: '최대 체력 +24' },
  edge:  { name: '날선 불', max: 6, desc: '공격력 +10%' },
  crit:  { name: '급소', max: 4, desc: '치명타 확률 +7%' },
  wick:  { name: '넓은 심지', max: 3, desc: '빛 반경 +10%, 최대 기름 +15' },
  step:  { name: '재빠른 걸음', max: 3, desc: '이동 속도 +6%' },
  burst: { name: '타오름', max: 3, desc: '셋째 베기가 폭발한다' },
  trail: { name: '잔불', max: 3, desc: '회피한 자리에 불길이 남는다' },
  reap:  { name: '거둠', max: 4, desc: '적을 쓰러뜨리면 체력 4 회복' },
  focus: { name: '응축', max: 5, desc: '불꽃 피해 +20%' },
  coat:  { name: '두꺼운 외투', max: 5, desc: '받는 피해 -7%' },
  purse: { name: '기름 냄새', max: 2, desc: '적이 기름을 더 많이 떨어뜨린다' },
  wide:  { name: '긴 팔', max: 3, desc: '베기 길이 +7%' },
  quick: { name: '손놀림', max: 4, desc: '공격 속도 +6%' },
  luck:  { name: '주운 행운', max: 2, desc: '적이 장비를 30% 더 자주 떨어뜨린다' },
  thrift:{ name: '아끼는 손', max: 3, desc: '기름 소모 -12%' },
  guard: { name: '침착함', max: 3, desc: '완벽 회피하면 체력 4% 회복' },
};

// 적의 능력치는 단계 0 기준. 단계(불씨 수)에 따라 TIER의 배율을 곱한다
// JT: 직업으로 강해진 만큼. 상위 직업이 열리는 3단계까지 서서히 오른다
const JT = (t, k) => 1 + k * Math.min(1, t / 3);
const TIER = {
  hp: t => JT(t, .14) * 1.55 * (1 + .82 * t) * (1 + .2 * t) * (1 + .1 * t) * (1 + 1.05 * Math.min(1, t / 2)) * (1 + .12 * Math.max(0, t - 4.5)),
  boss: t => JT(t, .14) * 5.5 * (1 + .8 * t) * (1 + .22 * t) * (1 + .12 * t) * (1.3 + .8 * Math.min(1, t / 2)) * (1 + .1 * Math.max(0, t - 5.5)),
  dmg: t => JT(t, .06) * .92 * (1 + .3 * t + .3 * Math.max(0, t - 1.5)),
  xp: t => 1 + .9 * Math.pow(t, 1.4),
  gold: t => 1 + .42 * t,
};
const EN = {
  soot:   { name: '그을음', hp: 24, dmg: 8, spd: 88, xp: 6, gold: [2, 5], r: 6, touch: 1, eye: '#ffcf5a' },
  moth:   { name: '나방', hp: 15, dmg: 6, spd: 62, xp: 6, gold: [2, 4], r: 5, touch: 1, fly: 1, leech: 8, eye: '#ff6a5a', fps: 12 },
  rooter: { name: '뿌리꾼', hp: 36, dmg: 9, spd: 0, xp: 10, gold: [4, 7], r: 7, heavy: 1, eye: '#ffe070' },
  frog:   { name: '늪개구리', hp: 30, dmg: 9, spd: 150, xp: 8, gold: [3, 5], r: 7, touch: 1, eye: '#ffe05a' },
  wisp:   { name: '도깨비불', hp: 20, dmg: 8, spd: 56, xp: 9, gold: [3, 6], r: 5, fly: 1, eye: '#ffffff', fps: 8 },
  book:   { name: '떠도는 책', hp: 27, dmg: 9.5, spd: 52, xp: 9, gold: [3, 6], r: 6, fly: 1, eye: '#ff4a6a', fps: 5 },
  wraith: { name: '먹물 망령', hp: 36, dmg: 13, spd: 34, xp: 11, gold: [4, 7], r: 6, fly: 1, eye: '#8fe8ff', fps: 4 },
  knight: { name: '서리 파수꾼', hp: 60, dmg: 14, spd: 30, xp: 16, gold: [6, 9], r: 8, heavy: 1, eye: '#9adfff' },
  beetle: { name: '별쇠 딱정벌레', hp: 42, dmg: 12, spd: 34, xp: 11, gold: [4, 7], r: 8, heavy: 1, eye: '#ffb04a' },
  bomber: { name: '폭약꾼', hp: 32, dmg: 13, spd: 44, xp: 12, gold: [4, 8], r: 6, eye: '#ff7a3a' },
  crab:   { name: '녹슨 게', hp: 50, dmg: 13, spd: 48, xp: 13, gold: [5, 8], r: 9, heavy: 1, eye: '#ffd070' },
  drown:  { name: '잠긴 선원', hp: 40, dmg: 12, spd: 30, xp: 12, gold: [5, 9], r: 7, eye: '#7affd0' },
  worm:   { name: '모래벌레', hp: 46, dmg: 15, spd: 92, xp: 13, gold: [4, 8], r: 8, eye: '#ff8a6a' },
  vixen:  { name: '유리 여우', hp: 28, dmg: 11, spd: 96, xp: 12, gold: [5, 8], r: 6, eye: '#ffffff', fps: 7 },
  wolf:   { name: '눈늑대', hp: 32, dmg: 11, spd: 92, xp: 11, gold: [3, 7], r: 7, eye: '#ffe05a', fps: 7 },
  piper:  { name: '서리 피리꾼', hp: 34, dmg: 10, spd: 42, xp: 14, gold: [6, 10], r: 6, eye: '#9adfff' },
  mask:   { name: '얼굴 없는 시민', hp: 38, dmg: 11, spd: 42, xp: 11, gold: [3, 6], r: 6, eye: '#d8c8ff' },
  thief:  { name: '등 도둑', hp: 26, dmg: 8, spd: 108, xp: 14, gold: [14, 22], r: 6, eye: '#ffd24a', fps: 8 },
  judge:  { name: '심판관', hp: 78, dmg: 15, spd: 26, xp: 20, gold: [8, 13], r: 9, heavy: 1, eye: '#ff5a6a' },
  imp:    { name: '별귀', hp: 18, dmg: 17, spd: 84, xp: 11, gold: [4, 7], r: 5, fly: 1, eye: '#ffd0a0', fps: 6 },
  bellman:{ name: '종지기', hp: 95, dmg: 17, spd: 25, xp: 24, gold: [9, 14], r: 11, heavy: 1, eye: '#ff9a4a' },
  shade:  { name: '그림자 등지기', hp: 56, dmg: 15, spd: 60, xp: 18, gold: [7, 11], r: 6 },
  nest:   { name: '어둠의 둥지', hp: 74, dmg: 8, spd: 0, xp: 12, gold: [3, 6], r: 9, heavy: 1, eye: '#c88aff' }, // 등 지키기에서만 나온다
  // 문지기
  stag:   { name: '늙은 뿔', title: '숲의 문지기', hp: 620, dmg: 13, spd: 46, r: 14, mid: 1 },
  toad:   { name: '볼록이', title: '늪의 문지기', hp: 660, dmg: 13, spd: 0, r: 16, mid: 1 },
  tome:   { name: '겹겹책', title: '서고의 문지기', hp: 600, dmg: 12, spd: 40, r: 12, mid: 1, fly: 1 },
  borer:  { name: '혹부리', title: '갱도의 문지기', hp: 700, dmg: 14, spd: 36, r: 14, mid: 1 },
  anchor: { name: '닻 끄는 자', title: '부두의 문지기', hp: 720, dmg: 14, spd: 38, r: 12, mid: 1 },
  scorp:  { name: '유리 전갈', title: '모래의 문지기', hp: 640, dmg: 13, spd: 58, r: 14, mid: 1 },
  bear:   { name: '종 삼킨 곰', title: '설산의 문지기', hp: 760, dmg: 15, spd: 44, r: 16, mid: 1 },
  janus:  { name: '두 얼굴', title: '도시의 문지기', hp: 720, dmg: 14, spd: 54, r: 11, mid: 1 },
  nova:   { name: '꺼진 별', title: '하늘의 문지기', hp: 720, dmg: 14, spd: 30, r: 14, mid: 1, fly: 1 },
  // 보스
  thorn:  { name: '가시어미', title: '숲을 삼킨 자', hp: 900, dmg: 13, spd: 0, r: 19 },
  ferry:  { name: '가라앉은 사공', title: '건네주지 않는 자', hp: 760, dmg: 11, spd: 34, r: 12, fly: 1 },
  libr:   { name: '사서장 무명', title: '이름을 지운 자', hp: 780, dmg: 12.5, spd: 30, r: 11, fly: 1 },
  forem:  { name: '별 삼킨 광부장', title: '캐내기를 멈추지 못한 자', hp: 900, dmg: 12, spd: 42, r: 16 },
  light:  { name: '등대지기 모래무지', title: '비출 곳을 잃은 자', hp: 1000, dmg: 14, spd: 26, r: 13 },
  sultan: { name: '잠든 모래왕', title: '낮을 기다리는 자', hp: 1040, dmg: 15, spd: 34, r: 13, fly: 1 },
  echo:   { name: '메아리', title: '대답만 남은 자', hp: 1000, dmg: 15, spd: 44, r: 10, fly: 1 },
  king:   { name: '이름 없는 왕', title: '모두가 잊은 자', hp: 1250, dmg: 15, spd: 46, r: 13 },
  master: { name: '스승 온', title: '등을 끈 자', hp: 1500, dmg: 12.5, spd: 62, r: 8 },
  night:  { name: '긴밤', title: '부르지 않은 이름들', hp: 2100, dmg: 15, spd: 48, r: 17, fly: 1 },
};
for (const k in EN) { const e = EN[k]; if (e.title) Object.assign(e, { boss: 1, heavy: 1, xp: e.mid ? 110 : 220, gold: e.mid ? [70, 70] : [140, 140] }); }

// 정예의 특성
const MODS = {
  fast:  { name: '날쌘', col: '#7cc0ff' },
  fire:  { name: '타는', col: '#ff8a3a' },
  split: { name: '갈라지는', col: '#8fe07a' },
  ward:  { name: '두른', col: '#f0d060' },
};
// 현상수배: 지도마다 하나
const WANTED = {
  forest: ['그을음 할아범', 'soot', 'split'], forest2: ['세 갈래 뿌리', 'rooter', 'fire'], marsh: ['업보 두꺼비', 'frog', 'fast'], marsh2: ['길 잃은 불', 'wisp', 'split'],
  library: ['연체된 책', 'book', 'ward'], library2: ['쏟아진 먹물', 'wraith', 'fast'], mine: ['굴러온 바위', 'beetle', 'fire'], mine2: ['심지 짧은 형', 'bomber', 'fast'],
  harbor: ['집게 하나', 'crab', 'ward'], harbor2: ['마지막 항해사', 'drown', 'split'], dune: ['바닥의 입', 'worm', 'fire'], dune2: ['깨진 거울 여우', 'vixen', 'split'],
  snow: ['흰 이빨', 'wolf', 'fast'], snow2: ['틀린 음', 'piper', 'ward'], city: ['내 얼굴을 한 자', 'mask', 'split'], city2: ['선고하는 자', 'judge', 'ward'],
  spire: ['막내 별귀', 'imp', 'split'], spire2: ['옛 제자', 'shade', 'fast'],
};

const seeds = () => REGIONS.filter(r => S.bosses[r + '2']).length;
const lampCount = () => Object.keys(S.lamps).length;
const pageCount = () => Object.keys(S.pages).length;
const caveCount = () => Math.max(S.caveBest || 0, Object.keys(S.caves).length);
const unlocked = r => seeds() >= REG[r].need;
const villagers = () => 7 + ['dori', 'yeondu', 'makswoe', 'pado', 'sara', 'hanbyeol', 'child'].filter(n => S.saved[n]).length;
// 지역의 단계는 처음 들어갈 때의 불씨 수로 정해진다
function zoneTier(id) { const r = regOf(id); if (S.tier[r] === undefined) S.tier[r] = yearOf() ? yearTier() : Math.max(REG[r].need, seeds()); return S.tier[r] + (id.endsWith('2') ? .5 : 0); }
const curTier = () => !G.map || G.map.id === 'hub' ? (yearOf() ? yearTier() : seeds()) : G.map.D.dyn ? G.map.D.tier : zoneTier(G.map.id);
